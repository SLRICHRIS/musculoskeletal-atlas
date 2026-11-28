"""Exercise the actual Streamlit entry point in desktop and mobile Chromium."""

from contextlib import contextmanager
import json
from pathlib import Path
import re
import socket
import subprocess
import sys
from tempfile import TemporaryFile
import time
from urllib.request import ProxyHandler, build_opener

from playwright.sync_api import expect, sync_playwright

REPO = Path(__file__).resolve().parents[1]
CASES = json.loads((REPO / "atlas/data/conditions.json").read_text(encoding="utf-8"))


@contextmanager
def local_app():
    with socket.socket() as reserved:
        reserved.bind(("127.0.0.1", 0))
        port = reserved.getsockname()[1]
    address = f"http://127.0.0.1:{port}"
    command = [
        sys.executable, "-m", "streamlit", "run", "streamlit_app.py",
        "--server.headless=true", "--server.address=127.0.0.1", f"--server.port={port}",
    ]
    with TemporaryFile() as log:
        server = subprocess.Popen(command, cwd=REPO, stdout=log, stderr=subprocess.STDOUT)
        try:
            opener = build_opener(ProxyHandler({}))
            deadline = time.monotonic() + 45
            while time.monotonic() < deadline and server.poll() is None:
                try:
                    with opener.open(f"{address}/_stcore/health", timeout=1) as status:
                        if status.read().strip().lower() == b"ok":
                            break
                except OSError:
                    pass
                time.sleep(0.2)
            else:
                log.seek(0)
                raise RuntimeError(log.read().decode("utf-8", errors="replace") or "Server startup timed out")
            yield address
        finally:
            server.terminate()
            try:
                server.wait(timeout=8)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()


def case_directory(workspace):
    directory = workspace.locator("[data-case-directory]")
    if not directory.evaluate("element => element.open"):
        workspace.locator("[data-case-summary]").click()
    return workspace.locator("[data-case-index]")


def pixel_signature(canvas):
    return canvas.evaluate("""async canvas => {
        const ctx = canvas.getContext("2d");
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const digest = await crypto.subtle.digest("SHA-256", pixels);
        return Array.from(new Uint8Array(digest));
    }""")


def check_catalog(workspace):
    case_index = case_directory(workspace)

    def by_data(field):
        return workspace.locator(f"[data-{field}]")

    expect(case_index.locator("button:visible")).to_have_count(len(CASES))
    for case in CASES:
        case_index.get_by_role("button", name=case["name"], exact=True).click()
        expect(by_data("case-title")).to_have_text(case["name"])
        expect(by_data("case-source")).to_have_attribute("href", case["source"][1])
        if case["id"] == "pgp":
            by_data("case-sites").select_option("front")
            expect(by_data("case-sites")).to_have_value("front")
            expect(by_data("case-amount")).to_be_hidden()
            continue
        expect(by_data("case-control")).to_have_text(case["control"])
        value = by_data("case-value")
        expect(value).to_have_text(re.compile(r"\S"))
        endpoint = value.text_content()
        if case["id"] == "scoliosis":
            reference = pixel_signature(by_data("case-baseline"))
            example = pixel_signature(by_data("case-example"))
        by_data("case-amount").press("Home")
        expect(value).not_to_have_text(endpoint)
        if case["id"] == "scoliosis":
            assert pixel_signature(by_data("case-baseline")) == reference
            assert pixel_signature(by_data("case-example")) != example
        by_data("case-amount").press("End")
        expect(value).to_have_text(endpoint)


def horizontal_drag(page, start, end, y):
    if page.evaluate("navigator.maxTouchPoints"):
        session = page.context.new_cdp_session(page)
        try:
            def touch(event, x):
                points = [] if x is None else [{"x": x, "y": y}]
                session.send("Input.dispatchTouchEvent", {"type": event, "touchPoints": points})

            touch("touchStart", start)
            for step in range(1, 7):
                touch("touchMove", start + (end - start) * step / 6)
            touch("touchEnd", None)
        finally:
            session.detach()
    else:
        page.mouse.move(start, y)
        page.mouse.down()
        page.mouse.move(end, y, steps=6)
        page.mouse.up()


def check_comparison(page, workspace):
    def field(name):
        return workspace.locator(f"[data-{name}]")

    stage = field("comparison-stage")
    slider = field("wipe-position")
    expect(field("case-value")).to_have_text("37 mm")
    narrow = stage.evaluate("() => matchMedia('(max-width: 600px)').matches")
    expect(stage).to_have_attribute("data-layout", "wipe" if narrow else "pair")
    field("layout-wipe").click()
    expect(stage).to_have_attribute("data-layout", "wipe")
    stage.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    reference, example = field("case-baseline"), field("case-example")
    bounds = reference.bounding_box()
    for key, value in example.bounding_box().items():
        assert abs(value - bounds[key]) < 0.75, (key, value, bounds)
    before = (pixel_signature(reference), pixel_signature(example))
    slider.press("Home")
    expect(slider).to_have_attribute("aria-valuetext", "0% reference, 100% example")
    slider.press("End")
    expect(slider).to_have_attribute("aria-valuetext", "100% reference, 0% example")
    assert "100%" in example.evaluate("e => getComputedStyle(e).clipPath")
    slider.press("ArrowLeft")
    expect(slider).to_have_value("99")
    assert before == (pixel_signature(reference), pixel_signature(example))

    handle = field("wipe-handle")
    handle.scroll_into_view_if_needed()
    grip = handle.bounding_box()
    bounds = field("wipe-layer").bounding_box()
    y = grip["y"] + grip["height"] / 2
    horizontal_drag(page, grip["x"] + grip["width"] / 2, bounds["x"] + bounds["width"] * 0.25, y)
    reveal = slider.input_value()
    assert 20 <= int(reveal) <= 30, reveal
    horizontal_drag(page, bounds["x"] + bounds["width"] * 0.53, bounds["x"] + bounds["width"] * 0.76, y)
    expect(field("case-camera")).to_have_value("free")
    stage.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    assert before[0] != pixel_signature(reference)
    assert before[1] != pixel_signature(example)
    expect(slider).to_have_value(reveal)
    expect(field("case-amount")).to_have_value("100")

    case_directory(workspace).locator('button[value="pgp"]').click()
    expect(stage).to_have_attribute("data-layout", "pair")
    expect(field("layout-wipe")).to_be_disabled()
    case_directory(workspace).locator('button[value="osteoporosis"]').click()
    expect(stage).to_have_attribute("data-layout", "wipe")
    field("case-view").select_option("local")
    expect(field("layout-wipe")).to_be_disabled()
    expect(stage).to_have_attribute("data-layout", "pair")
    field("case-view").select_option("diagram")
    expect(stage).to_have_attribute("data-layout", "wipe")
    case_directory(workspace).locator('button[value="scoliosis"]').click()
    field("layout-pair").click()
    expect(stage).to_have_attribute("data-layout", "pair")


def check_source_width(workspace, expected_columns):
    panel = workspace.locator("[data-origin-notes]")
    expect(panel).to_have_attribute("open", "")
    expect(panel.get_by_role("link", name="BoneHub, Alavi and Asseln")).to_be_visible()
    layout = panel.evaluate("""panel => {
        const bounds = panel.getBoundingClientRect();
        const style = getComputedStyle(panel);
        const contentRight = bounds.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
        const notes = [...panel.querySelectorAll("p")].filter(p => p.getClientRects().length);
        const rects = notes.map(p => p.getBoundingClientRect());
        return {
            columns: new Set(rects.map(r => Math.round(r.left))).size,
            rightGap: contentRight - Math.max(...rects.map(r => r.right)),
            outsideGap: Math.max(bounds.left, document.documentElement.clientWidth - bounds.right),
            overflow: panel.scrollWidth - panel.clientWidth
        };
    }""")
    assert layout["columns"] == expected_columns, layout
    assert abs(layout["rightGap"]) < 2 and layout["outsideGap"] <= 49, layout
    assert layout["overflow"] <= 1, layout


def check_workspaces(page, *, exhaustive):
    workspace = page.frame_locator('iframe[title*="interactive anatomy and pregnancy"]')

    def by_data(field):
        return workspace.locator(f"[data-{field}]")

    expect(workspace.locator(".brand")).to_have_text("jananī", timeout=30_000)
    workspace.locator("html").evaluate("() => document.fonts.ready.then(() => true)")
    check_comparison(page, workspace)
    if exhaustive:
        check_catalog(workspace)

    case_index = case_directory(workspace)
    by_data("case-search").fill("herniation")
    result = case_index.get_by_role("button", name="Focal lumbar disc herniation", exact=True)
    expect(result).to_be_visible()
    result.click()
    expect(by_data("case-view")).to_have_value("diagram")
    by_data("case-view").select_option("local")
    expect(by_data("case-legend")).to_contain_text("Nerve root")

    by_data("anatomy-button").click()
    planes = by_data("guide-panel")
    expect(planes).to_have_attribute("open", "")
    transverse = workspace.get_by_role("radio", name=re.compile("^Transverse"))
    sagittal = workspace.get_by_role("radio", name=re.compile("^Sagittal"))
    transverse.check()
    expect(by_data("guide-description")).to_contain_text("longitudinal")
    by_data("show-planes").uncheck()
    by_data("show-axes").uncheck()
    expect(by_data("guide-context")).to_have_text("Guides off")
    by_data("show-axes").check()
    by_data("show-planes").check()
    by_data("demo-angle").press("End")
    expect(by_data("demo-angle-label")).to_contain_text("left rotation")
    transverse.press("ArrowRight")  # Wrap to All three, then advance to Sagittal.
    workspace.get_by_role("radio", name=re.compile("^All three")).press("ArrowRight")
    expect(sagittal).to_be_checked()
    expect(by_data("demo-angle-label")).to_contain_text("Neutral")

    by_data("preg-button").click()
    expect(planes.locator("fieldset")).to_be_hidden()
    expect(by_data("guide-context")).to_contain_text("Sagittal")
    planes.locator("summary").press("Enter")
    expect(sagittal).to_be_visible()
    expect(sagittal).to_be_checked()
    planes.locator("summary").press("Enter")
    if page.viewport_size["width"] <= 720:
        order = [workspace.locator(selector).bounding_box()["y"] for selector in
                 (".trend-card", ".preg-workbench .ms-main", ".moment-card", ".slice-card")]
        assert order == sorted(order), f"Phone study order: {order}"
    expect(by_data("week")).to_have_value("32")
    by_data("scenario").select_option("carry")
    expect(by_data("load-now")).to_have_text("6.0")
    by_data("pin").click()
    expect(by_data("delta")).to_have_text("0.0 N·m")
    torso_at_pin = by_data("body-pin").text_content()
    for _ in range(10):
        by_data("reach").press("ArrowRight")
    expect(by_data("reach")).to_have_value("20")
    expect(by_data("delta")).to_have_text("+2.0 N·m")
    expect(by_data("body-now")).to_have_text(torso_at_pin)
    chart = by_data("moment-chart")
    rows = by_data("trend-table").get_by_role("row")
    workspace.get_by_text("Values at study weeks", exact=True).click()
    expect(rows).to_have_count(5)
    weeks = by_data("trend-table").get_by_role("rowheader").all_text_contents()
    assert weeks == ["9", "21", "28", "32", "37"], weeks
    cells = rows.nth(3).get_by_role("cell")
    expect(cells.nth(0)).to_have_text(by_data("total-now").text_content())
    expect(cells.nth(1)).to_have_text(by_data("total-pin").text_content())
    saved_moment = by_data("total-pin").text_content()
    by_data("week").press("End")
    expect(chart).to_have_attribute("aria-label", re.compile(r"Current week 37,.*Pinned week 32,"))
    expect(by_data("total-pin")).to_have_text(saved_moment)
    expect(rows.last.get_by_role("cell").first).to_have_text(by_data("total-now").text_content())
    expect(rows.last.get_by_role("cell").last).not_to_have_text(saved_moment)
    expect(by_data("series-week")).to_have_text("37")
    expect(by_data("series-current")).to_have_text("18.7")
    expect(by_data("series-pinned")).to_have_text("16.7")
    expect(by_data("total-pin")).to_have_text("13.2")
    expect(by_data("delta")).to_have_text("+5.5 N·m")
    by_data("week").press("ArrowLeft")
    expect(by_data("series-week")).to_have_text("36")
    expect(by_data("series-current")).to_have_text(by_data("total-now").text_content())
    by_data("level").select_option("L6")
    expect(by_data("scene")).to_have_attribute("aria-label", re.compile("L6 section"))
    by_data("open-sources").click()
    check_source_width(workspace, 2 if exhaustive else 1)
    by_data("anatomy-button").click()
    expect(planes).to_have_attribute("open", "")
    expect(sagittal).to_be_checked()
    by_data("cases-button").click()
    expect(by_data("case-title")).to_have_text("Focal lumbar disc herniation")
    overflow = workspace.locator("html").evaluate("e => e.scrollWidth - e.clientWidth")
    assert overflow <= 2, f"Workspace overflows the viewport by {overflow} pixels"
    if exhaustive:
        page.set_viewport_size({"width": 1850, "height": 930})
        by_data("open-sources").click()
        check_source_width(workspace, 3)


def main():
    with local_app() as address, sync_playwright() as api:
        browser = api.chromium.launch()
        try:
            for width in (1390, 375, 320):
                page = browser.new_page(viewport={"width": width, "height": 930}, has_touch=width < 600,
                                        reduced_motion="reduce" if width == 320 else "no-preference")
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                try:
                    page.goto(address)
                    check_workspaces(page, exhaustive=width == 1390)
                    assert not errors, errors
                    print(f"Passed {width}px workspace checks.", flush=True)
                finally:
                    page.close()
        finally:
            browser.close()
    print(f"Exercised all {len(CASES)} catalog records and the pinned-load experiment.")


if __name__ == "__main__":
    main()

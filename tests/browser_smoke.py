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


def check_workspaces(page, *, exhaustive):
    workspace = page.frame_locator('iframe[title*="interactive anatomy and pregnancy"]')

    def by_data(field):
        return workspace.locator(f"[data-{field}]")

    expect(workspace.locator(".brand")).to_have_text("jananī", timeout=30_000)
    workspace.locator("html").evaluate("() => document.fonts.ready.then(() => true)")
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
    by_data("guide-plane").select_option("transverse")
    by_data("demo-angle").press("End")
    expect(by_data("demo-angle-label")).to_contain_text("left rotation")
    by_data("guide-plane").select_option("sagittal")
    expect(by_data("demo-angle-label")).to_contain_text("Neutral")

    by_data("preg-button").click()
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
    by_data("level").select_option("L6")
    expect(by_data("scene")).to_have_attribute("aria-label", re.compile("L6 section"))
    by_data("open-sources").click()
    expect(by_data("origin-notes")).to_have_attribute("open", "")
    by_data("cases-button").click()
    expect(by_data("case-title")).to_have_text("Focal lumbar disc herniation")
    overflow = workspace.locator("html").evaluate("e => e.scrollWidth - e.clientWidth")
    assert overflow <= 2, f"Workspace overflows the viewport by {overflow} pixels"


def main():
    with local_app() as address, sync_playwright() as api:
        browser = api.chromium.launch()
        try:
            for width in (1390, 375):
                page = browser.new_page(viewport={"width": width, "height": 930}, has_touch=width < 600)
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

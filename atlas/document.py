"""Assemble trusted, local simulator assets into one Streamlit iframe document."""
import base64
from html import escape
import json
from pathlib import Path

from . import APP_NAME

ROOT = Path(__file__).resolve().parent
# These scripts share one private scope. Initializers use earlier declarations.
SCRIPTS = (
    "vendor/tiny-inflate.js",
    "engine/pregnancy/stages.js",
    "engine/elements.js",
    "engine/anatomy/skeleton.js",
    "engine/pregnancy/mechanics.js",
    "engine/rendering/palette.js",
    "engine/anatomy/pose.js",
    "engine/pregnancy/surface.js",
    "engine/rendering/canvas.js",
    "engine/pregnancy/scene.js",
    "engine/pregnancy/section.js",
    "engine/anatomy/planes.js",
    "engine/anatomy/plane-picker.js",
    "engine/anatomy/explorer.js",
    "engine/conditions/catalog.js",
    "engine/conditions/geometry.js",
    "engine/conditions/model.js",
    "engine/conditions/sections.js",
    "engine/conditions/comparison.js",
    "engine/conditions/viewer.js",
    "engine/pregnancy/trend.js",
    "engine/controls.js",
)


def read(relative_path):
    return (ROOT / relative_path).read_text(encoding="utf-8")


def case_index(cases):
    groups = {}
    for case in cases:
        groups.setdefault(case["group"], []).append(case)
    sections = []
    for group, items in groups.items():
        choices = "".join(
            f'<button type="button" value="{escape(item["id"])}" aria-pressed="false">'
            f'<span>{escape(item["name"])}</span></button>' for item in items
        )
        sections.append(
            f'<section data-group="{escape(group)}"><h3>{escape(group)}</h3>{choices}</section>'
        )
    return "\n".join(sections)


def render_document():
    """Read the active assets for this page load, including stylesheet-only releases."""
    cases = json.loads(read("data/conditions.json"))
    data = {name: json.loads(read(f"data/{name}.json")) for name in ("skeleton", "joints", "calibration")}
    data["conditions"] = cases
    data["geometry"] = base64.b64encode((ROOT / "data/skeleton.deflate").read_bytes()).decode("ascii")
    # JSON cannot close the data element, even when a future reference includes HTML.
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    layout = (
        read("ui/workspace.html")
        .replace("__APP_NAME__", escape(APP_NAME))
        .replace("__CASE_INDEX__", case_index(cases))
        .replace("__CASE_COUNT__", str(len(cases)))
    )
    font = base64.b64encode((ROOT / "assets/dm-sans-latin.woff2").read_bytes()).decode("ascii")
    display_font = base64.b64encode((ROOT / "assets/instrument-serif-latin.woff2").read_bytes()).decode("ascii")
    theme = read("ui/workstation.css").replace("__FONT_DATA__", font).replace("__DISPLAY_FONT__", display_font)
    code = "\n".join(read(path) for path in SCRIPTS)
    return (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">'
        f'<title>{escape(APP_NAME)}</title>'
        '<style>' + read("ui/layout.css") + '\n' + theme + '\n' + read("ui/study-tools.css") + '</style></head><body>'
        + read("assets/icons.svg") + layout + '<script type="application/json" id="atlas-data">'
        + payload + '</script><script>(()=>{"use strict";\n'
        + 'const projectData=JSON.parse(document.getElementById("atlas-data").textContent);\n'
        + code + '\n})();</script></body></html>'
    )

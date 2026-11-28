"""Build the human-readable case index from the data used by the simulator."""

import argparse
from collections import defaultdict
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "atlas/data/conditions.json"
DESTINATION = ROOT / "docs/case-catalog.md"
VIEW_NAMES = {
    "3d": "3D close-up",
    "axial": "Axial disc section",
    "foramen": "Side section of the foramen",
    "endplate": "Sagittal endplate section",
    "trabecular": "Trabecular cutaway",
    "si": "Oblique SI joint section",
    "carpal": "Carpal tunnel section",
    "hip": "Coronal hip section",
    "knee": "Coronal knee section",
}


def markdown_cell(value):
    return value.replace("|", "\\|").replace("\n", " ")


def render_catalog(cases):
    groups = defaultdict(list)
    for case in cases:
        groups[case["group"]].append(case)

    lines = [
        "# Case catalog",
        "",
        f"jananī includes {len(cases)} teaching cases in {len(groups)} groups. "
        "The opening view is the one displayed when you select the case. "
        "Each source provides clinical context for the finding. The control names "
        "and geometric endpoints belong to the teaching model.",
        "",
        "Most cases use a slider to vary one finding. The pelvic girdle pain case "
        "lets you choose possible symptom sites. A tissue section depicts an "
        "internal change, and the whole-skeleton view places the site in context.",
        "",
        "[Open the simulator](https://janani.streamlit.app/) · "
        "[Model methods](models-and-sources.md) · [Repository overview](../README.md)",
    ]
    for group, entries in groups.items():
        lines.extend([
            "",
            f"## {group}",
            "",
            "| Condition | Opening view | Control | Reference |",
            "| --- | --- | --- | --- |",
        ])
        for case in entries:
            title, url = case["source"]
            view = "3D symptom map" if case["id"] == "pgp" else VIEW_NAMES[case["mode"]]
            cells = (case["name"], view, case["control"], f"[{title}]({url})")
            lines.append("| " + " | ".join(markdown_cell(cell) for cell in cells) + " |")
    lines.extend([
        "",
        "The catalog is generated from the [runtime case records](../atlas/data/conditions.json). "
        "To change a case or add a teaching example, see the [contributor guide](../CONTRIBUTING.md#add-a-condition).",
        "",
    ])
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="check the committed index without writing")
    args = parser.parse_args()
    output = render_catalog(json.loads(CATALOG.read_text(encoding="utf-8")))
    if args.check:
        if not DESTINATION.exists() or DESTINATION.read_text(encoding="utf-8") != output:
            parser.exit(1, "Case index is stale. Run python tools/build_case_catalog.py\n")
        print("The case index matches the runtime catalog.")
    else:
        DESTINATION.write_text(output, encoding="utf-8", newline="\n")
        print("Updated docs/case-catalog.md")


if __name__ == "__main__":
    main()

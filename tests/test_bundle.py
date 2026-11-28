"""Data, packaging and documentation checks that need only the standard library."""

import base64
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from urllib.parse import unquote, urlsplit
import zlib

from atlas import APP_NAME
from atlas.document import ROOT, SCRIPTS, render_document

REPOSITORY = ROOT.parent


def load_data(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


class DocumentProbe(HTMLParser):
    """Read the same embedded payload and case controls that reach the browser."""

    def __init__(self):
        super().__init__()
        self.case_buttons = []
        self.payload_chunks = []
        self.title = []
        self.external_scripts = []
        self.reading = None

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "button" and "value" in attrs and "aria-pressed" in attrs:
            self.case_buttons.append(attrs["value"])
        if tag == "title":
            self.reading = "title"
        if tag == "script":
            self.reading = "payload" if attrs.get("id") == "atlas-data" else None
            if "src" in attrs:
                self.external_scripts.append(attrs["src"])

    def handle_endtag(self, tag):
        if tag in ("script", "title"):
            self.reading = None

    def handle_data(self, data):
        if self.reading == "payload":
            self.payload_chunks.append(data)
        elif self.reading == "title":
            self.title.append(data)


class BundleTests(unittest.TestCase):
    def test_catalog_has_unique_ids_and_complete_case_records(self):
        required = {"id", "name", "site", "mode", "group", "control", "description", "notes"}
        cases = load_data("conditions.json")
        self.assertTrue(cases)
        ids = [case["id"] for case in cases]
        self.assertEqual(len(ids), len(set(ids)))
        for case in cases:
            with self.subTest(case=case.get("id")):
                for key in required:
                    self.assertIsInstance(case.get(key), str)
                    self.assertTrue(case[key].strip(), key)
                self.assertRegex(case["id"], r"^[A-Za-z][A-Za-z0-9_-]*$")
                label, url = case["source"]
                self.assertTrue(label.strip())
                address = urlsplit(url)
                self.assertEqual(address.scheme, "https")
                self.assertTrue(address.hostname)

    def test_script_manifest_includes_each_engine_and_vendor_file_once(self):
        expected = {
            path.relative_to(ROOT).as_posix()
            for folder in ("engine", "vendor")
            for path in (ROOT / folder).rglob("*.js")
        }
        self.assertCountEqual(SCRIPTS, expected)

    def test_assembled_document_preserves_assets_and_case_order(self):
        page = render_document()
        probe = DocumentProbe()
        probe.feed(page)
        probe.close()
        payload = json.loads("".join(probe.payload_chunks))
        self.assertEqual("".join(probe.title), APP_NAME)
        self.assertEqual(probe.external_scripts, [])
        self.assertNotRegex(page, r"__(APP_NAME|CASE_COUNT|CASE_INDEX|FONT_DATA|DISPLAY_FONT)__")
        for name in ("dm-sans-latin.woff2", "instrument-serif-latin.woff2"):
            content = (ROOT / "assets" / name).read_bytes()
            self.assertIn(base64.b64encode(content).decode("ascii"), page)
        for key in ("skeleton", "joints", "calibration", "conditions"):
            self.assertEqual(payload[key], load_data(f"{key}.json"))
        groups = {}
        for case in payload["conditions"]:
            groups.setdefault(case["group"], []).append(case["id"])
        self.assertEqual(probe.case_buttons, [case_id for group in groups.values() for case_id in group])
        packed = (ROOT / "data/skeleton.deflate").read_bytes()
        self.assertEqual(base64.b64decode(payload["geometry"], validate=True), packed)

    def test_next_document_reads_a_changed_stylesheet(self):
        marker = "/* updated source panel */"
        with TemporaryDirectory() as directory:
            bundle = Path(directory) / "atlas"
            shutil.copytree(ROOT, bundle)
            with patch("atlas.document.ROOT", bundle):
                self.assertFalse(marker in render_document())
                with (bundle / "ui/workstation.css").open("a", encoding="utf-8") as stylesheet:
                    stylesheet.write("\n" + marker)
                self.assertTrue(marker in render_document(), "New page received the previous stylesheet")

    def test_mesh_boundaries_and_decoded_triangle_indices(self):
        manifest = load_data("skeleton.json")
        packed = (ROOT / "data/skeleton.deflate").read_bytes()
        raw = zlib.decompress(packed, wbits=-zlib.MAX_WBITS)
        self.assertEqual(len(raw), manifest["rawLength"])
        parts = manifest["parts"]
        self.assertTrue(parts)
        self.assertEqual(len(parts), len({part[0] for part in parts}))
        offset = 0
        for name, group, link, nv, nf, center, region, origin, scale in parts:
            with self.subTest(surface=name):
                self.assertGreater(nv, 0)
                self.assertGreater(nf, 0)
                self.assertGreater(scale, 0)
                self.assertEqual(len(origin), 3)
                face_start = offset + 6 * nv
                offset += 7 * nv + 6 * nf
                self.assertLessEqual(offset, len(raw), "record exceeds payload")
                # Each component stores its low bytes followed by its high bytes.
                # A accumulates between triangles. B and C are offsets from A.
                first = 0
                for i in range(nf):
                    j = face_start + i
                    first += raw[j] + (raw[j + nf] << 8)
                    second = first + raw[j + 2 * nf] + (raw[j + 3 * nf] << 8)
                    third = first + raw[j + 4 * nf] + (raw[j + 5 * nf] << 8)
                    if max(first, second, third) >= nv:
                        self.fail(f"Triangle {i} refers to a vertex outside {name}")
        self.assertEqual(offset, len(raw))

    def test_readme_coverage_table_matches_runtime_groups(self):
        counts = Counter(case["group"] for case in load_data("conditions.json"))
        readme = (REPOSITORY / "README.md").read_text(encoding="utf-8")
        rows = re.findall(r"^\| ([^|]+?) \| (\d+) \|", readme, flags=re.MULTILINE)
        self.assertEqual({name: int(count) for name, count in rows}, dict(counts))

    def test_local_documentation_links_resolve(self):
        pages = [REPOSITORY / "README.md", REPOSITORY / "CONTRIBUTING.md"]
        pages.extend((REPOSITORY / "docs").glob("*.md"))
        for document in pages:
            body = document.read_text(encoding="utf-8")
            for target in re.findall(r"\]\(([^)\s]+)\)", body):
                address = urlsplit(target)
                if address.scheme or address.netloc or not address.path:
                    continue
                with self.subTest(document=document.name, link=target):
                    self.assertTrue((document.parent / unquote(address.path)).exists())


if __name__ == "__main__":
    unittest.main()

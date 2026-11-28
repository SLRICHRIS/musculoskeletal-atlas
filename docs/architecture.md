# Architecture

jananī has a small Python host and a browser-based simulation engine. The boundary between them is a single HTML document. Streamlit owns the page and its session. The document owns the three workspaces, current selection, camera, pinned pregnancy configuration and animation loop. [Streamlit entry point](../streamlit_app.py) · [Document builder](../atlas/document.py)

## From checkout to pixels

```mermaid
flowchart TD
    A["Case catalog, landmarks and CT mesh"] --> B["Python document builder"]
    C["Workspace HTML, styles and scripts"] --> B
    B --> D["Streamlit iframe"]
    D --> E["Decode surfaces and initialize views"]
    E --> F["Conditions"]
    E --> G["Female skeleton"]
    E --> H["Pregnancy lab"]
    F --> I["Draw canvases and update readouts"]
    G --> I
    H --> I
```

1. Python reads the case records, creates the searchable case directory and assembles the styles, scripts and data payload. It embeds the compressed mesh and both typefaces as base64. Each new page load reads the current assets, so an HTML or stylesheet update reaches new sessions in the same Python process.
2. In the iframe, the bundled decoder expands the raw DEFLATE mesh. The anatomy loader reconstructs vertex positions and face indices, computes normals and bounds, and indexes the surfaces by identifier.
3. A case selection, slider change or pointer gesture updates browser state. The active workspace schedules a redraw using `requestAnimationFrame`. Reference and example views share the selected posture and camera when the comparison calls for matched views.
4. The renderer projects surfaces onto the canvas and resolves depth. It also retains surface IDs for hit testing. Tissue schematics have their own 2D drawing routines. Text labels, numerical readouts and controls remain accessible as HTML.

Changing a case or camera uses the data already present in the iframe. Reloading the document creates a new workspace and resets its transient state.

## Where a change belongs

| Change | Implementation |
| --- | --- |
| Page chrome, icon or iframe embedding | [streamlit_app.py](../streamlit_app.py) |
| Name shared by the page and browser document | [atlas/__init__.py](../atlas/__init__.py) |
| Script order, data embedding or catalog markup | [document.py](../atlas/document.py) |
| Geometry decoding, upright pose, selection or plane guides | [anatomy](../atlas/engine/anatomy/) |
| Case definitions, 3D transformations, local sections or comparison UI | [conditions](../atlas/engine/conditions/) and [conditions.json](../atlas/data/conditions.json) |
| Pregnancy input tables, posture and load calculation | [stages.js](../atlas/engine/pregnancy/stages.js) and [mechanics.js](../atlas/engine/pregnancy/mechanics.js) |
| Torso surface, pregnancy scene or plane intersections | [pregnancy](../atlas/engine/pregnancy/) |
| Common camera, depth buffer, rasterizer or color handling | [rendering](../atlas/engine/rendering/) |
| HTML elements, workspace styling and event dispatch | [UI](../atlas/ui/), [element bindings](../atlas/engine/elements.js) and [controls](../atlas/engine/controls.js) |
| Registered comparison, plane thumbnails and gestational chart | [Comparison controls](../atlas/engine/conditions/comparison.js), [plane cards](../atlas/engine/anatomy/plane-picker.js) and [moment series](../atlas/engine/pregnancy/trend.js) |
| Third-party decompressor and distribution notices | [vendor](../atlas/vendor/) and [notices](../notices/) |

## Data contracts

| File | Contract |
| --- | --- |
| [skeleton.json](../atlas/data/skeleton.json) | Ordered mesh manifest, seven sagittal pivots and the expected decompressed byte count. Each part records its name, group, linkage, vertex and triangle counts, optional lumbar center, display region, quantization origin and scale. |
| [skeleton.deflate](../atlas/data/skeleton.deflate) | Mesh payload in the same part order. Each part has three streams of quantized vertex coordinates, three face-index streams and one shading byte per vertex. For a part with V vertices and F triangles, the unpacked size is 7V + 6F bytes. |
| [joints.json](../atlas/data/joints.json) | Left and right joint landmarks and foot angles used when posing the limbs. |
| [calibration.json](../atlas/data/calibration.json) | Vertebral geometry and site-specific landmarks, gaps and directions used to position illustrative changes. |
| [conditions.json](../atlas/data/conditions.json) | Stable case ID, display name, catalog group, site, default display mode, control label, teaching description, interpretation note and source. |

Geometry is stored as 143 labeled surfaces containing 73,691 vertices and 147,115 triangles. The packed binary and manifest form a pair. A changed part order alters how every following part is decoded. The tests check the inflated size, record boundaries and decoded triangle indices. [Mesh decoder](../atlas/engine/anatomy/skeleton.js) · [Data and bundle tests](../tests/test_bundle.py)

## How a condition reaches the screen

Use `hernia` as a trace through the implementation.

1. Its catalog record supplies the display name **Focal lumbar disc herniation**, site `lumbar`, default mode `axial`, control label, notes and clinical reference. [Case records](../atlas/data/conditions.json)
2. Selecting the record resets the blend to its illustrated endpoint, configures the available views and places the record's notes and source in the interface. [Viewer](../atlas/engine/conditions/viewer.js)
3. In the axial view the section renderer draws the reference at zero blend and the example at the selected blend. In the 3D cutaway the scene builder applies the disc geometry and positions the surrounding anatomy. [Tissue sections](../atlas/engine/conditions/sections.js) · [Condition model](../atlas/engine/conditions/model.js) · [Geometry helpers](../atlas/engine/conditions/geometry.js)
4. The displayed measurement, legend and accessible canvas description follow the active case. The browser test opens each catalog record and verifies its title, source and control response. [Browser tests](../tests/browser_smoke.py)

## View state and rendering costs

A case's magnitude determines its example geometry. Camera direction and posture are inputs to both case renders. In Wipe layout the two canvases share the same box. Moving the divider updates a CSS clipping boundary on the finished example, so a pointer move does not request another skeletal render. Changing a case, camera or posture goes through the existing redraw path. The layout preference survives temporary returns to paired-only views. [Comparison state](../atlas/engine/conditions/comparison.js) · [Responsive styles](../atlas/ui/study-tools.css)

The pregnancy chart caches one 29-point series per configuration. The cache key includes fixed angle, adaptive-lean flag, held mass and reach. Each week is evaluated through the same `describe` function that feeds the moment table. Moving through the timeline reuses these arrays and updates marker positions and exact readings. Each series is recomputed when its own settings change. The two markers use the actual current and saved weeks, respectively. [Trend renderer](../atlas/engine/pregnancy/trend.js) · [Model equations](../atlas/engine/pregnancy/mechanics.js)

Plane selection, surface visibility and axis visibility are shared by the skeleton and pregnancy workspaces. Each workspace independently remembers whether its guide panel is expanded. The illustrated control and the 3D plane renderer draw from the same plane basis and axis normal. [Plane definitions](../atlas/engine/anatomy/planes.js) · [Design walkthrough](interaction-design.md)

## Script assembly

The scripts use a shared private JavaScript scope. Some files initialize objects immediately from earlier declarations. The `SCRIPTS` tuple in the document builder specifies their execution order. A file added to the engine must appear there once. The bundle tests compare the declared sources to the files on disk, assemble the document and check that the embedded payload and catalog survive serialization. [Script manifest](../atlas/document.py)

There is no JavaScript package installation step. The Python runtime reads the shipped source and assets from the repository. The schematic and 3D browser tests launch the same Streamlit entry point used in production. [Contributor guide](../CONTRIBUTING.md)

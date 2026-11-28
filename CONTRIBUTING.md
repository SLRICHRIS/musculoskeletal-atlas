# Contributing to jananī

For a first change, start with the workspace you want to affect. **Conditions** uses a catalog record and a case-specific visual model. **Female skeleton** uses the CT surfaces, selection and anatomical guides. **Pregnancy lab** uses stage tables and a static loading calculation. The source map and illustrated design guide describe where each feature lives and how a reader interacts with it. [Architecture](docs/architecture.md) · [Interaction design](docs/interaction-design.md)

## Set up a development checkout

Follow the platform-specific virtual-environment instructions in the [README](README.md#run-locally). Use the same interpreter when installing development dependencies and launching tests. The commands below use `python` for that interpreter. On Windows, you can substitute `.\.venv\Scripts\python.exe`. On macOS and Linux, use `.venv/bin/python`.

```shell
python -m pip install -r requirements-dev.txt
python -m playwright install --only-shell chromium
```

The development requirements include Streamlit and the browser test driver. Chromium is used by the tests. The deployed application installs only [requirements.txt](requirements.txt).

## Run the checks

From the repository root, run the checks that correspond to your change.

| Command | What it verifies |
| --- | --- |
| `python -m unittest discover -s tests -v` | Catalog identity and sources, README coverage counts, script manifest, embedded data, mesh record boundaries, triangle indices and local documentation paths. |
| `python tools/build_case_catalog.py --check` | The human-readable case catalog matches the JSON used by the application. |
| `python tests/browser_smoke.py` | The real Streamlit entry point starts in a temporary local process. Chromium opens all cases on desktop, checks the slider or symptom picker, verifies that changing scoliosis affects only the example canvas, and checks Wipe registration, layout fallbacks, radio-key navigation, remembered guides and the gestational chart at 1390, 375 and 320 pixels. |
| `python -m streamlit run streamlit_app.py` | Starts the app for manual review of the geometry, labels and interactions you changed. |

GitHub Actions runs these checks on pushes to `main` and on pull requests. The scripted browser tests start and stop their own server. On a fresh Linux machine, `python -m playwright install --with-deps --only-shell chromium` also installs the browser's operating-system dependencies. [Verification workflow](.github/workflows/verify.yml) · [Playwright installation](https://playwright.dev/python/docs/library)

## Add a condition

1. **Choose the finding and reference.** Identify the visual change a learner should see and a clinical or anatomical source that describes it. In the notes, identify any illustrative magnitude, reconstructed tissue or ambiguous interpretation.
2. **Add a catalog record.** Use a stable `id`, a reader-facing `name`, a catalog `group`, an anatomical `site`, the default `mode`, a `control` label, `description`, `notes` and a `source` pair containing its label and HTTPS URL. The existing `hernia` record is a worked example. [Case records](atlas/data/conditions.json)
3. **Connect it to anatomy.** Reuse an existing site in `caseSites` where appropriate. A new site needs a focal bone, center and framing dimensions. Verify that referenced mesh names exist in the manifest. Keep required new measurements alongside the other derived landmarks. [Site definitions and case scenes](atlas/engine/conditions/model.js) · [Landmarks](atlas/data/calibration.json)
4. **Implement the reference and illustrated endpoint.** In `caseScene`, return the transforms, replacement meshes or additional structures and the readout for this case. Check the units on screen. If the change is internal, provide the corresponding section in `renderCaseDiagram` and confirm the opening view, legend and available controls. For a new section mode, update the view names used by the UI and catalog generator. [Geometry helpers](atlas/engine/conditions/geometry.js) · [Tissue sections](atlas/engine/conditions/sections.js) · [Viewer](atlas/engine/conditions/viewer.js) · [Catalog generator](tools/build_case_catalog.py)
5. **Review the result.** Open the case at both endpoints, switch between local and whole-body views, rotate the model and check the source link. Where the case supports pregnancy posture, verify matched framing and posture in the two views.
6. **Update its documentation.** Run `python tools/build_case_catalog.py`. Update the overview counts in the README if coverage changes. Run the data and browser checks before submitting the change.

A catalog row makes the case searchable. The scene or section implementation gives its controls a visible effect. The browser test exercises the opening view of every case and checks that each adjustable readout changes at both endpoints.

## Change a pregnancy calculation

Trace the input through [stages.js](atlas/engine/pregnancy/stages.js), [mechanics.js](atlas/engine/pregnancy/mechanics.js) and the [readout update](atlas/engine/controls.js). Document the source table, native unit, conversion and sign convention in the [model guide](docs/models-and-sources.md). For an equation change, add an example whose result can also be calculated by hand.

The signed chart and exact table both call the model. When changing an input, include it in the trend cache key if it affects a trajectory. Keep the saved-week marker independent of the week slider. [Trend renderer](atlas/engine/pregnancy/trend.js)

For example, the shipped browser test pins an upright 2 kg load at 10 cm of reach and moves it to 20 cm at the same week. The torso moment stays fixed and the displayed total difference is **+2.0 N·m**. That exercise couples a physical invariant to the controls a reader actually uses.

## Change a view or the mesh

- **Markup and styling.** The HTML and JavaScript share `data-*` attributes. A renamed control needs an updated binding and a browser check in its workspace. Resize-sensitive controls are exercised at desktop and phone widths. [UI sources](atlas/ui/)
- **Script order.** Add new browser scripts to `SCRIPTS` in dependency order. The builder concatenates them in one private scope. [Document builder](atlas/document.py)
- **Mesh changes.** Keep the part order, counts, coordinate convention and packed vertex/face streams synchronized. Update attribution when the source or transformation changes. Verify the geometry and inspect the affected surface in the app. [Binary data contract](docs/architecture.md#data-contracts)

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `ModuleNotFoundError: streamlit` | Run installation and launch with the same virtual-environment interpreter. |
| The case appears in search but its readout stays blank | Check its `id` against the scene implementation, its `site` against `caseSites`, and its `mode` against the viewer and section renderer. |
| A new script is missing from the rendered document | Check its path and relative order in `SCRIPTS`. Restart the local Streamlit process after editing bundled JS, CSS or JSON to rebuild the cached document. |
| The catalog check reports a stale index | Run `python tools/build_case_catalog.py` and include the resulting Markdown change. |
| Playwright reports a missing browser executable | Run the Chromium installation command with the same interpreter used for the tests. |

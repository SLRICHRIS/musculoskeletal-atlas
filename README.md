# jananī

**Interactive 3D anatomy and pregnancy biomechanics.** Explore a female skeletal reference, compare 33 musculoskeletal conditions, and measure how a change in posture or hand position affects the modeled bending moment at the base of the spine.

[Open the live simulator](https://janani.streamlit.app/) · [Interaction design and walkthroughs](docs/interaction-design.md) · [Run locally](#run-locally) · [Browse all 33 cases](docs/case-catalog.md) · [Model methods and sources](docs/models-and-sources.md) · [Contributor guide](CONTRIBUTING.md)

![The jananī workspace showing the case library, the reference thoracic spine and a simulated scoliosis example with a 37 mm centerline offset](docs/images/workspace.webp)

## Three ways to explore

| Workspace | What you can do | A useful first comparison |
| --- | --- | --- |
| **Conditions** | Search 33 cases and compare the reference with an example, side by side or through a movable **Wipe** divider. Several cases include a tissue section. | In **Thoracic scoliosis**, move the finding slider to bend the example centerline. Then drag the divider across the same anatomy at a fixed magnification. |
| **Female skeleton** | Inspect 143 labeled skeletal surfaces. Select a bone for a close-up, or choose an illustrated anatomical plane and its perpendicular rotation axis. | Keep **Whole skeleton** selected, choose **Transverse**, then move the trunk angle. The companion view shows rotation around the longitudinal axis with the pelvis fixed. |
| **Pregnancy lab** | Compare two configurations across weeks 9–37. Adjust posture, held mass and reach, inspect a lumbar section, and read the separate torso and load contributions. | Pin a 2 kg load at week 32 and move it 10 cm farther forward. Check the moment change, then advance the week and compare the two curves. |

On phone-width screens, eligible cases open in **Wipe**, and **Case library** expands the searchable list. The pelvic girdle pain map keeps separate front and back views. In the comparison workspace, **Focus view** gives the canvases more room. Press **Esc** to leave focus view. **Case notes and source** explains the individual finding. **Sources** opens the shared model notes.

## What the case library covers

| Catalog group | Cases | Examples |
| --- | ---: | --- |
| Spine · alignment | 4 | Thoracic scoliosis, lumbar flatback |
| Spine · discs and nerves | 7 | Focal disc herniation, central canal stenosis |
| Spine · bone and inflammation | 5 | Wedge compression fracture, vertebral osteomyelitis |
| Spine · posterior arch | 2 | Spina bifida occulta, lumbar spondylolysis |
| Pelvis and pregnancy | 4 | Pelvic girdle pain, pubic symphysis diastasis |
| Jaw and shoulder | 3 | Anterior jaw dislocation, acromioclavicular separation |
| Wrist and hand | 2 | Distal radius fracture, rheumatoid ulnar drift |
| Hip and knee | 4 | Femoral neck fracture, lateral patellar dislocation |
| Ankle and foot | 2 | Achilles tendon rupture, hallux valgus |

Twenty cases open in a 3D close-up and 12 open in a tissue section. The remaining case, pregnancy-related pelvic girdle pain, maps selectable symptom locations. Thirty-two cases let you change a modeled finding. A readout in millimetres, degrees or percentage describes the geometry or the blend toward that particular example. The selected gestational week and the selected condition are independent controls. [Full catalog with controls, views and references](docs/case-catalog.md)

## A two-minute pregnancy experiment

1. Open **Pregnancy lab**, set **Pregnancy week** to **32** and select **Hold a weight**. The preset uses an upright trunk, **2 kg** and **10 cm** of reach ahead of the navel.
2. Click **Pin current**, then set **Reach ahead of navel** to **20 cm**. Leave the week, trunk angle and mass fixed. Read **Change from pinned** under **Spine-base bending moment**.
3. Compare **Current** and **Pinned**. The torso contribution stays the same. The held-weight and combined moments each increase by approximately **2.0 N·m**.
4. Move to week **37**. The chart reads **18.7** and **16.7 N·m** for the two configurations at that week. The saved week-32 snapshot remains at **13.2 N·m**, so **Change from pinned** is now **+5.5 N·m**.

You can reproduce the difference by hand. A 2 kg mass moved horizontally by 0.10 m adds $2 \times 9.80665 \times 0.10 = 1.96133$ N·m before rounding. The app displays one decimal place. The full moment uses the horizontal distance from the spine–pelvis joint, so the absolute load arm also includes the distance from that joint to the navel. [Equations, coordinates and inputs](docs/models-and-sources.md#pregnancy-load-calculation)

The [illustrated design guide](docs/interaction-design.md) shows the registered disc comparison, the transverse-plane movement and the pregnancy experiment as they appear in the running app.

## Run locally

Use **Python 3.12**. Clone the project, then run the commands for your platform from the repository root. The skeleton, fonts, icons and case data ship with the application. Running it requires no API keys, database or model download.

```shell
git clone https://github.com/SLRICHRIS/musculoskeletal-atlas.git
cd musculoskeletal-atlas
```

**Windows PowerShell**

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m streamlit run streamlit_app.py
```

**macOS or Linux**

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m streamlit run streamlit_app.py
```

Open the local URL printed by Streamlit, normally [localhost:8501](http://localhost:8501). Press **Ctrl+C** in that terminal to stop the server. For a quick installation check, open **Conditions** and search for **herniation**. Selecting the result opens the axial disc section.

## How the simulator works

Streamlit serves a self-contained HTML workspace assembled from local files. The browser decodes the skeletal mesh once per document, applies the selected posture or condition, and draws the result onto 2D canvases with a software 3D renderer. A slider or camera change updates the browser scene directly. Python serves the application without handling each animation frame. [Architecture and rendering flow](docs/architecture.md)

| Part of the model | What it represents |
| --- | --- |
| Skeletal reference | 143 labeled surfaces from one adult Visible Human Female CT dataset. This reference has six lumbar vertebrae, grouped finger and toe segments, and partial coverage at both elbows. |
| Condition comparisons | Selected changes in alignment, bone, joint spacing or reconstructed soft tissue. The source linked in each case gives clinical context. The control endpoints are teaching examples. |
| Pregnancy timeline | Five published measurement stages anchor the modeled weeks 9–37. The app interpolates body dimensions and torso-segment properties between those stages. |
| Loading | A static gravitational bending moment in N·m from the modeled torso and an optional held mass. Muscle forces, disc pressure, pain and individual lifting limits are outside the calculation. |

The simulator is designed for teaching and software experimentation. The model notes identify the measurements, illustrative assumptions and anatomical variations that matter when interpreting a view. [Data provenance and attribution](docs/models-and-sources.md#sources-and-reuse)

## Repository guide

| To work on… | Start here |
| --- | --- |
| Streamlit entry point, page title and hosted layout | [streamlit_app.py](streamlit_app.py) and [.streamlit/config.toml](.streamlit/config.toml) |
| The browser document and script load order | [atlas/document.py](atlas/document.py) |
| The skeleton, bone selection and anatomical guides | [atlas/engine/anatomy](atlas/engine/anatomy/) |
| Case geometry, cutaways and comparison controls | [atlas/engine/conditions](atlas/engine/conditions/) and [the case records](atlas/data/conditions.json) |
| Gestation, moments and lumbar cross-sections | [atlas/engine/pregnancy](atlas/engine/pregnancy/) |
| Cameras, projection and rasterization | [atlas/engine/rendering](atlas/engine/rendering/) |
| Interaction states, keyboard behavior and responsive layouts | [Design walkthrough](docs/interaction-design.md) and [study controls](atlas/ui/study-tools.css) |
| Page markup, styles, icons and typefaces | [atlas/ui](atlas/ui/) and [atlas/assets](atlas/assets/) |
| Verification and catalog maintenance | [tests](tests/), [catalog generator](tools/build_case_catalog.py) and [contribution instructions](CONTRIBUTING.md) |

## Verification and deployment

The data and packaging tests use Python's standard library. From the repository root, run the following with Python 3.12.

```shell
python -m unittest discover -s tests -v
python tools/build_case_catalog.py --check
```

The browser tests start a real Streamlit server, open every case on desktop, and exercise the three workspaces at 1390, 375 and 320 pixels. They verify the Wipe divider against the rendered canvases, keyboard-driven anatomical movement, the pinned moment and the chart values. GitHub Actions runs the data and browser checks for pushes to `main` and for pull requests. [Run the checks locally](CONTRIBUTING.md#run-the-checks) · [View verification runs](https://github.com/SLRICHRIS/musculoskeletal-atlas/actions/workflows/verify.yml)

The hosted app tracks the public repository on branch `main`, with `streamlit_app.py` as its entry point and Python 3.12 selected in Community Cloud. Runtime dependencies are in [requirements.txt](requirements.txt). To deploy a fork, choose those same settings with the fork's repository and an available subdomain. [Streamlit deployment guide](https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/deploy)

## Credits

The skeletal surfaces are adapted from *Visible Human Full-Skeleton 3D Bone Models* by Hamid Alavi and Malte Asseln (BoneHub), licensed under CC BY 4.0. The models build on the NLM Visible Human Project and the lower-extremity work by Andreassen and colleagues. Pregnancy inputs come from Perkins and Blackwell and from Haddox, Hausselle and Azoug. The interface uses locally bundled DM Sans and Instrument Serif. Font, icon and decompressor notices accompany the repository. [Sources and asset licenses](docs/models-and-sources.md#sources-and-reuse) · [Bundled notices](notices/)

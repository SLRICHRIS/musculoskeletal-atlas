# Skeletal Atlas

An interactive Streamlit workspace for teaching musculoskeletal anatomy and pregnancy biomechanics. Browse 33 representative conditions in nine regions, explore 143 CT-derived skeletal surfaces, or compare pregnancy postures from weeks 9 to 37.

[Open the live simulator](https://skeletal-atlas.streamlit.app/)

![Skeletal Atlas showing the reference anatomy beside a thoracic scoliosis example](docs/workspace.webp)

## Explore

- **Conditions** opens the searchable case library alongside a reference and a modeled example. Select a case, rotate either 3D view, change posture, or play the comparison. Tissue sections show internal changes. The pelvic girdle pain case maps possible symptom sites.
- **Female skeleton** lets you select a region or individual bone, display the three anatomical planes and their axes, and demonstrate movement in a selected plane.
- **Pregnancy lab** combines a gestational timeline, posture and held-load controls, a lumbar cross-section, and a pinned comparison of gravitational bending moments.

The models illustrate selected anatomy and mechanics. The case slider controls a modeled change. Individual disease progression, pain severity and personal lifting limits are outside its scope. The CT reference has six lumbar vertebrae and partial elbow coverage. Case notes and the Sources panel explain the model assumptions.

## Run

Use Python 3.12 and start from the repository root.

```shell
python -m pip install -r requirements.txt
python -m streamlit run streamlit_app.py
```

On Windows, `py -3.12` can be used in place of `python`.

## Deploy

For Streamlit Community Cloud, select this repository, branch `main`, and entry point `streamlit_app.py`. The application includes the compressed skeleton, fonts and icons. No account secrets, database or external inference service are required.

## Project structure

- `streamlit_app.py` starts the Streamlit workspace.
- `atlas/document.py` assembles local assets once per server process.
- `atlas/engine/` contains skeletal geometry, the software renderer, anatomical guides, pregnancy mechanics, tissue illustrations and case-specific transformations.
- `atlas/data/conditions.json` lists each case, the represented finding and its source.
- `atlas/ui/` contains the interface and responsive layout.

## Attribution

The adapted skeletal surfaces are based on *Visible Human Full-Skeleton 3D Bone Models* by Hamid Alavi and Malte Asseln (BoneHub), distributed under CC BY 4.0. The application simplifies and quantizes the surfaces, poses them upright and deforms selected regions for teaching. The upstream dataset credits the NLM Visible Human Project and the lower-extremity work of Andreassen and colleagues. [Dataset](https://doi.org/10.57967/hf/10464) · [Lower-extremity study](https://doi.org/10.1038/s41597-022-01905-2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The pregnancy model uses published anthropometric and torso-segment data. [Perkins and Blackwell, tables 14–15](https://archive.org/download/DTIC_ADA364792/DTIC_ADA364792.pdf#page=47) · [Haddox and colleagues](https://doi.org/10.1016/j.gaitpost.2019.12.024).

DM Sans, Lucide icons and tiny-inflate are distributed with their license notices in [notices](notices/).

# Model methods and sources

This guide distinguishes the surfaces measured in one CT reference, the published inputs used in pregnancy mode and the illustrative changes applied to a selected case.

## Female skeletal reference

The starting geometry is the adult female subject from BoneHub's *Visible Human Full-Skeleton 3D Bone Models*. jananī uses 143 labeled surfaces from that subject. The mesh has been simplified, quantized, packed and posed upright for interactive display. A surface is a selectable object. For example, the cranium and upper jaw share one label, the sacrum includes the coccyx, and the phalanges of each digit are grouped. The subject has six lumbar vertebrae and partial CT coverage at both elbows. The app preserves these features. [BoneHub dataset card](https://huggingface.co/datasets/BoneHub/visible-human-3d-models)

The model uses centimetres internally. Its origin for whole-body loading and plane guides is the spine–pelvis joint. Positive x points anteriorly, positive y superiorly and positive z toward the subject's left. R and L on the canvas refer to the subject. Regional guides move to the displayed structure while preserving the reference directions. [Plane and axis implementation](../atlas/engine/anatomy/planes.js)

| Plane | Divides the body into | Perpendicular axis | Illustrated trunk movement |
| --- | --- | --- | --- |
| Sagittal | Left and right portions | Mediolateral | Flexion and extension |
| Frontal (coronal) | Anterior and posterior portions | Anteroposterior | Lateral flexion |
| Transverse (axial) | Superior and inferior portions | Longitudinal | Axial rotation |

In the whole-skeleton movement demonstration, a chosen trunk angle is distributed across lumbar and thoracic joints with the pelvis fixed. The pregnancy lab has its own sagittal posture model. [Anatomical terminology](https://openstax.org/books/anatomy-and-physiology-2e/pages/1-6-anatomical-terminology) · [Types of body movements](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements)

## Reading a condition comparison

The left view starts from the reference configuration. The right applies a selected change. Examples include a change in centerline curvature, a translated joint, a cortical fragment or a reconstructed tissue section. The slider interpolates within the example. Units and the interpretation of the endpoint are specific to each case.

- **Thoracic scoliosis** reports an added lateral centerline offset in millimetres. A Cobb angle is a different measurement made on a radiograph.
- **Focal lumbar disc herniation** offers an axial tissue section, a 3D disc cutaway and a whole-skeleton view. Its reconstructed disc and nerve illustrate the relationship between tissues.
- **Pregnancy-related pelvic girdle pain** highlights anterior or posterior symptom sites, or both. Site selection preserves the reference bone alignment. The separate pubic symphysis diastasis case illustrates joint separation.

Selecting pregnancy as the posture applies a common gestational context to both 3D views. Disease severity, probability of a condition and its progression with gestation are outside these models. The catalog links each example to its own clinical reference. [Complete case catalog](case-catalog.md)

## Pregnancy inputs and interpolation

| Input | Source | How jananī uses it |
| --- | --- | --- |
| Standing depth and breadth at navel height | Perkins and Blackwell, tables 14–15, five prenatal visits in a group of 15 participants | Anchor dimensions for an illustrative torso envelope. The displayed observed depth range comes from the nearest visit. [Report](https://archive.org/download/DTIC_ADA364792/DTIC_ADA364792.pdf#page=47) |
| Torso mass and local center of mass | Haddox, Hausselle and Azoug, table 1, published thorax segment | Stage-specific mass and sagittal center-of-mass coordinates. The published values describe a modeled segment. [Paper](https://pubmed.ncbi.nlm.nih.gov/31927359/) |
| Mesh and skeletal landmarks | Visible Human Female reference and derived landmarks | Provides the mesh, axes, joint pivots and slice geometry. [Dataset](https://doi.org/10.57967/hf/10464) |
| Stance, held object and envelope between measured locations | Parameters of this teaching model | A user-chosen sagittal angle and point load, an illustrative backward-lean preset, and an approximate external torso surface. [Mechanics](../atlas/engine/pregnancy/mechanics.js) · [Surface generation](../atlas/engine/pregnancy/surface.js) |

The displayed week labels are 9, 21, 28, 32 and 37 at the five anchors. The torso table uses ages 9.1, 20.9, 28.3, 32.3 and 37.2 weeks. The first standing-dimension observation is at 8.0 weeks. Each table is interpolated on its own age scale. The first and last week controls bound the modeled timeline. [Input tables and interpolation](../atlas/engine/pregnancy/stages.js)

## Pregnancy load calculation

The readout is the **signed static gravitational moment about the mediolateral axis** at the spine–pelvis joint. With masses in kilograms, signed horizontal lever arms in metres and gravity in metres per second squared, the result is in newton-metres.

$$
M = m_{\mathrm{torso}}\,g\,x_{\mathrm{torso}} + m_{\mathrm{held}}\,g\,x_{\mathrm{held}}, \qquad g=9.80665
$$

The torso arm is the anterior coordinate of the posed torso center of mass. The held object's arm is the posed navel's anterior coordinate plus the user-selected reach ahead of the navel. The implementation divides its centimetre coordinates by 100 before multiplication. A positive value denotes forward bending. **Pinned** stores a reference configuration, and the displayed difference is current combined moment minus pinned combined moment. [Moment calculation](../atlas/engine/pregnancy/mechanics.js) · [Displayed readouts](../atlas/engine/controls.js)

| Control | Range or options |
| --- | --- |
| Pregnancy week | 9–37 |
| Sagittal trunk angle | 6° backward to 25° forward |
| Held mass | 0–6 kg, in 0.5 kg steps |
| Reach ahead of navel | 5–35 cm with a nonzero held mass |
| Axial bone section | L1–L6 in this reference, with an offset of −6 to +6 mm |

At fixed posture and week, moving 2 kg 10 cm farther forward adds 1.96133 N·m to the held-weight and total moments. This comparison isolates the effect of reach. The load calculation includes the torso segment and held point mass. Separate limb loads, muscle recruitment, internal disc pressure, dynamic forces and personal lifting limits are outside its scope.

### Comparing weeks and saved configurations

The chart evaluates the same signed equation at each of the 29 integer weeks from 9 through 37 for both configurations. **Settings at week** reports both values at the selected week. The current marker follows the week slider. The pinned marker and the **Pinned** column of the component table retain the saved week. These values agree when the selected week equals the saved week. The **Values at study weeks** table samples both curves at the five labeled anchors. The plotted moments are derived from the simulator's inputs and equations. The source studies supply anthropometric and segment parameters. [Chart implementation](../atlas/engine/pregnancy/trend.js) · [Worked comparison with numerical results](interaction-design.md#read-two-pregnancy-comparisons)

## Interpreting the lumbar section

The horizontal slice intersects triangles in the posed bone mesh and joins the intersection segments into contours. It is viewed from the feet. The selected lumbar level, slice offset and trunk angle determine which contours appear. The axial tissue illustrations in the condition viewer are separately drawn schematics. [Mesh intersection](../atlas/engine/pregnancy/section.js) · [Case schematics](../atlas/engine/conditions/sections.js)

## Sources and reuse

| Material | Attribution and terms |
| --- | --- |
| Adapted skeletal surfaces | Hamid Alavi and Malte Asseln, *Visible Human Full-Skeleton 3D Bone Models*, CC BY 4.0. The upstream work credits the US National Library of Medicine Visible Human Project and Andreassen et al. for lower-extremity segmentations. jananī simplifies, quantizes, re-poses and illustrates selected regional changes. [Dataset](https://doi.org/10.57967/hf/10464) · [Lower-extremity publication](https://doi.org/10.1038/s41597-022-01905-2) · [License](https://creativecommons.org/licenses/by/4.0/) |
| Anthropometry | Teresa Crase Perkins and Sherri U. Blackwell, *Accommodation and Occupational Safety for Pregnant Military Personnel*, 1998. [Public report](https://archive.org/details/DTIC_ADA364792) |
| Torso-segment parameters | A. G. Haddox, J. Hausselle and A. Azoug, *Changes in segmental mass and inertia during pregnancy: A musculoskeletal model of the pregnant woman*, 2020. [Publication](https://doi.org/10.1016/j.gaitpost.2019.12.024) |
| DM Sans | Locally bundled typeface under the SIL Open Font License. [Notice](../notices/DM-Sans-OFL.txt) |
| Instrument Serif | Locally bundled display typeface under the SIL Open Font License. [Upstream](https://github.com/google/fonts/tree/main/ofl/instrumentserif) · [Notice](../notices/Instrument-Serif-OFL.txt) |
| Lucide icons | The bundled icon notice includes the Lucide and upstream Feather terms. [Notice](../notices/Lucide-LICENSE.txt) |
| tiny-inflate | Bundled JavaScript DEFLATE decoder, MIT license. [Notice](../notices/tiny-inflate-MIT.txt) |

These notices apply to their named materials. The repository currently publishes no project-wide license for the application's original code.

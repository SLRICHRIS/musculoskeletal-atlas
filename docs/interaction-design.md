# Interaction design

jananī gives a learner three different jobs. In **Conditions**, compare two versions of the same anatomy. In **Female skeleton**, establish the direction of a movement. In **Pregnancy lab**, change one input and explain the resulting load difference. This guide follows those tasks from the first control to a result you can verify. [Open jananī](https://janani.streamlit.app/) · [Model methods](models-and-sources.md) · [Software architecture](architecture.md)

## Compare a finding at the same scale

Open **Focal lumbar disc herniation** and choose **Wipe**. Drag the gold divider through the axial section. On the left you see the reference. On the right you see the selected example. Now leave the divider in place and move the **Focal protrusion** control. Only that second action changes the illustrated finding. The case notes link to the clinical source for the selected example. [Case catalog](case-catalog.md)

![A movable vertical divider through an aligned drawing of the reference disc and an example focal protrusion. Bone, disc and neural tissue have a labeled legend.](images/registered-wipe.webp)

| Control | What changes | What stays fixed |
| --- | --- | --- |
| Finding slider | The example geometry and its unit-bearing readout | Reference geometry, camera and divider |
| Wipe divider | The proportion of the canvas occupied by each image | Both rendered images and the finding's magnitude |
| Drag on 3D anatomy | The linked camera direction | Magnitude, posture and reveal position |
| Side by side | Each image gets its own frame for inspection | Selected case, magnitude and camera direction |

The two Wipe canvases occupy the same rectangle. Their camera, projection scale and anatomical origin agree. Moving the divider clips the finished example image, so the body neither stretches nor translates as the boundary moves. Tissue drawings use the same section framing. On a phone-width workspace of 600 CSS pixels or less, comparable cases open in Wipe so the learner can use the full width. A manually chosen layout persists across eligible cases in that visit. [Comparison controls](../atlas/engine/conditions/comparison.js) · [Camera and framing](../atlas/engine/conditions/viewer.js)

Some comparisons need two separate views. In **Pregnancy-related pelvic girdle pain**, the front and back views let the learner locate symptoms around different joints. In four internal-tissue cases, the 3D close-up identifies the sample site and the whole-skeleton view shows section insets. These use paired views. Switching back to the relevant tissue section restores Wipe when preferred. The four cases are trabecular osteoporosis, a lytic lesion, sacroiliitis and carpal tunnel compression. [View rules and case definitions](../atlas/engine/conditions/catalog.js)

## Identify a plane, its axis and the movement

Open **Female skeleton**, leave **Whole skeleton** selected and choose **Transverse**. The same card names the longitudinal axis and shows its direction relative to the plane. With the guide overlays enabled, the companion view looks along that axis. Set the **Example trunk movement** control to its positive endpoint and inspect the pelvis and shoulders in both views. Choosing another plane brings the demonstration back to neutral. [Anatomical planes](https://openstax.org/books/anatomy-and-physiology-2e/pages/1-6-anatomical-terminology) · [Types of movement](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements)

| Plane | Divides the body into | Perpendicular rotation axis | Whole-skeleton demonstration |
| --- | --- | --- | --- |
| Sagittal | Left and right portions | Mediolateral, left–right | Flexion and extension |
| Frontal (coronal) | Anterior and posterior portions | Anteroposterior, front–back | Lateral flexion |
| Transverse (axial) | Superior and inferior portions | Longitudinal, head–feet | Axial rotation |

![The transverse plane card selected above the full female skeleton and an end-on view of its longitudinal axis during 15 degrees of left trunk rotation.](images/anatomical-planes.webp)

Each card's drawing uses the same plane coordinates and normal vector as the anatomical renderer. The thumbnail keeps a fixed orientation while the learner rotates the actual skeleton. The plane surface and rotation axis can each be hidden independently. Selecting a named bone changes the companion panel into a close-up. The **Structure** list provides another way to select it. [Plane definitions and movements](../atlas/engine/anatomy/planes.js) · [Card projection](../atlas/engine/anatomy/plane-picker.js) · [Bone selection](../atlas/engine/anatomy/explorer.js)

## Read two pregnancy comparisons

In **Pregnancy lab**, the line chart answers “What would each set of settings produce at the same week?” The **Spine-base bending moment** panel answers “How does the current moment compare with the specific moment I saved?” The weeks can be different. The app labels each quantity in N·m and retains the torso and held-weight contributions.

1. Choose **Hold a weight** at week **32**. Pin the upright **2 kg** configuration at **10 cm** of reach.
2. Change only the reach to **20 cm**. At week 32 the combined moment moves from **13.2** to **15.2 N·m**. The change is **+2.0 N·m** at display precision. The torso contribution stays fixed.
3. Move to week **37**. At that week the chart compares **18.7 N·m** at 20 cm with **16.7 N·m** at 10 cm. The saved snapshot still reads **13.2 N·m** at week 32. Consequently **Change from pinned** reads **+5.5 N·m**. Moving the week slider through the intervening weeks reveals both values at each week.

![A side view of the maternal torso and held mass with the week 37 chart, two line values and a 5.5 N·m change relative to the saved week 32 configuration.](images/pregnancy-comparison.webp)

The solid line and filled circle identify the current configuration. The dashed line and hollow diamond identify the pinned configuration. Both curves use one signed scale including zero. A moving circle indicates the current time, and the diamond stays at the saved time. The chart reevaluates the model at 29 integer weeks. The table under **Values at study weeks** gives the corresponding values for the five labeled study stages. Intermediate points come from the simulator's interpolation. When the backward-lean preset is active, each plotted week uses its own modeled lean. [Chart and sampling](../atlas/engine/pregnancy/trend.js) · [Input tables, equations and limitations](models-and-sources.md#pregnancy-inputs-and-interpolation)

## Screen size, input and state

| Interaction | Behavior |
| --- | --- |
| Narrow screens | The case library collapses into a disclosure. Wipe gives an eligible comparison the full canvas width. The pregnancy chart and week slider precede the model, moment breakdown and section in the single-column reading order. |
| Wider screens | A persistent case list sits beside the comparison. The pregnancy model and chart share a row so posture and load can be inspected together. |
| Model and sources | Open **Sources** from any workspace. The notes flow from top to bottom within each column. A wide screen can show three columns, and a phone presents one continuous column. |
| Keyboard | The divider accepts arrow keys in 1% steps. Home shows the full example and End shows the full reference. Tab enters the plane radio group, then the arrow keys select a plane. The week slider supports keyboard steps. Escape leaves case focus view. |
| Workspace changes | Selected case, pinned configuration, plane and overlay visibility survive navigation within the document. Guide settings start expanded in the skeleton and folded in the pregnancy lab. Each workspace remembers its disclosure state. Reloading the document starts a fresh session. |
| Reading a model without dragging | Named camera orientations, the structure picker, numeric range controls, chart values and the study-week table expose the main comparisons as ordinary HTML controls and text. |
| Playback | The learner starts and pauses the animations. The reduced-motion preference selects coarser updates. Switching workspaces stops playback. |

The visual hierarchy gives the anatomy the darkest surface. Warm paper surrounds the controls. Instrument Serif marks workspace titles and the principal moment readout, while DM Sans carries instructions, labels and units. The colored series are also distinguished by stroke pattern and marker shape. Selected plane cards carry a border and native checked state. Icons accompany text labels. [Workspace styles](../atlas/ui/workstation.css) · [Comparison and chart styles](../atlas/ui/study-tools.css) · [W3C slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) · [W3C radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) · [W3C guidance on complex images](https://www.w3.org/WAI/tutorials/images/complex/)

## What the regression checks establish

The browser suite exercises the actual Streamlit entry point at **1390, 375 and 320 pixels**. It drags the Wipe grip with a desktop pointer and emulated touch, uses the native keyboard range, compares the canvas rectangles and hashes the pixels before and after a reveal change. Dragging the anatomy updates both rendered views and preserves the reveal percentage. A separate check shows that the finding slider changes the scoliosis example while keeping the reference image fixed. Other checks cover the symptom and internal-tissue fallbacks, plane selection by keyboard, neutral reset, guide persistence, the snapshot calculation, the chart values and horizontal overflow. The 320-pixel run enables reduced motion. An additional 1850-pixel layout check opens the source panel and confirms that the last column reaches its right edge. The checks verify the implemented behavior. Clinical validity and usability with a representative learner cohort require separate evaluation. [Browser test](../tests/browser_smoke.py) · [Verification workflow](../.github/workflows/verify.yml)

// Clipping the finished images leaves each panel's camera and pixel scale intact.
const narrowComparison = window.matchMedia("(max-width: 600px)");
let preferredComparison = null;
let comparisonKey = "";

function setWipePosition(value) {
  const position = clamp(Math.round(value), 0, 100);
  const slider = ui["wipe-position"];
  slider.value = String(position);
  slider.setAttribute("aria-valuetext", position + "% reference, " + (100 - position) + "% example");
  ui["comparison-stage"].style.setProperty("--reveal", position + "%");
}

function updateComparisonLayout(record) {
  const map = record.id === "pgp";
  const location = internalOnly.has(record.id) && caseState.view !== "diagram";
  const insets = location && caseState.view === "whole";
  const compatible = !map && !location;
  const preferred = preferredComparison ?? (narrowComparison.matches ? "wipe" : "pair");
  const layout = compatible ? preferred : "pair";
  const key = [layout, map, location, caseState.view].join("/");
  if (comparisonKey === key) return;
  comparisonKey = key;

  const reason = map ? "Symptom locations use separate views." : insets ?
    "Compare the two enlarged tissue sections in their insets." : "The 3D panels locate the tissue section.";
  const kind = map ? "Symptom locations" : insets ? "Tissue section insets" : location ? "Anatomical location" :
    caseState.view === "diagram" ? "Matched tissue sections" : "Linked 3D views";
  ui["comparison-kind"].textContent = kind;
  ui["comparison-stage"].dataset.layout = layout;
  ui["layout-pair"].setAttribute("aria-pressed", String(layout === "pair"));
  ui["layout-wipe"].setAttribute("aria-pressed", String(layout === "wipe"));
  ui["layout-wipe"].disabled = !compatible;
  ui["layout-wipe"].title = compatible ? "Compare two aligned views with a movable divider" : reason;
  ui["wipe-layer"].hidden = layout !== "wipe";
}

function installComparisonLayout() {
  for (const layout of ["pair", "wipe"]) {
    ui["layout-" + layout].addEventListener("click", () => {
      preferredComparison = layout;
      updateComparisonLayout(activeCase());
      invalidate(true);
    });
  }
  narrowComparison.addEventListener("change", () => {
    if (inCases && preferredComparison === null) {
      updateComparisonLayout(activeCase());
      invalidate(true);
    }
  });

  const slider = ui["wipe-position"];
  const layer = ui["wipe-layer"];
  let pointer = null;
  let startX = 0, startPosition = 0;
  function moveDivider(event) {
    const bounds = layer.getBoundingClientRect();
    const delta = event.clientX - startX;
    const remaining = delta < 0 ? startPosition : 100 - startPosition;
    const distance = delta < 0 ? startX - bounds.left : bounds.right - startX;
    setWipePosition(startPosition + delta * remaining / Math.max(1, distance));
  }
  layer.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = event.pointerId;
    startX = event.clientX;
    startPosition = Number(slider.value);
    layer.setPointerCapture(pointer);
    slider.focus({preventScroll: true});
    event.preventDefault();
  });
  layer.addEventListener("pointermove", event => {
    if (event.pointerId === pointer) moveDivider(event);
  });
  layer.addEventListener("lostpointercapture", () => { pointer = null; });
  slider.addEventListener("input", () => setWipePosition(Number(slider.value)));
  setWipePosition(50);
}

// Each glyph projects the same model-space plane and normal as the anatomy renderer.
function drawPlaneGlyphs() {
  const size = [52, 42];
  const style = getComputedStyle(root);
  const colors = {
    sagittal: style.getPropertyValue("--viz-series-1").trim(),
    frontal: style.getPropertyValue("--viz-series-5").trim(),
    transverse: style.getPropertyValue("--viz-series-3").trim()
  };
  const projectPoint = ([x, y, z]) => [26 - 8*x + 8*z, 21 + 3.6*x - 10*y + 3.6*z];

  for (const choice of ui["plane-choices"].querySelectorAll("label")) {
    const canvas = choice.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    ctx.setTransform(canvas.width / size[0], 0, 0, canvas.height / size[1], 0, 0);
    ctx.clearRect(0, 0, ...size);
    function segment(from, to) {
      ctx.beginPath();
      ctx.moveTo(...projectPoint(from));
      ctx.lineTo(...projectPoint(to));
      ctx.stroke();
    }
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = "#567579";
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        segment([x, y, -1], [x, y, 1]);
        segment([x, -1, y], [x, 1, y]);
        segment([-1, x, y], [1, x, y]);
      }
    }
    const key = choice.querySelector("input").value;
    const planes = key === "all" ? ["sagittal", "frontal", "transverse"] : [key];
    for (const plane of planes) {
      const {n, u, v} = guidePairs[plane];
      ctx.beginPath();
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (const [i, corner] of corners.entries()) {
        const point = [0, 0, 0];
        point[u] = corner[0];
        point[v] = corner[1];
        if (i === 0) ctx.moveTo(...projectPoint(point));
        else ctx.lineTo(...projectPoint(point));
      }
      ctx.closePath();
      ctx.fillStyle = colors[plane] + "52";
      ctx.strokeStyle = colors[plane];
      ctx.lineWidth = 1.1;
      ctx.fill();
      ctx.stroke();
      if (planes.length === 1) {
        const start = [0, 0, 0], end = [0, 0, 0];
        start[n] = -1.48;
        end[n] = 1.48;
        ctx.lineWidth = 1.6;
        segment(start, end);
        const [a, b] = projectPoint(end);
        ctx.beginPath();
        ctx.arc(a, b, 1.8, 0, 2*Math.PI);
        ctx.fillStyle = colors[plane];
        ctx.fill();
      }
    }
  }
}

// The trend and the live moment table use the same signed moment calculation.
const trendSeries = {current: null, pinned: null};
const firstTrendWeek = ageAtLabel[0][0];
const lastTrendWeek = ageAtLabel[ageAtLabel.length - 1][0];

function seriesFor(settings, slot) {
  const key = [settings.angle, settings.adapt, settings.mass, settings.reach].join("/");
  if (trendSeries[slot]?.key !== key) {
    const values = [];
    for (let week = firstTrendWeek; week <= lastTrendWeek; week++) {
      values.push(describe({...settings, week}).total);
    }
    trendSeries[slot] = {key, values};
  }
  return trendSeries[slot];
}

function momentDomain(a, b) {
  const min = Math.min(0, ...a, ...b);
  const max = Math.max(0, ...a, ...b);
  const roughStep = Math.max(1, max - min) / 3.5;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const multiple = [1, 2, 2.5, 5, 10].find(v => v * magnitude >= roughStep);
  const step = multiple * magnitude;
  const low = Math.floor(min / step) * step;
  const high = Math.max(low + step, Math.ceil(max / step) * step);
  return {low, high, step};
}

let trendTableKey = "";
function updateTrendTable(currentLine, pinnedLine) {
  const key = [currentLine.key, pinnedLine.key].join("|");
  if (trendTableKey === key) return;
  trendTableKey = key;
  const rows = ageAtLabel.map(([week]) => {
    const row = document.createElement("tr");
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = String(week);
    row.append(heading);
    const index = week - firstTrendWeek;
    for (const series of [currentLine, pinnedLine]) {
      const value = document.createElement("td");
      value.textContent = series.values[index].toFixed(1);
      row.append(value);
    }
    return row;
  });
  ui["trend-table"].replaceChildren(...rows);
}

function renderMomentTrend() {
  const canvas = ui["moment-chart"];
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const currentLine = seriesFor(current, "current");
  const pinnedLine = seriesFor(pinned, "pinned");
  updateTrendTable(currentLine, pinnedLine);
  const probeWeek = Math.round(liveState.week);
  const index = probeWeek - firstTrendWeek;
  ui["series-week"].textContent = String(probeWeek);
  ui["series-current"].textContent = currentLine.values[index].toFixed(1);
  ui["series-pinned"].textContent = pinnedLine.values[index].toFixed(1);

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(width * ratio), ph = Math.round(height * ratio);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(pw / width, 0, 0, ph / height, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const {low, high, step} = momentDomain(currentLine.values, pinnedLine.values);
  const left = 34, right = width - 14, top = 12, bottom = height - 24;
  const x = week => left + (week - firstTrendWeek) / (lastTrendWeek - firstTrendWeek) * (right - left);
  const y = value => bottom - (value - low) / (high - low) * (bottom - top);
  const style = getComputedStyle(canvas);
  const activeColor = style.getPropertyValue("--chart-current").trim();
  const pinnedColor = style.getPropertyValue("--chart-pinned").trim();
  const labelColor = style.getPropertyValue("--quiet").trim();
  ctx.font = '11px "DM Sans", sans-serif';
  ctx.fillStyle = labelColor;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let value = low; value <= high + step / 100; value += step) {
    ctx.fillText(String(Number(value.toFixed(2))), left - 7, y(value));
    ctx.beginPath();
    ctx.moveTo(left, y(value));
    ctx.lineTo(right, y(value));
    ctx.strokeStyle = value === 0 ? "#9baea9" : "#dce5df";
    ctx.lineWidth = value === 0 ? 1.1 : 0.7;
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  for (let week = firstTrendWeek; week <= lastTrendWeek; week += 7) {
    ctx.fillText(String(week), x(week), height - 3);
  }
  function trace(values, color, dashed) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineJoin = "round";
    ctx.lineWidth = dashed ? 1.75 : 2.7;
    ctx.setLineDash(dashed ? [5, 4] : []);
    values.forEach((value, i) => {
      const px = x(firstTrendWeek + i), py = y(value);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  trace(currentLine.values, activeColor, false);
  trace(pinnedLine.values, pinnedColor, true);

  const activeX = x(liveState.week), activeY = y(liveState.total);
  const pinnedX = x(pinnedState.week), pinnedY = y(pinnedState.total);
  ctx.strokeStyle = activeColor;
  ctx.globalAlpha = 0.38;
  ctx.beginPath();
  ctx.moveTo(activeX, top);
  ctx.lineTo(activeX, bottom);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // The larger hollow diamond remains visible when both markers coincide.
  ctx.beginPath();
  ctx.moveTo(pinnedX, pinnedY - 7);
  ctx.lineTo(pinnedX + 7, pinnedY);
  ctx.lineTo(pinnedX, pinnedY + 7);
  ctx.lineTo(pinnedX - 7, pinnedY);
  ctx.closePath();
  ctx.fillStyle = "#fffef9";
  ctx.fill();
  ctx.strokeStyle = pinnedColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(activeX, activeY, 3.8, 0, 2 * Math.PI);
  ctx.fillStyle = activeColor;
  ctx.fill();
  canvas.setAttribute("aria-label",
    "Modeled bending moment from week " + firstTrendWeek + " to " + lastTrendWeek +
    ". Current week " + Number(liveState.week.toFixed(1)) + ", " + liveState.total.toFixed(1) +
    " newton-metres. Pinned week " + Math.round(pinnedState.week) + ", " +
    pinnedState.total.toFixed(1) + " newton-metres. At week " + probeWeek +
    " the pinned settings give " + pinnedLine.values[index].toFixed(1) + " newton-metres.");
}

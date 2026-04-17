const ids = {
  sphInput: document.getElementById("sphInput"),
  sphSlider: document.getElementById("sphSlider"),
  cylInput: document.getElementById("cylInput"),
  cylSlider: document.getElementById("cylSlider"),
  axisInput: document.getElementById("axisInput"),
  axisSlider: document.getElementById("axisSlider"),
  thetaInput: document.getElementById("thetaInput"),
  thetaSlider: document.getElementById("thetaSlider"),
  playButton: document.getElementById("playButton"),
  probeValue: document.getElementById("probeValue"),
  coeffM: document.getElementById("coeffM"),
  coeffA: document.getElementById("coeffA"),
  coeffB: document.getElementById("coeffB"),
  reconSph: document.getElementById("reconSph"),
  reconCyl: document.getElementById("reconCyl"),
  reconAxis: document.getElementById("reconAxis"),
  powerMin: document.getElementById("powerMin"),
  powerMax: document.getElementById("powerMax"),
  powerSpan: document.getElementById("powerSpan"),
  axisText: document.getElementById("axisText"),
  plainSummary: document.getElementById("plainSummary"),
  plotCanvas: document.getElementById("plotCanvas"),
  axisCanvas: document.getElementById("axisCanvas"),
  eyeCanvas: document.getElementById("eyeCanvas"),
};

const state = {
  probeDeg: 0,
  isAnimating: false,
  animationFrame: null,
};

function deg2rad(deg) {
  return (deg * Math.PI) / 180.0;
}

function rad2deg(rad) {
  return (rad * 180.0) / Math.PI;
}

function normalizeAxis180(axisDeg) {
  const wrapped = axisDeg % 180.0;
  return wrapped < 0 ? wrapped + 180.0 : wrapped;
}

function sphCylAxisToCoeffs(sph, cyl, axisDeg) {
  const axis = deg2rad(normalizeAxis180(axisDeg));
  const M = sph + cyl / 2.0;
  const a = -(cyl / 2.0) * Math.cos(2.0 * axis);
  const b = -(cyl / 2.0) * Math.sin(2.0 * axis);
  return { M, a, b };
}

function coeffsToSphCylAxis(M, a, b) {
  const amp = Math.hypot(a, b);
  const cyl = -2.0 * amp;
  const axisDeg = amp < 1e-12 ? 0.0 : normalizeAxis180(rad2deg(0.5 * Math.atan2(b, a)));
  const sph = M - cyl / 2.0;
  return { sph, cyl, axisDeg };
}

function evaluateP(theta, M, a, b) {
  return M + a * Math.cos(2.0 * theta) + b * Math.sin(2.0 * theta);
}

function getPowerExtrema(M, a, b, samples = 720) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < samples; i += 1) {
    const theta = (i / samples) * Math.PI;
    const p = evaluateP(theta, M, a, b);
    min = Math.min(min, p);
    max = Math.max(max, p);
  }
  return { min, max, span: max - min };
}

function drawPlot(canvas, M, a, b, probeDeg) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const pad = { top: 24, right: 20, bottom: 34, left: 48 };
  const samples = 540;
  const points = [];

  for (let i = 0; i < samples; i += 1) {
    const theta = (i / samples) * Math.PI;
    points.push({ theta, value: evaluateP(theta, M, a, b) });
  }

  let yMin = Math.min(...points.map((p) => p.value));
  let yMax = Math.max(...points.map((p) => p.value));
  if (Math.abs(yMax - yMin) < 1e-10) {
    yMin -= 0.5;
    yMax += 0.5;
  }

  const xToPx = (theta) => pad.left + (theta / Math.PI) * (w - pad.left - pad.right);
  const yToPx = (value) => h - pad.bottom - ((value - yMin) / (yMax - yMin)) * (h - pad.top - pad.bottom);

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#0a1017";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#233244";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.left, h - pad.bottom);
  ctx.lineTo(w - pad.right, h - pad.bottom);
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, h - pad.bottom);
  ctx.stroke();

  ctx.strokeStyle = "#1a2737";
  [0, 0.25, 0.5, 0.75, 1.0].forEach((u) => {
    const x = pad.left + u * (w - pad.left - pad.right);
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, h - pad.bottom);
    ctx.stroke();
  });

  ctx.strokeStyle = "#6ea7ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = xToPx(p.theta);
    const y = yToPx(p.value);
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  const probeTheta = deg2rad(normalizeAxis180(probeDeg));
  const probeP = evaluateP(probeTheta, M, a, b);
  const probeX = xToPx(probeTheta);
  const probeY = yToPx(probeP);

  ctx.strokeStyle = "#5d7ca7";
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(probeX, pad.top);
  ctx.lineTo(probeX, h - pad.bottom);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#dbe5f0";
  ctx.beginPath();
  ctx.arc(probeX, probeY, 4, 0, 2 * Math.PI);
  ctx.fill();

  ctx.fillStyle = "#9badc1";
  ctx.font = "12px Consolas, Menlo, Monaco, monospace";
  ctx.fillText("0", pad.left - 2, h - 12);
  ctx.fillText("45", xToPx(Math.PI / 4) - 9, h - 12);
  ctx.fillText("90", xToPx(Math.PI / 2) - 10, h - 12);
  ctx.fillText("135", xToPx((3 * Math.PI) / 4) - 14, h - 12);
  ctx.fillText("180", xToPx(Math.PI) - 16, h - 12);
  ctx.fillText(yMax.toFixed(2), 4, pad.top + 4);
  ctx.fillText(yMin.toFixed(2), 4, h - pad.bottom);
}

function drawAxisIndicator(canvas, axisDeg) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.38;
  const angle = deg2rad(normalizeAxis180(axisDeg));
  const dx = Math.cos(angle) * r;
  const dy = Math.sin(angle) * r;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#0a1017";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#233244";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.stroke();

  ctx.strokeStyle = "#1c2a39";
  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();

  ctx.strokeStyle = "#6ea7ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - dx, cy + dy);
  ctx.lineTo(cx + dx, cy - dy);
  ctx.stroke();

  ctx.fillStyle = "#9badc1";
  ctx.font = "12px Consolas, Menlo, Monaco, monospace";
  ctx.fillText("0", cx + r + 6, cy + 4);
  ctx.fillText("90", cx - 10, cy - r - 8);
}

function drawEyeSimulation(canvas, sph, cyl, axisDeg) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const baseR = Math.min(w, h) * 0.34;
  const flatten = Math.min(Math.abs(cyl) / 8.0, 0.36);
  const rx = baseR * (1.0 + flatten * 0.55);
  const ry = baseR * (1.0 - flatten * 0.55);
  const ang = deg2rad(normalizeAxis180(axisDeg));

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#0a1017";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#233244";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 1.12, 0, 2 * Math.PI);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-ang);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, 2 * Math.PI);
  ctx.fillStyle = "rgba(110, 167, 255, 0.13)";
  ctx.strokeStyle = "#6ea7ff";
  ctx.lineWidth = 1.5;
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#8fb9ff";
  ctx.beginPath();
  ctx.moveTo(-rx * 1.05, 0);
  ctx.lineTo(rx * 1.05, 0);
  ctx.stroke();

  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "#5f7fa8";
  ctx.beginPath();
  ctx.moveTo(0, -ry * 1.05);
  ctx.lineTo(0, ry * 1.05);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.fillStyle = "#9badc1";
  ctx.font = "11px Consolas, Menlo, Monaco, monospace";
  ctx.fillText(`SPH ${sph.toFixed(2)} D`, 10, h - 30);
  ctx.fillText(`CYL ${cyl.toFixed(2)} D`, 10, h - 15);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function syncInputPair(numberInput, sliderInput, opts, fromSlider) {
  const sourceValue = fromSlider ? Number(sliderInput.value) : Number(numberInput.value);
  const clean = Number.isFinite(sourceValue) ? sourceValue : opts.defaultValue;
  const mapped = opts.wrap180 ? normalizeAxis180(clean) : clamp(clean, opts.min, opts.max);
  numberInput.value = mapped.toFixed(opts.decimals);
  sliderInput.value = mapped.toFixed(opts.decimals);
  return mapped;
}

function syncProbePair(fromSlider) {
  const source = fromSlider ? Number(ids.thetaSlider.value) : Number(ids.thetaInput.value);
  const mapped = normalizeAxis180(Number.isFinite(source) ? source : 0);
  state.probeDeg = mapped;
  ids.thetaInput.value = mapped.toFixed(0);
  ids.thetaSlider.value = mapped.toFixed(0);
}

function updateSummary(coeffs, recon, axis, probeDeg) {
  const extrema = getPowerExtrema(coeffs.M, coeffs.a, coeffs.b);
  const probePower = evaluateP(deg2rad(probeDeg), coeffs.M, coeffs.a, coeffs.b);

  ids.powerMin.textContent = `${extrema.min.toFixed(2)} D`;
  ids.powerMax.textContent = `${extrema.max.toFixed(2)} D`;
  ids.powerSpan.textContent = `${extrema.span.toFixed(2)} D`;
  ids.probeValue.textContent = `P(${probeDeg.toFixed(0)} deg) = ${probePower.toFixed(2)} D`;
  ids.plainSummary.textContent = `Power ranges from ${extrema.min.toFixed(2)} D to ${extrema.max.toFixed(2)} D (span ${extrema.span.toFixed(2)} D). Axis is ${axis.toFixed(0)} deg, reconstructed axis ${recon.axisDeg.toFixed(1)} deg.`;
}

function refresh(fromSlider = false, changed = "sph") {
  const sph = syncInputPair(ids.sphInput, ids.sphSlider, { min: -20, max: 20, defaultValue: 0, decimals: 2 }, fromSlider && changed === "sph");
  const cyl = syncInputPair(ids.cylInput, ids.cylSlider, { min: -20, max: 20, defaultValue: 0, decimals: 2 }, fromSlider && changed === "cyl");
  const axis = syncInputPair(ids.axisInput, ids.axisSlider, { min: 0, max: 179, defaultValue: 0, decimals: 0, wrap180: true }, fromSlider && changed === "axis");
  if (changed === "theta") {
    syncProbePair(fromSlider);
  }

  const coeffs = sphCylAxisToCoeffs(sph, cyl, axis);
  const recon = coeffsToSphCylAxis(coeffs.M, coeffs.a, coeffs.b);

  ids.coeffM.textContent = coeffs.M.toFixed(4);
  ids.coeffA.textContent = coeffs.a.toFixed(4);
  ids.coeffB.textContent = coeffs.b.toFixed(4);

  ids.reconSph.textContent = recon.sph.toFixed(2);
  ids.reconCyl.textContent = recon.cyl.toFixed(2);
  ids.reconAxis.textContent = recon.axisDeg.toFixed(2);
  ids.axisText.textContent = `Axis: ${normalizeAxis180(axis).toFixed(1)}°`;

  updateSummary(coeffs, recon, axis, state.probeDeg);
  drawPlot(ids.plotCanvas, coeffs.M, coeffs.a, coeffs.b, state.probeDeg);
  drawAxisIndicator(ids.axisCanvas, axis);
  drawEyeSimulation(ids.eyeCanvas, sph, cyl, axis);
}

function animateSweep() {
  if (!state.isAnimating) {
    return;
  }
  state.probeDeg = (state.probeDeg + 0.8) % 180.0;
  ids.thetaInput.value = state.probeDeg.toFixed(0);
  ids.thetaSlider.value = state.probeDeg.toFixed(0);
  refresh(false, "theta");
  state.animationFrame = window.requestAnimationFrame(animateSweep);
}

function toggleSweep() {
  state.isAnimating = !state.isAnimating;
  ids.playButton.textContent = state.isAnimating ? "Stop" : "Auto sweep";
  if (state.isAnimating) {
    animateSweep();
  } else if (state.animationFrame !== null) {
    window.cancelAnimationFrame(state.animationFrame);
    state.animationFrame = null;
  }
}

ids.sphInput.addEventListener("input", () => refresh(false, "sph"));
ids.sphSlider.addEventListener("input", () => refresh(true, "sph"));
ids.cylInput.addEventListener("input", () => refresh(false, "cyl"));
ids.cylSlider.addEventListener("input", () => refresh(true, "cyl"));
ids.axisInput.addEventListener("input", () => refresh(false, "axis"));
ids.axisSlider.addEventListener("input", () => refresh(true, "axis"));
ids.thetaInput.addEventListener("input", () => refresh(false, "theta"));
ids.thetaSlider.addEventListener("input", () => refresh(true, "theta"));
ids.playButton.addEventListener("click", toggleSweep);

ids.plotCanvas.addEventListener("mousemove", (event) => {
  const rect = ids.plotCanvas.getBoundingClientRect();
  const ratio = ids.plotCanvas.width / rect.width;
  const x = (event.clientX - rect.left) * ratio;
  const left = 48;
  const right = ids.plotCanvas.width - 20;
  const clamped = clamp(x, left, right);
  const theta = ((clamped - left) / (right - left)) * 180.0;
  state.probeDeg = normalizeAxis180(theta);
  ids.thetaInput.value = state.probeDeg.toFixed(0);
  ids.thetaSlider.value = state.probeDeg.toFixed(0);
  refresh(false, "theta");
});

refresh();

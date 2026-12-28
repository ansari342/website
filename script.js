const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.getElementById("year").textContent = new Date().getFullYear();

function setupHiDPI(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

/* ---------- 1. Hero harmonic wave ---------- */
const heroCanvas = document.getElementById("hero-wave");
const heroState = { ctx: null, w: 600, h: 80, mx: 0.5, tx: 0.5 };
heroCanvas.addEventListener("pointermove", (e) => {
  const r = heroCanvas.getBoundingClientRect();
  heroState.tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
});

function drawHeroWave(t) {
  const { ctx, w, h } = heroState;
  if (!ctx) return;
  heroState.mx += (heroState.tx - heroState.mx) * 0.05;
  ctx.clearRect(0, 0, w, h);

  const lines = 5;
  for (let l = 0; l < lines; l++) {
    ctx.beginPath();
    const phase = l * 0.48 + heroState.mx * 2.2;
    const amp = 10 + l * 2.5;
    for (let x = 0; x <= w; x += 4) {
      const nx = x / w;
      const env = Math.sin(nx * Math.PI);
      const y =
        h * 0.5 +
        Math.sin(nx * 6.5 + t * 0.75 + phase) * amp * env +
        Math.cos(nx * 13 - t * 0.45 + l) * (amp * 0.25) * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const alpha = l === 2 ? 0.28 : 0.09 + l * 0.025;
    ctx.strokeStyle =
      l === 2
        ? `rgba(165, 180, 252, ${alpha})`
        : `rgba(244, 244, 245, ${alpha})`;
    ctx.lineWidth = l === 2 ? 1.25 : 1;
    ctx.stroke();
  }
}

/* ---------- 2. Fermi N-body orbital & vector field ---------- */
const fermiCanvas = document.getElementById("fermi-diagram");
const fermiCountEl = document.getElementById("fermi-count");
const fermi = { ctx: null, w: 700, h: 290, bodies: [], drag: null, ripples: [] };

function seedFermi() {
  const { w, h } = fermi;
  fermi.bodies = [];
  const cx = w * 0.5;
  const cy = h * 0.5;
  const count = 16;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 42 + (i % 4) * 26 + Math.random() * 14;
    const speed = Math.sqrt(360 / dist) * (i % 2 === 0 ? 1 : 0.92);
    const dir = i % 3 === 0 ? -1 : 1;
    fermi.bodies.push({
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist * 0.72,
      vx: -Math.sin(angle) * speed * dir,
      vy: Math.cos(angle) * speed * 0.85 * dir,
      r: i < 3 ? 3.2 : 1.8 + Math.random() * 1.1,
      primary: i < 3,
      accent: i % 4 === 0,
      trail: [],
    });
  }
  fermiCountEl.textContent = `${fermi.bodies.length} bodies`;
}

document.getElementById("fermi-reset").addEventListener("click", seedFermi);

fermiCanvas.addEventListener("pointerdown", (e) => {
  const r = fermiCanvas.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  fermi.drag = { x0: x, y0: y, x1: x, y1: y };
});
window.addEventListener("pointermove", (e) => {
  if (!fermi.drag) return;
  const r = fermiCanvas.getBoundingClientRect();
  fermi.drag.x1 = e.clientX - r.left;
  fermi.drag.y1 = e.clientY - r.top;
});
window.addEventListener("pointerup", () => {
  if (!fermi.drag) return;
  const { x0, y0, x1, y1 } = fermi.drag;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const hasDrag = Math.hypot(dx, dy) > 8;
  const cx = fermi.w * 0.5;
  const cy = fermi.h * 0.5;
  const ang = Math.atan2(y0 - cy, x0 - cx);
  const vx = hasDrag ? dx * 0.045 : -Math.sin(ang) * 2.1;
  const vy = hasDrag ? dy * 0.045 : Math.cos(ang) * 2.1;
  if (fermi.bodies.length > 34) fermi.bodies.shift();
  fermi.bodies.push({
    x: x0,
    y: y0,
    vx,
    vy,
    r: 3,
    primary: true,
    accent: true,
    trail: [],
  });
  fermi.ripples.push({ x: x0, y: y0, r: 4, a: 0.8 });
  fermiCountEl.textContent = `${fermi.bodies.length} bodies`;
  fermi.drag = null;
});

function drawFermi(t) {
  const { ctx, w, h, bodies } = fermi;
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(255,255,255,0.032)";
  ctx.lineWidth = 1;
  for (let x = 36; x < w; x += 36) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 36; y < h; y += 36) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  const wells = [
    { x: w * 0.5 - 58, y: h * 0.5 + Math.sin(t * 0.5) * 6, m: 210 },
    { x: w * 0.5 + 58, y: h * 0.5 - Math.sin(t * 0.5) * 6, m: 210 },
  ];

  wells.forEach((well, idx) => {
    [24, 52, 86].forEach((rad, ri) => {
      ctx.save();
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle =
        idx === 0
          ? `rgba(165, 180, 252, ${0.14 - ri * 0.035})`
          : `rgba(244, 244, 245, ${0.11 - ri * 0.028})`;
      ctx.beginPath();
      ctx.arc(well.x, well.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    ctx.fillStyle = idx === 0 ? "rgba(165,180,252,0.85)" : "rgba(244,244,245,0.75)";
    ctx.beginPath();
    ctx.arc(well.x, well.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  bodies.forEach((b) => {
    if (!reduceMotion) {
      let ax = 0;
      let ay = 0;
      wells.forEach((well) => {
        const dx = well.x - b.x;
        const dy = well.y - b.y;
        const d2 = dx * dx + dy * dy + 420;
        const f = well.m / d2;
        const d = Math.sqrt(d2);
        ax += (dx / d) * f;
        ay += (dy / d) * f;
      });
      b.vx = (b.vx + ax) * 0.9992;
      b.vy = (b.vy + ay) * 0.9992;
      b.x += b.vx;
      b.y += b.vy;
      if (b.x < 14 || b.x > w - 14) { b.vx *= -0.75; b.x = Math.min(Math.max(b.x, 14), w - 14); }
      if (b.y < 14 || b.y > h - 14) { b.vy *= -0.75; b.y = Math.min(Math.max(b.y, 14), h - 14); }
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 26) b.trail.shift();
    }

    if (b.trail.length > 1) {
      for (let i = 1; i < b.trail.length; i++) {
        const k = i / b.trail.length;
        ctx.strokeStyle = b.accent
          ? `rgba(129, 140, 248, ${k * 0.5})`
          : `rgba(244, 244, 245, ${k * 0.28})`;
        ctx.lineWidth = b.primary ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(b.trail[i - 1].x, b.trail[i - 1].y);
        ctx.lineTo(b.trail[i].x, b.trail[i].y);
        ctx.stroke();
      }
    }

    if (b.primary) {
      ctx.strokeStyle = "rgba(165, 180, 252, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + b.vx * 11, b.y + b.vy * 11);
      ctx.stroke();
    }

    ctx.fillStyle = b.accent ? "#A5B4FC" : "#FAFAFA";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  });

  for (let i = fermi.ripples.length - 1; i >= 0; i--) {
    const rp = fermi.ripples[i];
    ctx.strokeStyle = `rgba(165,180,252,${rp.a})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
    rp.r += 2.2;
    rp.a *= 0.92;
    if (rp.a < 0.03) fermi.ripples.splice(i, 1);
  }

  if (fermi.drag) {
    const { x0, y0, x1, y1 } = fermi.drag;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "rgba(165, 180, 252, 0.9)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#A5B4FC";
    ctx.beginPath();
    ctx.arc(x0, y0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ---------- 3. Studio Three signal architecture ---------- */
const studioCanvas = document.getElementById("studio-diagram");
const studio = { ctx: null, w: 700, h: 250, hoverIdx: -1, nodes: [] };

studioCanvas.addEventListener("pointermove", (e) => {
  const r = studioCanvas.getBoundingClientRect();
  const mx = e.clientX - r.left;
  const my = e.clientY - r.top;
  let hit = -1;
  studio.nodes.forEach((n, idx) => {
    if (mx >= n.x - n.w / 2 && mx <= n.x + n.w / 2 && my >= n.y - n.h / 2 && my <= n.y + n.h / 2) {
      hit = idx;
    }
  });
  studio.hoverIdx = hit;
  studioCanvas.style.cursor = hit >= 0 ? "pointer" : "default";
});
studioCanvas.addEventListener("pointerleave", () => { studio.hoverIdx = -1; });

function bezierPoint(p0, p1, p2, p3, u) {
  const m = 1 - u;
  return {
    x: m * m * m * p0.x + 3 * m * m * u * p1.x + 3 * m * u * u * p2.x + u * u * u * p3.x,
    y: m * m * m * p0.y + 3 * m * m * u * p1.y + 3 * m * u * u * p2.y + u * u * u * p3.y,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStudio(t) {
  const { ctx, w, h } = studio;
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);

  const compact = w < 440;
  const leftX = w * (compact ? 0.18 : 0.17);
  const midX = w * 0.5;
  const rightX = w * (compact ? 0.82 : 0.83);
  const boxW = compact ? 78 : 114;
  const boxH = 38;
  const midW = compact ? 92 : 126;
  const midH = 54;

  const inputs = [
    { x: leftX, y: h * 0.28, w: boxW, h: boxH, label: "Host 01", freq: 2.3 },
    { x: leftX, y: h * 0.54, w: boxW, h: boxH, label: "Host 02", freq: 3.1 },
    { x: leftX, y: h * 0.80, w: boxW, h: boxH, label: "Host 03", freq: 1.8 },
  ];
  const core = { x: midX, y: h * 0.54, w: midW, h: midH, label: "Sync Engine" };
  const outputs = [
    { x: rightX, y: h * 0.37, w: boxW, h: boxH, label: "Local WAV" },
    { x: rightX, y: h * 0.71, w: boxW, h: boxH, label: "Live Stage" },
  ];
  studio.nodes = [...inputs, core, ...outputs];

  inputs.forEach((inp, i) => {
    const p0 = { x: inp.x + inp.w / 2, y: inp.y };
    const p3 = { x: core.x - core.w / 2, y: core.y + (i - 1) * 10 };
    const dx = (p3.x - p0.x) * 0.52;
    const p1 = { x: p0.x + dx, y: p0.y };
    const p2 = { x: p3.x - dx, y: p3.y };
    const lit = studio.hoverIdx === -1 || studio.hoverIdx === i || studio.hoverIdx === 3;
    ctx.strokeStyle = lit ? "rgba(244,244,245,0.22)" : "rgba(255,255,255,0.05)";
    ctx.lineWidth = lit && studio.hoverIdx === i ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.stroke();

    if (!reduceMotion) {
      for (let p = 0; p < 2; p++) {
        const u = (t * 0.36 + i * 0.27 + p * 0.5) % 1;
        const pt = bezierPoint(p0, p1, p2, p3, u);
        ctx.fillStyle = lit ? "rgba(165,180,252,0.95)" : "rgba(165,180,252,0.18)";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, lit ? 2.4 : 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  outputs.forEach((out, j) => {
    const p0 = { x: core.x + core.w / 2, y: core.y + (j === 0 ? -8 : 8) };
    const p3 = { x: out.x - out.w / 2, y: out.y };
    const dx = (p3.x - p0.x) * 0.52;
    const p1 = { x: p0.x + dx, y: p0.y };
    const p2 = { x: p3.x - dx, y: p3.y };
    const lit = studio.hoverIdx === -1 || studio.hoverIdx <= 3 || studio.hoverIdx === 4 + j;
    ctx.strokeStyle = lit ? "rgba(52,211,153,0.28)" : "rgba(255,255,255,0.05)";
    ctx.lineWidth = lit && studio.hoverIdx === 4 + j ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.stroke();

    if (!reduceMotion) {
      const u = (t * 0.42 + j * 0.45) % 1;
      const pt = bezierPoint(p0, p1, p2, p3, u);
      ctx.fillStyle = lit ? "rgba(52,211,153,0.95)" : "rgba(52,211,153,0.18)";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, lit ? 2.4 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  inputs.forEach((inp, i) => {
    const active = studio.hoverIdx === i;
    roundRect(ctx, inp.x - inp.w / 2, inp.y - inp.h / 2, inp.w, inp.h, 8);
    ctx.fillStyle = active ? "#18181D" : "#121216";
    ctx.fill();
    ctx.strokeStyle = active ? "rgba(165,180,252,0.65)" : "rgba(255,255,255,0.1)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#E4E4E7";
    ctx.font = '500 12px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = compact ? "center" : "left";
    ctx.textBaseline = "middle";
    ctx.fillText(inp.label, compact ? inp.x : inp.x - inp.w / 2 + 12, inp.y);

    if (!compact) {
      ctx.beginPath();
      const wx0 = inp.x + 14;
      const ww = 32;
      for (let x = 0; x <= ww; x += 2) {
        const nx = x / ww;
        const env = Math.sin(nx * Math.PI);
        const wy = inp.y + Math.sin(nx * 10 + t * inp.freq * 2.2 + i) * 6.5 * env;
        if (x === 0) ctx.moveTo(wx0 + x, wy);
        else ctx.lineTo(wx0 + x, wy);
      }
      ctx.strokeStyle = active ? "#A5B4FC" : "rgba(165,180,252,0.55)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
  });

  const coreActive = studio.hoverIdx === 3;
  roundRect(ctx, core.x - core.w / 2, core.y - core.h / 2, core.w, core.h, 10);
  ctx.fillStyle = coreActive ? "#1A1A22" : "#14141A";
  ctx.fill();
  ctx.strokeStyle = coreActive ? "rgba(165,180,252,0.8)" : "rgba(165,180,252,0.32)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#FAFAFA";
  ctx.font = '500 12px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(core.label, core.x, core.y - 6);
  ctx.fillStyle = "#71717A";
  ctx.font = '400 11px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("48 kHz", core.x, core.y + 11);

  outputs.forEach((out, j) => {
    const active = studio.hoverIdx === 4 + j;
    roundRect(ctx, out.x - out.w / 2, out.y - out.h / 2, out.w, out.h, 8);
    ctx.fillStyle = active ? "#151B19" : "#121216";
    ctx.fill();
    ctx.strokeStyle = active ? "rgba(52,211,153,0.7)" : "rgba(255,255,255,0.1)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#E4E4E7";
    ctx.font = '500 12px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(out.label, out.x, out.y);
  });
}

/* ---------- 4. Strategy Lab scrubbable curve ---------- */
const quantCanvas = document.getElementById("quant-diagram");
const quantReadout = document.getElementById("quant-readout");
const quantBench = document.getElementById("quant-bench");
const N = 96;
const stratPts = [];
const benchPts = [];
let sVal = 0;
let bVal = 0;
for (let i = 0; i < N; i++) {
  sVal += 0.52 + Math.sin(i * 0.24) * 1.15 + Math.cos(i * 0.61) * 0.55;
  bVal += 0.23 + Math.sin(i * 0.19 + 0.7) * 0.85;
  stratPts.push(sVal);
  benchPts.push(bVal);
}

const quant = { ctx: null, w: 700, h: 230, hoverU: 0.78, targetU: 0.78, hovering: false };
quantCanvas.addEventListener("pointermove", (e) => {
  const r = quantCanvas.getBoundingClientRect();
  quant.targetU = Math.min(1, Math.max(0, (e.clientX - r.left - 24) / Math.max(1, r.width - 48)));
  quant.hovering = true;
});
quantCanvas.addEventListener("pointerleave", () => {
  quant.hovering = false;
  quant.targetU = 0.78;
});

function drawQuant(t) {
  const { ctx, w, h } = quant;
  if (!ctx) return;
  if (!quant.hovering && !reduceMotion) quant.targetU = 0.58 + Math.sin(t * 0.35) * 0.28;
  quant.hoverU += (quant.targetU - quant.hoverU) * 0.12;
  ctx.clearRect(0, 0, w, h);

  const padL = 24;
  const padR = 24;
  const padT = 50;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxV = Math.max(...stratPts) + 6;
  const minV = Math.min(...benchPts, 0) - 4;
  const mapX = (i) => padL + (i / (N - 1)) * plotW;
  const mapY = (v) => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;

  ctx.strokeStyle = "rgba(255,255,255,0.045)";
  ctx.lineWidth = 1;
  for (let g = 0; g < 4; g++) {
    const gy = padT + (g / 3) * plotH;
    ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(w - padR, gy); ctx.stroke();
  }

  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = "rgba(113,113,122,0.55)";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  benchPts.forEach((v, i) => {
    const x = mapX(i);
    const y = mapY(v);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.restore();

  const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
  grad.addColorStop(0, "rgba(52, 211, 153, 0.20)");
  grad.addColorStop(1, "rgba(52, 211, 153, 0.00)");
  ctx.beginPath();
  stratPts.forEach((v, i) => {
    const x = mapX(i);
    const y = mapY(v);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.lineTo(mapX(N - 1), h - padB);
  ctx.lineTo(mapX(0), h - padB);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  stratPts.forEach((v, i) => {
    const x = mapX(i);
    const y = mapY(v);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = "#34D399";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const idx = Math.round(quant.hoverU * (N - 1));
  const sx = mapX(idx);
  const sy = mapY(stratPts[idx]);
  const by = mapY(benchPts[idx]);
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, padT - 6);
  ctx.lineTo(sx, h - padB);
  ctx.stroke();

  ctx.fillStyle = "#71717A";
  ctx.beginPath(); ctx.arc(sx, by, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(52,211,153,0.22)";
  ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#34D399";
  ctx.beginPath(); ctx.arc(sx, sy, 3.4, 0, Math.PI * 2); ctx.fill();

  const years = ["2022", "2023", "2024", "2025", "2026"];
  ctx.fillStyle = "#52525B";
  ctx.font = '400 11px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  years.forEach((yr, yi) => ctx.fillText(yr, padL + (yi / (years.length - 1)) * plotW, h - 12));

  const sv = stratPts[idx].toFixed(1);
  const bv = benchPts[idx].toFixed(1);
  quantReadout.textContent = `Strategy ${sv >= 0 ? "+" : ""}${sv}%`;
  quantBench.textContent = `Baseline ${bv >= 0 ? "+" : ""}${bv}%`;
}

/* ---------- 5. Photography carousel + lightbox ---------- */
const cTrack = document.getElementById("carousel-track");
const cSlides = Array.from(cTrack.querySelectorAll(".carousel-slide"));
const cSegs = Array.from(document.querySelectorAll(".carousel-seg"));
const cCount = document.getElementById("carousel-count");
const cLabel = document.getElementById("carousel-label");
let cIdx = 0;

function goSlide(next) {
  cIdx = (next + cSlides.length) % cSlides.length;
  cTrack.style.transform = `translate3d(-${cIdx * 100}%, 0, 0)`;
  cSegs.forEach((seg, i) => seg.setAttribute("aria-current", i === cIdx ? "true" : "false"));
  cCount.textContent = `${String(cIdx + 1).padStart(2, "0")} / ${String(cSlides.length).padStart(2, "0")}`;
  cLabel.textContent = cSlides[cIdx].dataset.caption || "";
}

document.getElementById("carousel-prev").addEventListener("click", () => goSlide(cIdx - 1));
document.getElementById("carousel-next").addEventListener("click", () => goSlide(cIdx + 1));
cSegs.forEach((seg, i) => seg.addEventListener("click", () => goSlide(i)));

const cViewport = document.getElementById("carousel-viewport");
let swipeX0 = null;
cViewport.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button.carousel-btn")) return;
  swipeX0 = e.clientX;
});
cViewport.addEventListener("pointerup", (e) => {
  if (swipeX0 === null) return;
  const dx = e.clientX - swipeX0;
  swipeX0 = null;
  if (Math.abs(dx) > 40) goSlide(cIdx + (dx < 0 ? 1 : -1));
});
cViewport.addEventListener("pointercancel", () => { swipeX0 = null; });

const lb = document.getElementById("lightbox");
const lbImg = document.getElementById("lightbox-img");
const lbCap = document.getElementById("lightbox-cap");
function openLightboxAt(idx) {
  const slide = cSlides[idx];
  if (!slide) return;
  lbImg.src = slide.querySelector("img").src;
  lbImg.alt = slide.querySelector("img").alt;
  lbCap.textContent = slide.dataset.caption || "";
  lb.hidden = false;
}
function closeLightbox() { lb.hidden = true; }

cSlides.forEach((slide, i) => {
  slide.querySelector("[data-expand]").addEventListener("click", () => openLightboxAt(i));
});
document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeLightbox(); return; }
  if (e.key === "ArrowRight") {
    goSlide(cIdx + 1);
    if (!lb.hidden) openLightboxAt(cIdx);
  } else if (e.key === "ArrowLeft") {
    goSlide(cIdx - 1);
    if (!lb.hidden) openLightboxAt(cIdx);
  }
});

/* ---------- Resize & loop ---------- */
function resizeAll() {
  const h = setupHiDPI(heroCanvas);
  heroState.ctx = h.ctx; heroState.w = h.w; heroState.h = h.h;

  const f = setupHiDPI(fermiCanvas);
  const needsSeed = fermi.bodies.length === 0;
  fermi.ctx = f.ctx; fermi.w = f.w; fermi.h = f.h;
  if (needsSeed) seedFermi();

  const s = setupHiDPI(studioCanvas);
  studio.ctx = s.ctx; studio.w = s.w; studio.h = s.h;

  const q = setupHiDPI(quantCanvas);
  quant.ctx = q.ctx; quant.w = q.w; quant.h = q.h;
}

const startTime = performance.now();
function tick(now) {
  const t = (now - startTime) / 1000;
  drawHeroWave(t);
  drawFermi(t);
  drawStudio(t);
  drawQuant(t);
  if (!reduceMotion) requestAnimationFrame(tick);
}

resizeAll();
window.addEventListener("resize", resizeAll);
if (reduceMotion) {
  drawHeroWave(1);
  drawFermi(1);
  drawStudio(1);
  drawQuant(1);
} else {
  requestAnimationFrame(tick);
}

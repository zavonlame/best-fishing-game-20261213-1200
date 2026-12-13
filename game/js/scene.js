// All drawing for Lantern Tide: dawn-to-dusk harbour, cutaway water,
// the fisher on the dock, and the harbour ledger panel on the right.
import { SPECIES, SHOP, RARITY_COLOR, formatKg } from "./fish.js";

export const W = 1280, H = 720;
export const SCENE_W = 980;          // harbour scene; ledger panel takes the rest
export const WATER_Y = 336;          // surface line
export const ROD_PIVOT = { x: 196, y: 372 };
export const SHOP_RECTS = SHOP.map((_, i) => ({ x: 996, y: 512 + i * 52, w: 268, h: 44 }));
export const SELL_RECT = { x: 996, y: 462, w: 268, h: 40 };

const lerp = (a, b, t) => a + (b - a) * t;
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",")})`;
}
// Sky keyframes across the day: dawn, morning, afternoon, dusk.
const SKY = [
  { at: 0.0, top: "#2e4a6b", mid: "#e88a5a", low: "#f7c873", sun: "#ffd98a" },
  { at: 0.3, top: "#3d7ca8", mid: "#8fc3dd", low: "#dcefc9", sun: "#fff3b0" },
  { at: 0.7, top: "#35709e", mid: "#7fb6cf", low: "#f2ddae", sun: "#ffe9a3" },
  { at: 1.0, top: "#2b3358", mid: "#b85c6e", low: "#f29a5c", sun: "#ff9e5e" },
];
function skyAt(day) {
  for (let i = 1; i < SKY.length; i++) {
    if (day <= SKY[i].at) {
      const a = SKY[i - 1], b = SKY[i], t = (day - a.at) / (b.at - a.at);
      return { top: mix(a.top, b.top, t), mid: mix(a.mid, b.mid, t), low: mix(a.low, b.low, t), sun: mix(a.sun, b.sun, t) };
    }
  }
  return SKY[SKY.length - 1];
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, { size = 16, color = "#fff", align = "left", weight = "bold", font = "Georgia, serif" } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// One fish, drawn nose toward +x when dir=1. `len` is nose-to-tail pixels.
export function drawFish(ctx, x, y, len, dir, sp, { wiggle = 0, shadow = false, alpha = 1, tilt = 0 } = {}) {
  const hgt = len * 0.36;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(tilt + Math.sin(wiggle) * 0.07);
  ctx.globalAlpha = alpha;
  const body = shadow ? "rgba(16,44,58,0.55)" : sp.body;
  const belly = shadow ? "rgba(16,44,58,0.4)" : sp.belly;
  const fin = shadow ? "rgba(16,44,58,0.5)" : sp.fin;
  // Tail, sweeping with the wiggle.
  const sweep = Math.sin(wiggle * 6) * len * 0.06;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.36, 0);
  ctx.quadraticCurveTo(-len * 0.58, -hgt * 0.85 + sweep, -len * 0.62, -hgt * 0.95 + sweep);
  ctx.quadraticCurveTo(-len * 0.5, 0, -len * 0.62, hgt * 0.95 + sweep);
  ctx.quadraticCurveTo(-len * 0.58, hgt * 0.85 + sweep, -len * 0.36, 0);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.62, -len * 0.05, -hgt * 0.52);
  ctx.quadraticCurveTo(-len * 0.34, -hgt * 0.4, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.34, hgt * 0.4, -len * 0.05, hgt * 0.52);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.62, len * 0.5, 0);
  ctx.fill();
  if (!shadow) {
    // Stripes clipped to the body.
    ctx.save();
    ctx.clip();
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 3; i++) {
      const sx = len * (0.18 - i * 0.2);
      ctx.beginPath();
      ctx.ellipse(sx, 0, len * 0.045, hgt * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = alpha;
    // Dorsal + pectoral fins.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.05, -hgt * 0.5);
    ctx.quadraticCurveTo(-len * 0.12, -hgt * 0.95, -len * 0.3, -hgt * 0.42);
    ctx.quadraticCurveTo(-len * 0.12, -hgt * 0.34, len * 0.05, -hgt * 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(len * 0.16, hgt * 0.18);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.62, -len * 0.1, hgt * 0.66);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.3, len * 0.16, hgt * 0.18);
    ctx.fill();
    // Gill curve, eye, mouth.
    ctx.strokeStyle = sp.stripe;
    ctx.lineWidth = Math.max(1.5, len * 0.016);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, hgt * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, len * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#14202a";
    ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.14, len * 0.024, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,32,42,0.7)";
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.47, hgt * 0.08, len * 0.035, 0.4, 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSky(ctx, G) {
  const sky = skyAt(G.day);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.62, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y);
  // Sun travelling its arc; low and warm at both ends of the day.
  const sunX = lerp(150, 840, G.day);
  const sunY = WATER_Y - 40 - Math.sin(G.day * Math.PI) * 190;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, sky.sun);
  glow.addColorStop(0.25, "rgba(255,214,140,0.55)");
  glow.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  // Clouds drifting slowly.
  ctx.fillStyle = "rgba(255,250,240,0.75)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + G.t * (4 + i)) % (SCENE_W + 240)) - 120;
    const cy = 52 + i * 34;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-36, 8, 20], [8, -12, 20]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Gulls.
  ctx.strokeStyle = "rgba(30,48,64,0.75)";
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const gx = 300 + i * 150 + Math.sin(G.t * 0.4 + i * 2) * 26;
    const gy = 84 + i * 22 + Math.cos(G.t * 0.7 + i) * 8;
    const flap = Math.sin(G.t * 6 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
  // Headlands + lighthouse on the far point.
  ctx.fillStyle = mix("#33566b", "#232c4a", G.day);
  ctx.beginPath();
  ctx.moveTo(560, WATER_Y);
  ctx.quadraticCurveTo(700, 238, 820, 268);
  ctx.quadraticCurveTo(920, 292, SCENE_W, 306);
  ctx.lineTo(SCENE_W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix("#27465c", "#1a2340", G.day);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(90, 262, 210, 292);
  ctx.quadraticCurveTo(300, 314, 380, WATER_Y);
  ctx.closePath(); ctx.fill();
  const lx = 876, ly = 282;
  ctx.fillStyle = "#e8e2d4";
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly); ctx.lineTo(lx - 7, ly - 62); ctx.lineTo(lx + 7, ly - 62); ctx.lineTo(lx + 11, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c94f2e";
  ctx.fillRect(lx - 9.5, ly - 44, 19, 12);
  ctx.fillRect(lx - 8, ly - 62, 16, 8);
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath(); ctx.arc(lx, ly - 66, 5, 0, Math.PI * 2); ctx.fill();
  if (G.day < 0.18 || G.day > 0.8) {
    const beam = ctx.createLinearGradient(lx, ly - 66, lx - 240, ly - 30);
    beam.addColorStop(0, "rgba(255,211,77,0.4)");
    beam.addColorStop(1, "rgba(255,211,77,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 66); ctx.lineTo(lx - 250, ly - 6); ctx.lineTo(lx - 250, ly - 58);
    ctx.closePath(); ctx.fill();
  }
  // Two moored boats bobbing.
  for (const [bx, scale, hull] of [[452, 1, "#8a4b26"], [700, 0.72, "#33566b"]]) {
    const by = WATER_Y - 4 + Math.sin(G.t * 1.4 + bx) * 2.5;
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(scale, scale);
    ctx.rotate(Math.sin(G.t * 1.1 + bx) * 0.02);
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(-46, 0); ctx.lineTo(46, 0); ctx.lineTo(32, 17); ctx.lineTo(-30, 17);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#4a3421"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -56); ctx.stroke();
    ctx.fillStyle = "rgba(248,242,226,0.92)";
    ctx.beginPath();
    ctx.moveTo(3, -54); ctx.lineTo(3, -8); ctx.lineTo(34, -8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawWater(ctx, G) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, mix("#2e7d9b", "#274a73", G.day));
  grad.addColorStop(0.45, mix("#1d5a78", "#1a3a5e", G.day));
  grad.addColorStop(1, mix("#123c55", "#0e2742", G.day));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, SCENE_W, H - WATER_Y);
  // Sun glitter path on the surface.
  const sunX = lerp(150, 840, G.day);
  ctx.fillStyle = "rgba(255,220,150,0.28)";
  for (let i = 0; i < 26; i++) {
    const gy = WATER_Y + 6 + i * 7;
    const spread = 26 + i * 5;
    const gx = sunX + Math.sin(G.t * 2 + i * 2.7) * spread * 0.5;
    ctx.fillRect(gx - spread / 2, gy, spread * (0.5 + (i % 3) * 0.22), 2.4);
  }
  // Light rays slanting into the cutaway.
  ctx.fillStyle = "rgba(190,230,240,0.07)";
  for (let i = 0; i < 5; i++) {
    const rx = 300 + i * 150 + Math.sin(G.t * 0.5 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y); ctx.lineTo(rx + 44, WATER_Y);
    ctx.lineTo(rx + 130, H); ctx.lineTo(rx + 40, H);
    ctx.closePath(); ctx.fill();
  }
  // Sandy floor, rocks, kelp, shells.
  ctx.fillStyle = mix("#c9b183", "#8a7a5c", G.day);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(260, 668, 520, 684);
  ctx.quadraticCurveTo(780, 700, SCENE_W, 676);
  ctx.lineTo(SCENE_W, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(90,104,112,0.9)";
  for (const [rx, ry, rw] of [[330, 682, 66], [620, 692, 88], [880, 684, 58], [120, 694, 74]]) {
    ctx.beginPath(); ctx.ellipse(rx, ry, rw / 2, rw / 5.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const kx = 300 + i * 78 + (i % 3) * 18;
    const sway = Math.sin(G.t * 1.3 + i * 1.9) * 10;
    ctx.strokeStyle = i % 2 ? "rgba(46,110,74,0.85)" : "rgba(64,138,88,0.85)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(kx, 692);
    ctx.quadraticCurveTo(kx + sway, 620, kx + sway * 1.7, 556 - (i % 3) * 26);
    ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(kx + 12, 694);
    ctx.quadraticCurveTo(kx + 12 - sway, 640, kx + 12 - sway * 1.5, 592 - (i % 2) * 30);
    ctx.stroke();
  }
  // Ambient fish cruising the cutaway (shadows first, then a few in colour).
  for (const f of G.ambient) {
    drawFish(ctx, f.x, f.y, f.len, f.dir, f.species,
      { wiggle: G.t * 2.2 + f.ph, shadow: !f.colour, alpha: f.colour ? 0.92 : 0.8 });
  }
  // Bubbles rising.
  ctx.strokeStyle = "rgba(220,242,248,0.55)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 18; i++) {
    const bx = 280 + ((i * 137) % 660);
    const by = H - 30 - ((G.t * (16 + (i % 5) * 5) + i * 61) % 300);
    ctx.beginPath(); ctx.arc(bx + Math.sin(G.t * 3 + i) * 4, by, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
  // Surface wave line.
  ctx.strokeStyle = "rgba(240,250,252,0.85)";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= SCENE_W; x += 14) {
    const y = WATER_Y + Math.sin(x * 0.045 + G.t * 2.6) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawDockAndFisher(ctx, G) {
  // Dock planks jutting from the left bank.
  ctx.fillStyle = "#6b4c2c";
  ctx.fillRect(0, 424, 268, 16);
  ctx.fillStyle = "#7d5a36";
  for (let x = 4; x < 262; x += 34) ctx.fillRect(x, 424, 30, 5);
  ctx.fillStyle = "#4a3421";
  for (const px of [36, 128, 238]) ctx.fillRect(px, 440, 14, 120);
  ctx.fillStyle = "rgba(20,40,52,0.35)";
  ctx.fillRect(0, 440, 268, 8);
  // Crates, bucket, coiled rope, lantern post with string lights.
  ctx.fillStyle = "#8a6238";
  ctx.fillRect(18, 388, 40, 36);
  ctx.strokeStyle = "#5e4023"; ctx.lineWidth = 3;
  ctx.strokeRect(18, 388, 40, 36);
  ctx.beginPath(); ctx.moveTo(18, 388); ctx.lineTo(58, 424); ctx.moveTo(58, 388); ctx.lineTo(18, 424); ctx.stroke();
  ctx.fillStyle = "#b8573a";
  ctx.beginPath();
  ctx.moveTo(226, 424); ctx.lineTo(232, 396); ctx.lineTo(256, 396); ctx.lineTo(262, 424);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7a3a24"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(244, 396, 13, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(96, 420 - i * 4, 22 - i * 4, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "#3a2a1c";
  ctx.fillRect(70, 268, 8, 158);
  ctx.fillRect(70, 268, 54, 7);
  const lampGlow = ctx.createRadialGradient(116, 292, 2, 116, 292, 54);
  lampGlow.addColorStop(0, "rgba(255,205,110,0.85)");
  lampGlow.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = lampGlow;
  ctx.fillRect(58, 234, 116, 116);
  ctx.fillStyle = "#2e2118";
  rr(ctx, 104, 278, 24, 30, 4); ctx.fill();
  ctx.fillStyle = "#ffd98a";
  rr(ctx, 108, 282, 16, 22, 3); ctx.fill();

  // The fisher: mustard oilskin, sou'wester hat, boots, seated stance.
  const fx = 178, fy = 424; // feet on the dock
  const lean = G.phase === "reeling" ? -0.1 - G.tension / 900 : G.charging ? -0.06 : 0.02;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(lean);
  ctx.fillStyle = "#2e3d4a"; // legs
  ctx.beginPath();
  ctx.moveTo(-12, -52); ctx.lineTo(4, -52); ctx.lineTo(10, -6); ctx.lineTo(24, -6); ctx.lineTo(24, 0); ctx.lineTo(-2, 0);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-24, -50); ctx.lineTo(-10, -50); ctx.lineTo(-14, -4); ctx.lineTo(0, -4); ctx.lineTo(0, 2); ctx.lineTo(-26, 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#d9a441"; // oilskin coat
  ctx.beginPath();
  ctx.moveTo(-20, -52);
  ctx.quadraticCurveTo(-26, -104, -12, -122);
  ctx.quadraticCurveTo(8, -132, 20, -118);
  ctx.quadraticCurveTo(26, -84, 16, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b9822e";
  ctx.fillRect(-19, -66, 38, 7);
  ctx.fillStyle = "#e8b08a"; // head
  ctx.beginPath(); ctx.arc(6, -136, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6b4c2c"; // beard
  ctx.beginPath(); ctx.arc(12, -128, 10, 0.2, 2.4); ctx.fill();
  ctx.fillStyle = "#c94f2e"; // sou'wester
  ctx.beginPath(); ctx.ellipse(4, -148, 26, 8, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -150, 15, Math.PI, 0); ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = "#c99334";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(10, -112); ctx.quadraticCurveTo(30, -96, 38, -72); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -104); ctx.quadraticCurveTo(20, -84, 26, -58); ctx.stroke();
  ctx.fillStyle = "#e8b08a";
  ctx.beginPath(); ctx.arc(38, -72, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(26, -58, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: from the hands, bending under load. Tip position drives the line.
  const grip = { x: fx + 34, y: fy - 66 };
  const bend = G.phase === "reeling" ? G.tension / 100 : G.charging ? G.power / 160 : 0.08;
  const rodLen = 252;
  const rodAngle = G.rodAngle;
  const tip = {
    x: grip.x + Math.cos(rodAngle) * rodLen,
    y: grip.y + Math.sin(rodAngle) * rodLen + bend * 46,
  };
  G.rodTip = tip;
  ctx.strokeStyle = "#4a3421";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 16);
  ctx.quadraticCurveTo(
    grip.x + Math.cos(rodAngle) * rodLen * 0.55,
    grip.y + Math.sin(rodAngle) * rodLen * 0.55 + bend * 14,
    tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(240,230,210,0.8)";
  ctx.lineWidth = 1.6;
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const gx = lerp(grip.x, tip.x, t), gy = lerp(grip.y, tip.y, t) + bend * 20 * t * t;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel drum.
  ctx.fillStyle = "#8a94a0";
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4c5866";
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 12, 4.5, 0, Math.PI * 2); ctx.fill();
  return tip;
}

function drawLineAndTackle(ctx, G, tip) {
  const target = G.fishOn
    ? { x: G.fishOn.x + G.fishOn.dir * G.fishOn.len * 0.48, y: G.fishOn.y + 6 }
    : G.bobber;
  if (!target) return;
  ctx.strokeStyle = G.phase === "reeling" && G.tension > 78
    ? "rgba(255,120,90,0.95)" : "rgba(250,248,238,0.9)";
  ctx.lineWidth = G.phase === "reeling" ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (G.phase === "reeling" || G.phase === "flying") {
    ctx.lineTo(target.x, target.y);
  } else {
    const sag = 26 + Math.max(0, target.x - tip.x) * 0.05;
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  }
  ctx.stroke();
  if (G.bobber && !G.fishOn) {
    const b = G.bobber;
    if (G.phase === "waiting" || G.phase === "bite") {
      // Ripples spreading from the bobber.
      for (let i = 0; i < 3; i++) {
        const r = 12 + ((G.t * 22 + i * 17) % 48);
        ctx.strokeStyle = `rgba(235,248,250,${0.5 - r / 130})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(b.x, WATER_Y + 3, r, r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.fillStyle = "#e8e2d4";
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c94f2e";
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#2e2118";
    ctx.fillRect(b.x - 1.4, b.y - 16, 2.8, 9);
    // Lure glinting below the surface on its short leader.
    if (G.phase === "waiting" || G.phase === "bite") {
      ctx.strokeStyle = "rgba(250,248,238,0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(b.x, b.y + 6); ctx.lineTo(b.x + 4, b.y + 44); ctx.stroke();
      ctx.fillStyle = G.shopLevels.lure > 0 ? "#aef2c0" : "#ffd34d";
      ctx.beginPath(); ctx.ellipse(b.x + 5, b.y + 50, 5, 9, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (G.phase === "bite") {
    const bx = G.bobber.x, by = WATER_Y - 64 + Math.sin(G.t * 14) * 4;
    ctx.fillStyle = "#c94f2e";
    ctx.beginPath(); ctx.arc(bx, by, 25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx, by, 25, 0, Math.PI * 2); ctx.stroke();
    text(ctx, "!", bx, by + 1, { size: 36, color: "#fff3d6", align: "center" });
    ctx.fillStyle = "rgba(16,34,46,0.78)";
    rr(ctx, bx - 104, by - 62, 208, 36, 10); ctx.fill();
    text(ctx, "BITE!  PRESS!", bx, by - 43, { size: 24, color: "#fff3d6", align: "center" });
  }
}

function drawParticles(ctx, G) {
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSceneHud(ctx, G) {
  // Title ribbon, top-left.
  ctx.fillStyle = "rgba(16,34,46,0.72)";
  rr(ctx, 18, 16, 392, 64, 10); ctx.fill();
  ctx.strokeStyle = "rgba(244,201,93,0.7)"; ctx.lineWidth = 2;
  rr(ctx, 18, 16, 392, 64, 10); ctx.stroke();
  text(ctx, "LANTERN TIDE", 36, 40, { size: 30, color: "#ffd98a" });
  text(ctx, "one dawn · twelve casts · fill the ledger", 36, 66, { size: 15, color: "#d8e6ee", weight: "normal", font: "italic Georgia, serif" });
  // Clock + casts, top-right of the scene.
  ctx.fillStyle = "rgba(16,34,46,0.72)";
  rr(ctx, 742, 16, 220, 64, 10); ctx.fill();
  ctx.strokeStyle = "rgba(244,201,93,0.7)";
  rr(ctx, 742, 16, 220, 64, 10); ctx.stroke();
  text(ctx, G.clockLabel, 852, 40, { size: 28, color: "#fff3d6", align: "center" });
  text(ctx, `casts left  ${G.castsLeft} / ${G.castsTotal}`, 852, 66, { size: 16, color: "#d8e6ee", align: "center" });
  // Prompt banner along the bottom of the scene.
  if (G.message) {
    ctx.fillStyle = "rgba(16,34,46,0.78)";
    rr(ctx, 238, 648, 504, 54, 12); ctx.fill();
    ctx.strokeStyle = "rgba(244,201,93,0.55)"; ctx.lineWidth = 1.6;
    rr(ctx, 238, 648, 504, 54, 12); ctx.stroke();
    text(ctx, G.message, 490, G.subMessage ? 666 : 675, { size: 21, color: "#fff3d6", align: "center" });
    if (G.subMessage) text(ctx, G.subMessage, 490, 690, { size: 14.5, color: "#bcd2de", align: "center", weight: "normal" });
  }
  // Cast power meter while charging.
  if (G.charging || G.phase === "aim") {
    const mx = 292, my = 596, mw = 396;
    text(ctx, "CAST POWER", mx, my - 16, { size: 14, color: "#fff3d6" });
    ctx.fillStyle = "rgba(16,34,46,0.75)";
    rr(ctx, mx, my, mw, 20, 9); ctx.fill();
    const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
    grad.addColorStop(0, "#7fd08c"); grad.addColorStop(0.65, "#ffd34d"); grad.addColorStop(1, "#e86a4a");
    ctx.fillStyle = grad;
    if (G.power > 0.01) { rr(ctx, mx + 3, my + 3, (mw - 6) * G.power, 14, 7); ctx.fill(); }
    ctx.strokeStyle = "rgba(255,243,214,0.8)"; ctx.lineWidth = 1.6;
    rr(ctx, mx, my, mw, 20, 9); ctx.stroke();
    // Dotted flight path preview.
    if (G.preview) {
      ctx.fillStyle = "rgba(255,243,214,0.9)";
      for (const p of G.preview) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Reeling gauges: tension (danger) + fish distance (progress).
  if (G.phase === "reeling" && G.fishOn) {
    const mx = 262, mw = 456;
    ctx.fillStyle = "rgba(10,28,40,0.66)";
    rr(ctx, mx - 14, 540, mw + 28, 112, 12); ctx.fill();
    text(ctx, "LINE TENSION", mx, 556, { size: 15, color: "#fff3d6" });
    text(ctx, G.surge ? "IT SURGES — EASE OFF!" : "hold to reel · release to ease", mx + mw, 556,
      { size: 15, color: G.surge ? "#ff9e7a" : "#d8e6ee", align: "right" });
    ctx.fillStyle = "rgba(16,34,46,0.8)";
    rr(ctx, mx, 568, mw, 22, 10); ctx.fill();
    const tGrad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
    tGrad.addColorStop(0, "#7fd08c"); tGrad.addColorStop(0.62, "#ffd34d"); tGrad.addColorStop(0.85, "#e86a4a"); tGrad.addColorStop(1, "#c92e2e");
    ctx.fillStyle = tGrad;
    rr(ctx, mx + 3, 571, (mw - 6) * Math.min(1, G.tension / 100), 16, 8); ctx.fill();
    ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 2;
    rr(ctx, mx, 568, mw, 22, 10); ctx.stroke();
    text(ctx, "FISH TO THE DOCK", mx, 612, { size: 15, color: "#fff3d6" });
    ctx.fillStyle = "rgba(16,34,46,0.8)";
    rr(ctx, mx, 624, mw, 16, 8); ctx.fill();
    ctx.fillStyle = "#6fc3e7";
    rr(ctx, mx + 3, 627, (mw - 6) * (1 - Math.min(1, G.fishDist)), 10, 5); ctx.fill();
    ctx.strokeStyle = "rgba(255,243,214,0.8)"; ctx.lineWidth = 1.6;
    rr(ctx, mx, 624, mw, 16, 8); ctx.stroke();
  }
}

function drawLedger(ctx, G) {
  const x = SCENE_W;
  const grad = ctx.createLinearGradient(x, 0, W, 0);
  grad.addColorStop(0, "#f3e5c3");
  grad.addColorStop(1, "#e6d2a4");
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, W - x, H);
  ctx.fillStyle = "#6b4c2c";
  ctx.fillRect(x, 0, 5, H);
  // Ruled paper lines.
  ctx.strokeStyle = "rgba(150,120,80,0.28)";
  ctx.lineWidth = 1;
  for (let y = 118; y < H - 8; y += 26) {
    ctx.beginPath(); ctx.moveTo(x + 14, y); ctx.lineTo(W - 14, y); ctx.stroke();
  }
  text(ctx, "HARBOUR LEDGER", x + 150, 34, { size: 24, color: "#4a3421", align: "center" });
  text(ctx, "what the day was worth", x + 150, 60, { size: 15, color: "#7a5c38", align: "center", weight: "normal", font: "italic Georgia, serif" });
  // Caught count, big and counted.
  ctx.fillStyle = "#fff8e6";
  rr(ctx, x + 16, 76, 128, 74, 10); ctx.fill();
  ctx.strokeStyle = "#b98d4f"; ctx.lineWidth = 2;
  rr(ctx, x + 16, 76, 128, 74, 10); ctx.stroke();
  text(ctx, "CAUGHT", x + 80, 94, { size: 14, color: "#7a5c38", align: "center" });
  text(ctx, String(G.caught), x + 80, 126, { size: 40, color: "#274a73", align: "center" });
  // Coins in pocket.
  ctx.fillStyle = "#fff8e6";
  rr(ctx, x + 156, 76, 128, 74, 10); ctx.fill();
  ctx.strokeStyle = "#b98d4f";
  rr(ctx, x + 156, 76, 128, 74, 10); ctx.stroke();
  text(ctx, "COINS", x + 220, 94, { size: 14, color: "#7a5c38", align: "center" });
  ctx.fillStyle = "#f0b93c";
  ctx.beginPath(); ctx.arc(x + 182, 126, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b96f10"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 182, 126, 13, 0, Math.PI * 2); ctx.stroke();
  text(ctx, "c", x + 182, 127, { size: 16, color: "#8a5c14", align: "center" });
  text(ctx, String(G.coins), x + 238, 126, { size: 34, color: "#8a5c14", align: "center" });
  // Day worth vs target.
  text(ctx, `DAY'S WORTH  ${G.dayWorth}c`, x + 16, 172, { size: 19, color: "#4a3421" });
  text(ctx, `goal ${G.target}c`, W - 16, 172, { size: 15, color: "#7a5c38", align: "right", weight: "normal" });
  ctx.fillStyle = "rgba(122,92,56,0.3)";
  rr(ctx, x + 16, 186, 268, 15, 7); ctx.fill();
  ctx.fillStyle = G.dayWorth >= G.target ? "#4e9e57" : "#d98a1f";
  const frac = Math.min(1, G.dayWorth / G.target);
  if (frac > 0.02) { rr(ctx, x + 18, 188, 264 * frac, 11, 5); ctx.fill(); }
  text(ctx, `in the bucket: ${G.heldValue}c of fish`, x + 16, 218, { size: 14.5, color: "#7a5c38", weight: "normal", font: "italic Georgia, serif" });
  // Catch log, newest first.
  text(ctx, "CATCH LOG", x + 16, 244, { size: 16, color: "#4a3421" });
  if (G.log.length === 0) {
    text(ctx, "nothing yet — cast out!", x + 16, 272, { size: 15, color: "#97805e", weight: "normal", font: "italic Georgia, serif" });
  }
  G.log.slice(0, 5).forEach((entry, i) => {
    const y = 270 + i * 27;
    ctx.fillStyle = RARITY_COLOR[entry.rarity] || "#9fb6c4";
    ctx.beginPath(); ctx.arc(x + 24, y, 5.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, entry.name, x + 38, y, { size: 15.5, color: "#3a2a1c" });
    text(ctx, `${formatKg(entry.kg)} · ${entry.coins}c`, W - 16, y, { size: 15, color: "#7a5c38", align: "right" });
  });
  // Species collection dots.
  const colY = 418;
  text(ctx, `SPECIES  ${G.collection.size} / ${SPECIES.length}`, x + 16, colY, { size: 15, color: "#4a3421" });
  SPECIES.forEach((sp, i) => {
    const cx = x + 30 + i * 33;
    const got = G.collection.has(sp.id);
    ctx.fillStyle = got ? sp.body : "rgba(122,92,56,0.22)";
    ctx.beginPath(); ctx.arc(cx, colY + 24, 12, 0, Math.PI * 2); ctx.fill();
    if (got) drawFish(ctx, cx, colY + 24, 21, 1, sp, {});
    else text(ctx, "?", cx, colY + 25, { size: 14, color: "#97805e", align: "center" });
  });
  // Sell button.
  const canSell = G.heldValue > 0 && !G.dayOver;
  ctx.fillStyle = canSell ? "#4e9e57" : "rgba(122,92,56,0.35)";
  rr(ctx, SELL_RECT.x, SELL_RECT.y, SELL_RECT.w, SELL_RECT.h, 9); ctx.fill();
  text(ctx, canSell ? `SELL THE BUCKET  +${G.heldValue}c   [S]` : "SELL THE BUCKET  [S]",
    x + 150, SELL_RECT.y + 21, { size: 17, color: "#fff8e6", align: "center" });
  // Shop rows.
  SHOP.forEach((item, i) => {
    const r = SHOP_RECTS[i];
    const level = G.shopLevels[item.id];
    const price = level < 3 ? item.prices[level] : null;
    const afford = price !== null && G.coins >= price && !G.dayOver;
    ctx.fillStyle = afford ? "#fff8e6" : "rgba(255,248,230,0.55)";
    rr(ctx, r.x, r.y, r.w, r.h, 9); ctx.fill();
    ctx.strokeStyle = afford ? "#b98d4f" : "rgba(150,120,80,0.5)";
    ctx.lineWidth = 1.8;
    rr(ctx, r.x, r.y, r.w, r.h, 9); ctx.stroke();
    text(ctx, `${item.name}`, r.x + 12, r.y + 15, { size: 16.5, color: "#3a2a1c" });
    text(ctx, item.blurb, r.x + 12, r.y + 33, { size: 12.5, color: "#97805e", weight: "normal", font: "italic Georgia, serif" });
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? "#d98a1f" : "rgba(122,92,56,0.25)";
      ctx.beginPath(); ctx.arc(r.x + 178 + p * 17, r.y + 15, 6, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, price === null ? "MAX" : `${price}c  [${i + 1}]`, r.x + r.w - 12, r.y + 33,
      { size: 15, color: afford ? "#8a5c14" : "#97805e", align: "right" });
  });
  text(ctx, "H help · M sound · R new day", x + 150, 692, { size: 13.5, color: "#97805e", align: "center", weight: "normal" });
}

function drawCaughtCard(ctx, G) {
  const c = G.caughtCard;
  if (!c) return;
  const w = 470, h = 252, x = (SCENE_W - w) / 2, y = 150;
  ctx.fillStyle = "rgba(12,26,36,0.45)";
  ctx.fillRect(0, 0, SCENE_W, H);
  ctx.fillStyle = "#fff8e6";
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = RARITY_COLOR[c.species.rarity];
  ctx.lineWidth = 5;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, c.trophy ? "TROPHY CATCH!" : "CAUGHT!", x + w / 2, y + 36,
    { size: 30, color: "#c94f2e", align: "center" });
  drawFish(ctx, x + w / 2, y + 108, 230, 1, c.species, { wiggle: G.t * 2.4 });
  text(ctx, c.species.name, x + w / 2, y + 168, { size: 28, color: "#274a73", align: "center" });
  text(ctx, `${formatKg(c.kg)}  ·  worth ${c.coins}c  ·  ${c.species.latin}`,
    x + w / 2, y + 200, { size: 16.5, color: "#7a5c38", align: "center", weight: "normal", font: "italic Georgia, serif" });
  text(ctx, `catch No. ${G.caught} in the ledger — press SPACE to cast again`,
    x + w / 2, y + 230, { size: 15, color: "#4a3421", align: "center" });
}

function drawDayEnd(ctx, G) {
  if (!G.dayOver) return;
  ctx.fillStyle = "rgba(12,22,38,0.55)";
  ctx.fillRect(0, 0, SCENE_W, H);
  const w = 540, h = 330, x = (SCENE_W - w) / 2, y = 118;
  ctx.fillStyle = "#fff8e6";
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = "#b98d4f"; ctx.lineWidth = 4;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, "THE LANTERNS ARE LIT", x + w / 2, y + 44, { size: 30, color: "#274a73", align: "center" });
  text(ctx, G.won ? "A fine day's fishing — goal reached!" : "The goal slipped away with the tide.",
    x + w / 2, y + 82, { size: 18, color: "#7a5c38", align: "center", weight: "normal", font: "italic Georgia, serif" });
  const rows = [
    ["Fish caught", String(G.caught)],
    ["Species found", `${G.collection.size} of ${SPECIES.length}`],
    ["Best fish", G.best ? `${G.best.species.name} · ${formatKg(G.best.kg)}` : "—"],
    ["Coins earned", `${G.earned}c`],
    ["Day's worth", `${G.dayWorth}c  (goal ${G.target}c)`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 128 + i * 34;
    text(ctx, label, x + 56, ry, { size: 18, color: "#7a5c38", weight: "normal" });
    text(ctx, value, x + w - 56, ry, { size: 19, color: "#3a2a1c", align: "right" });
  });
  text(ctx, "press R or SPACE for a new dawn", x + w / 2, y + h - 28,
    { size: 17, color: "#c94f2e", align: "center" });
}

function drawHelp(ctx, G) {
  if (!G.help) return;
  ctx.fillStyle = "rgba(12,26,36,0.62)";
  ctx.fillRect(0, 0, SCENE_W, H);
  const w = 560, h = 372, x = (SCENE_W - w) / 2, y = 96;
  ctx.fillStyle = "#fff8e6";
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = "#b98d4f"; ctx.lineWidth = 4;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, "HOW TO FISH", x + w / 2, y + 40, { size: 28, color: "#274a73", align: "center" });
  const lines = [
    "Aim — mouse, or ← → ↑ ↓ arrow keys",
    "Cast — hold SPACE / mouse, release to throw.",
    "Farther casts reach deeper, rarer fish.",
    "Bite — when the ! pops, press SPACE / click fast.",
    "Reel — hold to wind in, release to ease off.",
    "If tension hits the red end, the line snaps.",
    "When the fish surges, let go or lose it.",
    "Sell the bucket [S], then buy gear [1] [2] [3].",
    "Twelve casts, dawn to dusk. Beat the goal!",
  ];
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, y + 88 + i * 31, { size: 18.5, color: "#3a2a1c", align: "center", weight: "normal" });
  });
  text(ctx, "H to close", x + w / 2, y + h - 26, { size: 16, color: "#c94f2e", align: "center" });
}

export function draw(ctx, G) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, G);
  drawWater(ctx, G);
  const tip = drawDockAndFisher(ctx, G);
  drawLineAndTackle(ctx, G, tip);
  if (G.fishOn) {
    const f = G.fishOn;
    drawFish(ctx, f.x, f.y, f.len, f.dir, f.species, { wiggle: G.t * 3.2, tilt: f.tilt || 0 });
    // Hook glint at the mouth.
    ctx.fillStyle = "#f4f6f8";
    ctx.beginPath();
    ctx.arc(f.x + f.dir * f.len * 0.5, f.y + 4, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  drawParticles(ctx, G);
  drawSceneHud(ctx, G);
  drawLedger(ctx, G);
  drawCaughtCard(ctx, G);
  drawDayEnd(ctx, G);
  drawHelp(ctx, G);
  if (G.paused && !G.dayOver) {
    ctx.fillStyle = "rgba(12,26,36,0.5)";
    ctx.fillRect(0, 0, SCENE_W, H);
    text(ctx, "PAUSED — P to resume", SCENE_W / 2, H / 2, { size: 34, color: "#fff3d6", align: "center" });
  }
}

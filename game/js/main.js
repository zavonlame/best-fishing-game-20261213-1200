// Lantern Tide game logic: aim, cast, wait for the bite, hook, reel
// against the tension, log the catch, sell it, upgrade, fish the day out.
import { SPECIES, SHOP, pickSpecies, rollFish, formatKg } from "./fish.js";
import { draw, drawFish, W, H, SCENE_W, WATER_Y, ROD_PIVOT, SHOP_RECTS, SELL_RECT } from "./scene.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

// Seeded random so staged screenshots are identical every render.
let seed = Number(params.get("seed") || 7) >>> 0;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const CASTS_TOTAL = 12;
const TARGET = 600;

const G = {
  t: 0, phase: "aim", day: 0, clockLabel: "05:40",
  castsTotal: CASTS_TOTAL, castsLeft: CASTS_TOTAL,
  caught: 0, coins: 0, earned: 0, heldValue: 0, held: [], dayWorth: 0,
  target: TARGET, log: [], collection: new Set(), best: null,
  shopLevels: { rod: 0, lure: 0, line: 0 },
  aimAngle: -0.72, rodAngle: -0.72, power: 0, charging: false,
  bobber: null, preview: null, fishOn: null,
  tension: 0, fishDist: 1, surge: false,
  ambient: [], particles: [],
  message: "", subMessage: "", caughtCard: null,
  dayOver: false, won: false, help: false, paused: false,
  rodTip: { x: 420, y: 210 },
};

// Internal timers and the fish currently investigating the bobber.
let phaseTime = 0;
let biteAt = 0;
let biteWindow = 0;
let pendingFish = null;
let surgeTimer = 0;
let surgeOn = false;
let reelHeld = false;
let chargeDir = 1;
let castFlight = null;
let gullTimer = 9;

function announce(msg) { if (statusEl) statusEl.textContent = msg; }
function setMessage(main, sub = "") { G.message = main; G.subMessage = sub; }

function clockFor(castsUsed) {
  const mins = 5 * 60 + 40 + castsUsed * 65;
  const hh = String(Math.floor(mins / 60)).padStart(2, "0");
  const mm = String(mins % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}
function refreshDay() {
  const used = CASTS_TOTAL - G.castsLeft;
  G.day = clamp(used / CASTS_TOTAL, 0, 1);
  G.clockLabel = clockFor(used);
  G.dayWorth = G.earned + G.heldValue;
}

function spawnAmbient() {
  G.ambient = [];
  for (let i = 0; i < 11; i++) {
    const sp = SPECIES[Math.floor(rand() * 6)];
    G.ambient.push({
      x: 300 + rand() * 640, y: 392 + rand() * 240,
      len: 52 + rand() * 74, dir: rand() < 0.5 ? 1 : -1,
      speed: 14 + rand() * 26, species: sp,
      ph: rand() * 9, colour: i < 4,
    });
  }
}

function splash(x, y, n = 22, color = "rgba(235,248,250,0.95)") {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.7;
    const v = 90 + rand() * 210;
    G.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.6 + rand() * 3.2, life: 0.55 + rand() * 0.6, color,
    });
  }
}
function sparkle(x, y, n = 16) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x: x + (rand() - 0.5) * 90, y: y + (rand() - 0.5) * 60,
      vx: (rand() - 0.5) * 40, vy: -30 - rand() * 60,
      r: 1.6 + rand() * 2.6, life: 0.7 + rand() * 0.7, color: "#ffd34d",
    });
  }
}

function newDay() {
  G.castsLeft = CASTS_TOTAL;
  G.caught = 0; G.coins = 0; G.earned = 0; G.heldValue = 0; G.held = [];
  G.log = []; G.collection = new Set(); G.best = null;
  G.shopLevels = { rod: 0, lure: 0, line: 0 };
  G.fishOn = null; G.bobber = null; G.caughtCard = null;
  G.dayOver = false; G.won = false; G.power = 0; G.charging = false;
  G.phase = "aim";
  spawnAmbient();
  refreshDay();
  setMessage("Dawn over Lantern Cove — aim your cast",
    "hold SPACE or the mouse to charge, release to throw · H for help");
  announce("New day. Aim your cast.");
}

function castVelocity() {
  const rodBoost = 1 + G.shopLevels.rod * 0.07;
  const speed = (430 + G.power * 560) * rodBoost;
  return { vx: Math.cos(G.aimAngle) * speed, vy: Math.sin(G.aimAngle) * speed };
}
function flightPreview() {
  const tip = G.rodTip;
  let { vx, vy } = castVelocity();
  let x = tip.x, y = tip.y;
  const pts = [];
  for (let i = 0; i < 46; i++) {
    vy += 900 * 0.045;
    x += vx * 0.045; y += vy * 0.045;
    if (y >= WATER_Y) break;
    if (i % 3 === 0) pts.push({ x, y });
  }
  return pts;
}

function startCharge() {
  if (G.phase !== "aim" || G.dayOver) return;
  G.charging = true;
  G.power = 0.08;
  chargeDir = 1;
}
function releaseCast() {
  if (!G.charging || G.phase !== "aim") return;
  G.charging = false;
  G.castsLeft -= 1;
  refreshDay();
  const { vx, vy } = castVelocity();
  castFlight = { x: G.rodTip.x, y: G.rodTip.y, vx, vy };
  G.bobber = { x: castFlight.x, y: castFlight.y };
  G.phase = "flying";
  phaseTime = 0;
  sfx.cast();
  setMessage("Away she goes…", "");
}
function landBobber(x) {
  const reach = clamp((x - 330) / 600, 0, 1);
  G.bobber = { x, y: WATER_Y - 2 };
  G.phase = "waiting";
  phaseTime = 0;
  const species = pickSpecies(reach, G.shopLevels.lure, rand);
  pendingFish = rollFish(species, rand);
  biteAt = 1.6 + rand() * 3.4 - G.shopLevels.lure * 0.35;
  splash(x, WATER_Y, 26);
  sfx.splash();
  setMessage(reach > 0.72 ? "Deep water — something big could live there"
    : reach > 0.4 ? "A good cast. Watch the bobber…"
    : "Close in. The sprats will find it first",
    "press SPACE / click the instant the ! pops");
  announce("Bobber landed. Wait for a bite.");
}
function startBite() {
  G.phase = "bite";
  phaseTime = 0;
  biteWindow = 0.95;
  if (G.bobber) G.bobber.y = WATER_Y + 7;
  splash(G.bobber.x, WATER_Y, 14);
  sfx.bite();
  setMessage("BITE! Hook it — NOW!", "");
  announce("Bite! Press now to hook the fish.");
}
function hookFish() {
  const f = pendingFish;
  const len = 96 + f.kg * 26;
  G.fishOn = {
    species: f.species, kg: f.kg, coins: f.coins, trophy: f.trophy,
    x: G.bobber.x, y: WATER_Y + 46, len, dir: -1, leap: 0,
  };
  G.phase = "reeling";
  phaseTime = 0;
  G.tension = 26;
  G.fishDist = clamp((G.bobber.x - 300) / 620, 0.3, 1);
  surgeTimer = 1.1 + rand() * 1.2;
  surgeOn = false;
  splash(G.bobber.x, WATER_Y, 34);
  sfx.hook();
  setMessage(`Hooked! A ${f.species.name} — reel it to the dock`,
    "hold to reel · release when it surges · mind the tension");
  announce(`Hooked a ${f.species.name}. Reel it in.`);
}
function loseFish(reason) {
  const name = G.fishOn ? G.fishOn.species.name : "fish";
  G.fishOn = null;
  G.bobber = null;
  pendingFish = null;
  if (reason === "snap") { sfx.snap(); setMessage(`SNAP! The ${name} took the lure`, "ease off sooner when it surges"); }
  else if (reason === "missed") setMessage("Too slow — it spat the hook", "press the instant the ! pops");
  else setMessage(`The ${name} shook free`, "");
  announce(`Lost the ${name}.`);
  endCast();
}
function landFish() {
  const f = G.fishOn;
  G.caught += 1;
  G.held.push(f);
  G.heldValue += f.coins;
  G.log.unshift({ name: f.species.name, kg: f.kg, coins: f.coins, rarity: f.species.rarity });
  G.collection.add(f.species.id);
  if (!G.best || f.coins > G.best.coins) G.best = f;
  G.caughtCard = f;
  G.fishOn = null;
  G.bobber = null;
  pendingFish = null;
  G.phase = "caught";
  phaseTime = 0;
  refreshDay();
  splash(300, WATER_Y, 30);
  sparkle(490, 240, f.species.rarity === "legend" ? 34 : 16);
  sfx.caught(f.species.rarity === "legend");
  setMessage("", "");
  announce(`Caught a ${f.species.name}, ${formatKg(f.kg)}, worth ${f.coins} coins. Catch number ${G.caught}.`);
}
function endCast() {
  G.power = 0;
  if (G.castsLeft <= 0) {
    G.dayOver = true;
    G.won = G.dayWorth >= TARGET;
    G.phase = "over";
    sfx.bell();
    setMessage("", "");
    announce(`Day over. Caught ${G.caught} fish, day's worth ${G.dayWorth} coins.`);
  } else {
    G.phase = "aim";
    if (!G.message) setMessage("Aim the next cast", `${G.castsLeft} casts left · S sells the bucket`);
  }
}
function dismissCard() {
  if (G.phase !== "caught") return;
  G.caughtCard = null;
  setMessage("", "");
  endCast();
  if (G.phase === "aim") {
    setMessage("Aim the next cast", `${G.castsLeft} casts left · sell with S · gear on 1 2 3`);
  }
}

function sellBucket() {
  if (G.dayOver || G.heldValue <= 0) { if (!G.dayOver) sfx.denied(); return; }
  const amount = G.heldValue;
  G.coins += amount;
  G.earned += amount;
  G.held = [];
  G.heldValue = 0;
  refreshDay();
  sfx.coin();
  setMessage(`Sold the bucket for ${amount}c`, "spend it on gear with 1 · 2 · 3, or click the shop");
  announce(`Sold the bucket for ${amount} coins.`);
}
function buyUpgrade(index) {
  const item = SHOP[index];
  const level = G.shopLevels[item.id];
  if (G.dayOver || level >= 3 || G.coins < item.prices[level]) { sfx.denied(); return; }
  G.coins -= item.prices[level];
  G.shopLevels[item.id] += 1;
  sfx.buy();
  sparkle(SCENE_W + 150, 540 + index * 52, 14);
  setMessage(`${item.name} upgraded to level ${G.shopLevels[item.id]}`, item.blurb);
  announce(`${item.name} upgraded.`);
}

function update(dt) {
  G.t += dt;
  phaseTime += dt;
  // Ambient fish cruise and turn at the edges of the cutaway.
  for (const f of G.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(G.t * 1.6 + f.ph) * 7 * dt;
    if (f.x > 940) f.dir = -1;
    if (f.x < 300) f.dir = 1;
  }
  // Particles fall under gravity and fade.
  for (const p of G.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 520 * dt;
    p.life -= dt * 1.15;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  gullTimer -= dt;
  if (gullTimer <= 0) { gullTimer = 11 + rand() * 9; if (!SHOT) sfx.gull(); }

  // Rod follows the aim while casting, tracks the fish while reeling.
  if (G.phase === "aim") G.rodAngle = G.aimAngle;
  else if (G.phase === "reeling" && G.fishOn) {
    G.rodAngle = clamp(Math.atan2(G.fishOn.y - ROD_PIVOT.y, G.fishOn.x - ROD_PIVOT.x), -1.15, -0.18);
  } else if (G.bobber) {
    G.rodAngle = clamp(Math.atan2(G.bobber.y - ROD_PIVOT.y, G.bobber.x - ROD_PIVOT.x) - 0.42, -1.2, -0.3);
  }

  if (G.charging) {
    G.power += chargeDir * dt * 0.85;
    if (G.power >= 1) { G.power = 1; chargeDir = -1; }
    if (G.power <= 0.05) { G.power = 0.05; chargeDir = 1; }
  }
  G.preview = G.phase === "aim" && G.power > 0.02 ? flightPreview() : null;

  if (G.phase === "flying" && castFlight) {
    castFlight.vy += 900 * dt;
    castFlight.x += castFlight.vx * dt;
    castFlight.y += castFlight.vy * dt;
    G.bobber = { x: castFlight.x, y: castFlight.y };
    if (castFlight.y >= WATER_Y && castFlight.vy > 0) {
      landBobber(clamp(castFlight.x, 320, 952));
      castFlight = null;
    }
  } else if (G.phase === "waiting") {
    G.bobber.y = WATER_Y - 2 + Math.sin(G.t * 3.1) * 2.4;
    // A curious shadow circles under the bobber as the bite nears.
    if (phaseTime > biteAt - 1.1 && Math.random() < dt * 2.2) sfx.plip();
    if (phaseTime >= biteAt) startBite();
  } else if (G.phase === "bite") {
    if (phaseTime > biteWindow) loseFish("missed");
  } else if (G.phase === "reeling" && G.fishOn) {
    const f = G.fishOn;
    // Surge cycle: the fish lunges, tension spikes if you keep winding.
    surgeTimer -= dt;
    if (surgeTimer <= 0) {
      surgeOn = !surgeOn;
      surgeTimer = surgeOn ? 0.85 + rand() * 0.7 : 1.15 + rand() * 1.3;
      if (surgeOn) { splash(f.x, WATER_Y, 12); sfx.creak(); }
    }
    G.surge = surgeOn;
    const strength = f.species.strength;
    const lineEase = 1 - G.shopLevels.line * 0.16;
    if (reelHeld) {
      const reelRate = (0.16 + G.shopLevels.rod * 0.035) / (0.75 + strength * 0.45);
      G.fishDist -= reelRate * dt * (surgeOn ? 0.35 : 1);
      G.tension += (surgeOn ? 46 : 15) * strength * lineEase * dt;
      if (Math.random() < dt * 9) sfx.reelTick();
    } else {
      G.tension -= 34 * dt;
      G.fishDist += (surgeOn ? 0.045 : 0.008) * strength * dt;
    }
    G.tension = clamp(G.tension, 0, 112);
    G.fishDist = clamp(G.fishDist, 0, 1);
    // Fish position: drawn toward the dock, leaping as it nears the surface.
    const targetX = lerp(318, 905, G.fishDist);
    f.leap += dt * (surgeOn ? 5.2 : 3.1);
    const leapY = Math.abs(Math.sin(f.leap)) * (surgeOn ? 118 : 74);
    f.x = lerp(f.x, targetX, Math.min(1, dt * 3.4));
    f.y = WATER_Y + 34 - leapY + Math.sin(G.t * 7) * 5;
    f.dir = f.x > 340 ? -1 : 1;
    f.tilt = Math.cos(f.leap) * 0.38;
    if (Math.random() < dt * (surgeOn ? 16 : 6)) splash(f.x, WATER_Y, 3);
    if (G.tension >= 100) loseFish("snap");
    else if (G.fishDist <= 0.012) landFish();
  }
}

// ---- Input: keyboard and mouse share one press/release pair. ----
function press() {
  if (G.help) { G.help = false; return; }
  if (G.dayOver) { newDay(); return; }
  if (G.phase === "aim") startCharge();
  else if (G.phase === "bite") hookFish();
  else if (G.phase === "reeling") reelHeld = true;
  else if (G.phase === "caught") dismissCard();
}
function release() {
  if (G.charging) releaseCast();
  reelHeld = false;
}
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (W / r.width),
    y: (ev.clientY - r.top) * (H / r.height),
  };
}
canvas.addEventListener("pointerdown", (ev) => {
  canvas.focus();
  const p = canvasPos(ev);
  if (p.x >= SCENE_W) {
    if (p.x >= SELL_RECT.x && p.x <= SELL_RECT.x + SELL_RECT.w &&
        p.y >= SELL_RECT.y && p.y <= SELL_RECT.y + SELL_RECT.h) { sellBucket(); return; }
    SHOP_RECTS.forEach((r, i) => {
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) buyUpgrade(i);
    });
    return;
  }
  press();
});
window.addEventListener("pointerup", release);
canvas.addEventListener("pointermove", (ev) => {
  if (G.phase !== "aim") return;
  const p = canvasPos(ev);
  if (p.x < SCENE_W) {
    G.aimAngle = clamp(Math.atan2(p.y - ROD_PIVOT.y, Math.max(60, p.x - ROD_PIVOT.x)), -1.25, -0.22);
  }
});
window.addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (k === " " || k === "enter") { ev.preventDefault(); if (!ev.repeat) press(); }
  else if (k === "arrowleft" || k === "a") G.aimAngle = clamp(G.aimAngle - 0.045, -1.25, -0.22);
  else if (k === "arrowright" || k === "d") G.aimAngle = clamp(G.aimAngle + 0.045, -1.25, -0.22);
  else if (k === "arrowup" || k === "w") G.aimAngle = clamp(G.aimAngle - 0.045, -1.25, -0.22);
  else if (k === "arrowdown") G.aimAngle = clamp(G.aimAngle + 0.045, -1.25, -0.22);
  else if (k === "s") sellBucket();
  else if (k === "1" || k === "2" || k === "3") buyUpgrade(Number(k) - 1);
  else if (k === "h") G.help = !G.help;
  else if (k === "m") { setMuted(!isMuted()); setMessage(isMuted() ? "Sound off" : "Sound on", ""); }
  else if (k === "p") G.paused = !G.paused;
  else if (k === "r") newDay();
});
window.addEventListener("keyup", (ev) => {
  if (ev.key === " " || ev.key === "Enter") release();
});

// ---- Staged states for the four screenshots (?shot=1..4). ----
function stageShot(n) {
  newDay();
  G.t = 4.2;
  const seedLog = [
    { sp: 6, kg: 4.6, coins: 142 }, { sp: 3, kg: 2.4, coins: 47 },
    { sp: 4, kg: 1.9, coins: 66 }, { sp: 1, kg: 1.1, coins: 21 },
    { sp: 2, kg: 1.6, coins: 28 },
  ];
  const fillLedger = (count) => {
    G.caught = count;
    G.log = seedLog.slice(0, Math.min(5, count)).map((e) => ({
      name: SPECIES[e.sp].name, kg: e.kg, coins: e.coins, rarity: SPECIES[e.sp].rarity,
    }));
    G.collection = new Set(seedLog.slice(0, count).map((e) => SPECIES[e.sp].id));
    G.heldValue = seedLog.slice(0, count).reduce((s, e) => s + e.coins, 0);
    G.best = { species: SPECIES[6], kg: 4.6, coins: 142 };
  };
  if (n === 1) {
    // Cover: a Gilded Tidefish leaping on the line, ledger already filling.
    G.castsLeft = 5; fillLedger(7);
    G.coins = 96; G.earned = 182; G.heldValue = 304;
    G.collection.add("gilded"); G.collection.add("pike");
    G.shopLevels = { rod: 1, lure: 1, line: 1 };
    G.phase = "reeling";
    G.fishOn = { species: SPECIES[7], kg: 4.8, coins: 268, trophy: true, x: 648, y: 238, len: 218, dir: -1, leap: 1, tilt: 0.42 };
    G.tension = 64; G.fishDist = 0.46; G.surge = true;
    splash(648, WATER_Y, 40); splash(560, WATER_Y, 18);
    setMessage("", "");
  } else if (n === 2) {
    // Aiming the dawn cast, power charged, flight path dotted.
    G.castsLeft = 11; fillLedger(1);
    G.coins = 0; G.earned = 0; G.heldValue = 142;
    G.phase = "aim"; G.aimAngle = -0.6; G.rodAngle = -0.6;
    G.power = 0.56; G.charging = true;
    setMessage("Dawn over Lantern Cove — aim your cast",
      "hold SPACE or the mouse to charge, release to throw");
  } else if (n === 3) {
    // The bite: bobber down, ! up, shadows circling below.
    G.castsLeft = 8; fillLedger(4);
    G.coins = 58; G.earned = 58; G.heldValue = 246;
    G.phase = "bite";
    G.bobber = { x: 688, y: WATER_Y + 7 };
    splash(688, WATER_Y, 26);
    setMessage("BITE! Hook it — NOW!", "");
  } else {
    // Dusk: the day's worth counted, shop upgraded, lanterns lit.
    G.castsLeft = 0; fillLedger(9);
    G.coins = 214; G.earned = 512; G.heldValue = 128;
    G.collection = new Set(SPECIES.slice(0, 7).map((s) => s.id));
    G.shopLevels = { rod: 2, lure: 2, line: 1 };
    G.dayOver = true; G.won = true; G.phase = "over";
    setMessage("", "");
  }
  refreshDay();
  if (n === 4) { G.day = 1; G.clockLabel = "18:40"; }
  if (n === 1) { G.day = 0.58; G.clockLabel = "13:15"; }
  G.dayWorth = G.earned + G.heldValue;
}

if (SHOT) stageShot(Number(SHOT));
else newDay();
canvas.focus();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.paused && !SHOT) update(dt);
  else if (SHOT) {
    // Keep staged shots alive but frozen in their composed state.
    G.preview = G.phase === "aim" ? flightPreview() : null;
    G.rodAngle = G.phase === "reeling" ? -0.62 : G.aimAngle;
  }
  draw(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

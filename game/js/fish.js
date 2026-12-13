// The eight fish of Lantern Cove: name, colours, size, worth and temper.
// `depth` is where the species likes to cruise (0 surface .. 1 the kelp floor);
// a cast that lands far out over deep water meets the deeper, rarer fish.
export const SPECIES = [
  { id: "sprat",   name: "Copper Sprat",   latin: "minnow of the shallows", rarity: "common",
    body: "#c97b4a", belly: "#f2d3a7", fin: "#8a4b26", stripe: "#7a3f1e",
    kg: [0.2, 0.7], coins: [6, 14],   strength: 0.35, depth: 0.15, weight: 30 },
  { id: "perch",   name: "Lantern Perch",  latin: "glows at first light",   rarity: "common",
    body: "#d9a441", belly: "#f7e3ae", fin: "#a8741f", stripe: "#8a5c14",
    kg: [0.4, 1.4], coins: [12, 26],  strength: 0.5,  depth: 0.3,  weight: 26 },
  { id: "mullet",  name: "Harbour Mullet", latin: "dockside regular",       rarity: "common",
    body: "#7d94a6", belly: "#dfe9ee", fin: "#4c6474", stripe: "#42586a",
    kg: [0.6, 2.0], coins: [16, 34],  strength: 0.62, depth: 0.4,  weight: 20 },
  { id: "bass",    name: "Breakwater Bass", latin: "fights above its weight", rarity: "fine",
    body: "#4e7d6b", belly: "#cfe3d4", fin: "#2f5245", stripe: "#24443a",
    kg: [1.0, 3.2], coins: [30, 58],  strength: 0.85, depth: 0.5,  weight: 14 },
  { id: "koi",     name: "Ember Koi",      latin: "a stray from the shrine pond", rarity: "fine",
    body: "#e8e2d4", belly: "#ffffff", fin: "#d96b43", stripe: "#c94f2e",
    kg: [0.8, 2.6], coins: [44, 82],  strength: 0.8,  depth: 0.45, weight: 8 },
  { id: "pike",    name: "Kelp Pike",      latin: "ambush in the green dark", rarity: "rare",
    body: "#5d7a3a", belly: "#d8e2b8", fin: "#3c5224", stripe: "#2e421b",
    kg: [1.8, 5.0], coins: [62, 118], strength: 1.15, depth: 0.72, weight: 6 },
  { id: "moon",    name: "Moonfin Tuna",   latin: "runs with the tide bell", rarity: "rare",
    body: "#3f6391", belly: "#d7e6f2", fin: "#274a73", stripe: "#1d3a5c",
    kg: [3.0, 8.5], coins: [95, 175], strength: 1.4,  depth: 0.62, weight: 4 },
  { id: "gilded",  name: "Gilded Tidefish", latin: "one dawn in a hundred", rarity: "legend",
    body: "#f0b93c", belly: "#ffe9a8", fin: "#d98a1f", stripe: "#b96f10",
    kg: [2.2, 6.0], coins: [180, 320], strength: 1.55, depth: 0.55, weight: 1.6 },
];

export const RARITY_LABEL = {
  common: "Common", fine: "Fine catch", rare: "Rare", legend: "LEGEND",
};
export const RARITY_COLOR = {
  common: "#9fb6c4", fine: "#7fd08c", rare: "#6fc3e7", legend: "#ffd34d",
};

// Pick a species for a bobber that landed at `reach` (0 near dock .. 1 far out).
// A better lure (level 0..3) shifts the odds toward the deep, valuable fish.
export function pickSpecies(reach, lureLevel, rand) {
  let total = 0;
  const scored = SPECIES.map((s) => {
    const depthFit = 1 - Math.min(1, Math.abs(s.depth - (0.12 + reach * 0.75)));
    const rareBoost = 1 + lureLevel * 0.55 * (s.weight <= 8 ? 1 : 0.15);
    const w = s.weight * (0.35 + depthFit * depthFit * 1.5) * rareBoost;
    total += w;
    return { s, w };
  });
  let roll = rand() * total;
  for (const { s, w } of scored) {
    roll -= w;
    if (roll <= 0) return s;
  }
  return SPECIES[0];
}

// Roll one individual fish: weight and coin value inside the species band,
// with the top of the band reserved for a genuinely heavy specimen.
export function rollFish(species, rand) {
  const t = Math.pow(rand(), 1.35);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const coins = Math.round(species.coins[0] + (species.coins[1] - species.coins[0]) * t);
  return { species, kg, coins, trophy: t > 0.86 };
}

// The harbour shop: three upgrades, three levels each, bought with sold fish.
export const SHOP = [
  { id: "rod",  name: "Cedar Rod",   blurb: "reels faster, casts farther",
    prices: [40, 90, 170] },
  { id: "lure", name: "Glow Lure",   blurb: "rarer fish come looking",
    prices: [35, 80, 150] },
  { id: "line", name: "Silk Line",   blurb: "tension climbs slower",
    prices: [30, 70, 130] },
];

export function formatKg(kg) {
  return kg < 1 ? `${Math.round(kg * 1000)} g` : `${kg.toFixed(1)} kg`;
}

// Aether Wilds: Shardbound Vale — world data and deterministic generation.
// The vale is a 3200x2200 open world: five landmarks joined by roads, three
// biomes (meadow, pinewood, ember quarry), a lake, roaming slimes, villagers
// with quests, and twelve aether shards to recover.

export const WORLD_W = 3200;
export const WORLD_H = 2200;

export const LANDMARKS = [
  { id: "haven", name: "Havenbrook Village", x: 1600, y: 1150, kind: "village", color: "#e8b04b" },
  { id: "spire", name: "Aether Spire", x: 1600, y: 300, kind: "tower", color: "#9fd8ff" },
  { id: "ruins", name: "Sunken Ruins", x: 520, y: 480, kind: "ruins", color: "#b8c4ce" },
  { id: "quarry", name: "Ember Quarry", x: 2720, y: 560, kind: "quarry", color: "#ff8a5c" },
  { id: "grove", name: "Whisper Grove", x: 620, y: 1720, kind: "grove", color: "#7dd87d" },
  { id: "dock", name: "Lantern Dock", x: 2620, y: 1780, kind: "dock", color: "#ffd97d" },
];

export const ROADS = [
  ["haven", "spire"],
  ["haven", "ruins"],
  ["haven", "quarry"],
  ["haven", "grove"],
  ["haven", "dock"],
  ["ruins", "spire"],
  ["quarry", "dock"],
  ["grove", "dock"],
];

export const QUESTS = [
  { id: "q1", giver: "haven", title: "Shards of the Vale", text: "Recover 4 aether shards scattered across the vale.", need: { shards: 4 }, reward: "Cart unlocked" },
  { id: "q2", giver: "spire", title: "Light the Spire", text: "Carry the dawn crystal from the Sunken Ruins to the Aether Spire.", need: { visit: "ruins", then: "spire" }, reward: "Spire beacon lit" },
  { id: "q3", giver: "quarry", title: "Ember Trouble", text: "Drive off 6 ember slimes around the quarry.", need: { slimes: 6 }, reward: "Quarry road cleared" },
  { id: "q4", giver: "grove", title: "The Last Shards", text: "Recover all 12 aether shards and return to Havenbrook.", need: { shards: 12, then: "haven" }, reward: "Vale restored" },
];

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby || 1;
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return dist(px, py, ax + abx * t, ay + aby * t);
}

export function biomeAt(x, y) {
  if (dist(x, y, 2720, 560) < 520) return "quarry";
  if (dist(x, y, 620, 1720) < 560 || dist(x, y, 520, 480) < 430) return "pinewood";
  if (dist(x, y, 2150, 1400) < 340) return "lakeshore";
  return "meadow";
}

export function buildWorld(seed = 20261224) {
  const rand = makeRng(seed);
  const trees = [];
  const rocks = [];
  const flowers = [];
  const houses = [];
  const shards = [];
  const slimes = [];
  const villagers = [];

  const nearRoad = (x, y, pad) =>
    ROADS.some(([a, b]) => {
      const A = landmarkById(a);
      const B = landmarkById(b);
      return distToSegment(x, y, A.x, A.y, B.x, B.y) < pad;
    });
  const nearLandmark = (x, y, pad) => LANDMARKS.some((l) => dist(x, y, l.x, l.y) < pad);
  const inLake = (x, y) => dist(x, y, 2150, 1400) < 300;

  for (let i = 0; i < 900 && trees.length < 420; i++) {
    const x = 80 + rand() * (WORLD_W - 160);
    const y = 80 + rand() * (WORLD_H - 160);
    const biome = biomeAt(x, y);
    const density = biome === "pinewood" ? 0.95 : biome === "meadow" ? 0.35 : 0.08;
    if (rand() > density || nearRoad(x, y, 46) || nearLandmark(x, y, 130) || inLake(x, y)) continue;
    trees.push({ x, y, r: 16 + rand() * 22, hue: rand(), pine: biome === "pinewood" });
  }
  for (let i = 0; i < 500 && rocks.length < 150; i++) {
    const x = 80 + rand() * (WORLD_W - 160);
    const y = 80 + rand() * (WORLD_H - 160);
    if (nearRoad(x, y, 40) || nearLandmark(x, y, 110) || inLake(x, y)) continue;
    rocks.push({ x, y, r: 10 + rand() * 26, ember: biomeAt(x, y) === "quarry" && rand() < 0.6 });
  }
  for (let i = 0; i < 700; i++) {
    const x = 60 + rand() * (WORLD_W - 120);
    const y = 60 + rand() * (WORLD_H - 120);
    if (inLake(x, y) || biomeAt(x, y) === "quarry") continue;
    flowers.push({ x, y, c: ["#ffd97d", "#ff9ecb", "#ffffff", "#b79cff"][Math.floor(rand() * 4)] });
  }

  const haven = landmarkById("haven");
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2 + 0.35;
    const rad = 120 + (i % 3) * 85;
    houses.push({
      x: haven.x + Math.cos(ang) * rad,
      y: haven.y + Math.sin(ang) * rad * 0.72,
      w: 74 + rand() * 30,
      roof: ["#b5502f", "#8a4b8f", "#2f6db5", "#c98a2d"][i % 4],
    });
  }

  const shardSpots = [
    [1600, 430], [520, 350], [2720, 400], [620, 1560], [2620, 1620], [2150, 1080],
    [1050, 760], [2250, 820], [980, 1500], [1900, 1900], [350, 1100], [2950, 1150],
  ];
  shardSpots.forEach(([x, y], i) => shards.push({ id: i, x, y, taken: false, phase: rand() * 6.28 }));

  for (let i = 0; i < 16; i++) {
    const home = i < 8 ? landmarkById("quarry") : LANDMARKS[i % LANDMARKS.length];
    slimes.push({
      x: home.x + (rand() - 0.5) * 620,
      y: home.y + (rand() - 0.5) * 460,
      hp: 3,
      ember: i < 8,
      phase: rand() * 6.28,
      alive: true,
      vx: 0,
      vy: 0,
    });
  }

  const names = ["Mira the Elder", "Tobin", "Warden Sella", "Pell", "Old Bram", "Ivy"];
  LANDMARKS.forEach((l, i) => {
    villagers.push({ x: l.x + 70, y: l.y + 46, name: names[i], color: l.color, home: l.id });
  });

  return { trees, rocks, flowers, houses, shards, slimes, villagers };
}

export function freshState(seed = 20261224) {
  const haven = landmarkById("haven");
  return {
    world: buildWorld(seed),
    player: { x: haven.x, y: haven.y + 150, vx: 0, vy: 0, face: 1, hp: 10, maxHp: 10, inCart: false, swing: 0 },
    cam: { x: haven.x, y: haven.y },
    shards: 0,
    slimesDown: 0,
    questIndex: 0,
    questStage: 0,
    visited: new Set(["haven"]),
    time: 0.32,
    weather: "clear",
    message: "WASD to walk. Follow the gold road markers. Press E to talk, F to swing, C for the cart.",
    banner: "",
    bannerUntil: 0,
    started: false,
    won: false,
    particles: [],
    keys: {},
    mouse: { x: 0, y: 0, down: false },
  };
}

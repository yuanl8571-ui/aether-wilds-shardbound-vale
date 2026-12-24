// Aether Wilds: Shardbound Vale — game loop, input, quests and combat.
// Keyboard and mouse, offline, no assets: every system below runs from the
// static files in game/. Shot presets (?shot=cover|spire|quarry|night) place
// the hero at composed viewpoints so the maker's screenshots are real frames.

import { LANDMARKS, QUESTS, WORLD_H, WORLD_W, clamp, dist, freshState, landmarkById } from "./world.js";
import { drawScene } from "./render.js";

export function applyShot(state, name) {
  const haven = landmarkById("haven");
  state.started = true;
  if (name === "cover") {
    state.player.x = haven.x - 150;
    state.player.y = haven.y + 300;
    state.player.inCart = true;
    state.shards = 4;
    state.slimesDown = 2;
    state.questIndex = 1;
    state.time = 0.34;
    state.banner = "Havenbrook Village";
    state.bannerUntil = 99;
    state.message = "Quest: Light the Spire — follow the gold arrow along the road north.";
  } else if (name === "spire") {
    const spire = landmarkById("spire");
    state.player.x = spire.x - 230;
    state.player.y = spire.y + 420;
    state.shards = 7;
    state.slimesDown = 4;
    state.questIndex = 1;
    state.questStage = 1;
    state.time = 0.46;
    state.banner = "Aether Spire";
    state.bannerUntil = 99;
    state.message = "The dawn crystal hums. Press E at the spire door to light the beacon.";
  } else if (name === "quarry") {
    const quarry = landmarkById("quarry");
    state.player.x = quarry.x - 230;
    state.player.y = quarry.y + 210;
    state.player.swing = 0.55;
    state.shards = 9;
    state.slimesDown = 5;
    state.questIndex = 2;
    state.time = 0.66;
    state.weather = "rain";
    state.banner = "Ember Quarry";
    state.bannerUntil = 99;
    state.message = "Ember Trouble: drive off the ember slimes. F swings your aether blade.";
  } else if (name === "night") {
    const dock = landmarkById("dock");
    state.player.x = dock.x - 260;
    state.player.y = dock.y + 120;
    state.player.inCart = true;
    state.shards = 11;
    state.slimesDown = 8;
    state.questIndex = 3;
    state.time = 0.86;
    state.banner = "Lantern Dock at Night";
    state.bannerUntil = 99;
    state.message = "One shard remains. The minimap marks it in violet, west of the lake.";
  }
  state.cam.x = state.player.x;
  state.cam.y = state.player.y - 60;
  return state;
}

function burst(state, x, y, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    state.particles.push({
      x, y,
      vx: Math.cos(ang) * (60 + (i % 5) * 26),
      vy: Math.sin(ang) * (60 + (i % 5) * 26) - 40,
      r: 3 + (i % 3),
      life: 0.9,
      color,
    });
  }
}

function say(state, text) {
  state.message = text;
}

function banner(state, text) {
  state.banner = text;
  state.bannerUntil = state.time + 0.045;
}

function completeQuest(state) {
  const q = QUESTS[state.questIndex];
  if (!q) return;
  banner(state, `Quest complete: ${q.title}`);
  say(state, `${q.reward}. ${QUESTS[state.questIndex + 1] ? `Next: ${QUESTS[state.questIndex + 1].title}.` : "The vale is restored!"}`);
  state.questIndex += 1;
  state.questStage = 0;
  if (state.questIndex >= QUESTS.length) state.won = true;
  burst(state, state.player.x, state.player.y - 30, "#ffd97d", 36);
}

function checkQuest(state) {
  const q = QUESTS[state.questIndex];
  if (!q) return;
  const p = state.player;
  if (q.need.shards && !q.need.then && state.shards >= q.need.shards) completeQuest(state);
  else if (q.need.slimes && state.slimesDown >= q.need.slimes) completeQuest(state);
  else if (q.need.visit && state.questStage === 0) {
    const v = landmarkById(q.need.visit);
    if (dist(p.x, p.y, v.x, v.y) < 170) {
      state.questStage = 1;
      banner(state, "Dawn crystal recovered");
      say(state, "Carry the dawn crystal north to the Aether Spire.");
    }
  } else if (q.need.then) {
    const t = landmarkById(q.need.then);
    const shardsOk = !q.need.shards || state.shards >= q.need.shards;
    if (shardsOk && dist(p.x, p.y, t.x, t.y) < 180) completeQuest(state);
  }
}

export function step(state, dt) {
  const p = state.player;
  state.time = (state.time + dt / 240) % 1;
  const phase = Math.floor(state.time * 8) % 8;
  state.weather = phase === 5 ? "rain" : "clear";

  if (state.started && !state.won) {
    const k = state.keys;
    let dx = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
    let dy = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0);
    if (state.mouse.down) {
      dx = state.mouse.x > 0 ? 1 : -1;
      dy = state.mouse.y > 0 ? 0.6 : -0.6;
    }
    const len = Math.hypot(dx, dy) || 1;
    const speed = (p.inCart ? 430 : k.shift ? 330 : 225);
    p.vx += ((dx / len) * (dx || dy ? speed : 0) - p.vx) * Math.min(1, dt * 8);
    p.vy += ((dy / len) * (dx || dy ? speed : 0) - p.vy) * Math.min(1, dt * 8);
    p.x = clamp(p.x + p.vx * dt, 70, WORLD_W - 70);
    p.y = clamp(p.y + p.vy * dt, 90, WORLD_H - 70);
    if (dx) p.face = dx > 0 ? 1 : -1;
    if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 3.2);

    for (const s of state.world.shards) {
      if (!s.taken && dist(p.x, p.y, s.x, s.y) < 58) {
        s.taken = true;
        state.shards += 1;
        banner(state, `Aether shard ${state.shards} of 12`);
        say(state, state.shards >= 12 ? "All shards recovered. Return to Havenbrook!" : "A shard sings as it joins the others. Follow the gold arrow.");
        burst(state, s.x, s.y, "#b79cff", 26);
      }
    }

    for (const slime of state.world.slimes) {
      if (!slime.alive) continue;
      const d = dist(p.x, p.y, slime.x, slime.y);
      if (d < 340) {
        slime.vx += ((p.x - slime.x) / (d || 1)) * dt * 130;
        slime.vy += ((p.y - slime.y) / (d || 1)) * dt * 130;
      }
      slime.vx *= 0.92;
      slime.vy *= 0.92;
      slime.x = clamp(slime.x + slime.vx * dt, 70, WORLD_W - 70);
      slime.y = clamp(slime.y + slime.vy * dt, 90, WORLD_H - 70);
      if (d < 52 && p.swing <= 0) {
        p.hp = Math.max(1, p.hp - dt * 1.4);
        say(state, "A slime bumps you! Press F to swing, or outrun it in the cart (C).");
      }
      if (p.swing > 0.35 && d < 105) {
        slime.hp -= dt * 9;
        if (slime.hp <= 0) {
          slime.alive = false;
          state.slimesDown += 1;
          banner(state, slime.ember ? "Ember slime driven off" : "Slime driven off");
          burst(state, slime.x, slime.y, slime.ember ? "#ff8a5c" : "#58c96b", 24);
        }
      }
    }

    for (const l of LANDMARKS) {
      if (!state.visited.has(l.id) && dist(p.x, p.y, l.x, l.y) < 240) {
        state.visited.add(l.id);
        banner(state, l.name);
        say(state, `You reached ${l.name}. ${state.visited.size} of ${LANDMARKS.length} landmarks discovered.`);
      }
    }
    checkQuest(state);
  }

  state.cam.x += (p.x - state.cam.x) * Math.min(1, dt * 4.5);
  state.cam.y += (p.y - 60 - state.cam.y) * Math.min(1, dt * 4.5);
  state.particles = state.particles.filter((pt) => (pt.life -= dt) > 0);
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 190 * dt;
  }
}

function boot() {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get("seed") || 20261224);
  const state = freshState(seed);
  const shot = params.get("shot");
  if (shot) applyShot(state, shot);

  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  };
  addEventListener("resize", resize);
  resize();

  addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    state.keys[key] = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) e.preventDefault();
    if (!state.started) state.started = true;
    if (key === "f" || key === " ") state.player.swing = 1;
    if (key === "c") {
      state.player.inCart = !state.player.inCart;
      say(state, state.player.inCart ? "You climb into the cart. Roads are fast now." : "You step down from the cart.");
    }
    if (key === "e") {
      const near = state.world.villagers.find((v) => dist(state.player.x, state.player.y, v.x, v.y) < 130);
      const q = QUESTS[state.questIndex];
      if (near) say(state, `${near.name}: "${q ? q.text : "The vale glows again, thanks to you."}"`);
      else say(state, "No one is close enough to talk. Villagers wait at each landmark.");
    }
    if (key === "m") {
      const q = QUESTS[state.questIndex];
      say(state, q ? `Quest: ${q.title} — ${q.text}` : "All quests complete.");
    }
    if (key === "r" && state.won) location.reload();
  });
  addEventListener("keyup", (e) => {
    state.keys[e.key.toLowerCase()] = false;
  });
  canvas.addEventListener("pointerdown", (e) => {
    state.started = true;
    state.mouse.down = true;
    state.mouse.x = e.clientX - innerWidth / 2;
    state.mouse.y = e.clientY - innerHeight / 2;
  });
  addEventListener("pointerup", () => {
    state.mouse.down = false;
  });
  canvas.addEventListener("pointermove", (e) => {
    state.mouse.x = e.clientX - innerWidth / 2;
    state.mouse.y = e.clientY - innerHeight / 2;
  });

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(state, dt);
    drawScene(ctx, state, canvas.width, canvas.height);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

if (typeof document !== "undefined") boot();

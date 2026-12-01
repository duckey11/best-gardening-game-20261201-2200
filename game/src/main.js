// main.js — Sunpetal Acres: game state, the loop and every rule.
// A day: plant, water and harvest in the daylight, then End Day grows
// everything overnight. Soil moisture carries between days, the season
// decides what grows, and the score is coins + total harvests.
import { CROPS, cropById, growthStage, seasonGrowthFactor } from './crops.js';
import { newSoil, waterSoil, drySoilOvernight, isThirsty } from './soil.js';
import { seasonOfDay, weatherForDay, marketMultiplier, SEASONS } from './seasons.js';
import { SHOP_TOOLS, orderForDay, sellPriceOf } from './shop.js';
import { maybeSpawnCrow, maybeSpawnAphids, crowPeck, cureAphids, nearScarecrow } from './pests.js';
import { makeRng, hashSeed, chance } from './random.js';
import { createAudio } from './audio.js';
import { createInput, hitRect } from './input.js';
import { drawGame, bedRect, bedAtPoint, VIEW_W, VIEW_H, LAYOUT } from './render.js';
import { applyShot } from './shots.js';

export const MEDALS = [
  { id: 'first-harvest', name: 'First Harvest', desc: 'Pick your first crop.' },
  { id: 'ten-harvests', name: 'Busy Hands', desc: 'Pick 10 crops.' },
  { id: 'hundred-harvests', name: 'Century Gardener', desc: 'Pick 100 crops.' },
  { id: 'full-garden', name: 'Full Garden', desc: 'All 12 beds planted at once.' },
  { id: 'crow-shooer', name: 'Crow Shooer', desc: 'Shoo the crow 5 times.' },
  { id: 'rich', name: 'Rich Harvest', desc: 'Hold 500 coins.' },
  { id: 'full-year', name: 'Full Year', desc: 'Play all 28 days of a year.' },
];

const TOOL_ORDER = ['water', 'plant', 'harvest', 'hoe', 'compost', 'fertilizer', 'scarecrow', 'sprinkler', 'diagnose'];

export function newGame(seed) {
  const rng = makeRng(hashSeed('sunpetal-acres-' + seed));
  const state = {
    seed,
    day: 1,
    coins: 40,
    score: 40,
    totalHarvests: 0,
    totalEarned: 0,
    water: 10,
    waterMax: 10,
    beds: [],
    seeds: { sunpetal: 3, mintleaf: 2, starcarrot: 2 },
    harvest: {},
    tools: [],
    supplies: { compost: 1, fertilizer: 0, scarecrow: 0, sprinkler: 0 },
    selectedTool: 'water',
    selectedSeed: 'sunpetal',
    order: orderForDay(1, seed),
    weather: weatherForDay(1, seed),
    crow: { active: false, bed: -1, pecks: 0 },
    crowShooed: 0,
    messages: ['Welcome to Sunpetal Acres! Plant a seed, water it, harvest it.'],
    modal: null,
    report: null,
    medals: {},
    daysPlayed: 0,
    muted: false,
    _allCrops: CROPS,
    _shopTools: SHOP_TOOLS,
    _medalList: MEDALS,
    _rng: rng,
  };
  // Grandma's starter garden: three beds already growing, at three
  // different stages, so the first screen already teaches the game.
  for (let i = 0; i < 12; i++) {
    state.beds.push({
      cropId: null, progress: 0, aphids: false,
      scarecrow: false, sprinkler: false,
      soil: newSoil(),
    });
  }
  plantSeed(state, 0, 'sunpetal', true);
  state.beds[0].progress = 0.2;
  plantSeed(state, 1, 'moonmelon', true);
  state.beds[1].progress = 0.55;
  plantSeed(state, 4, 'goldcorn', true);
  state.beds[4].progress = 0.8;
  state.beds[0].soil.moisture = 70;
  state.beds[1].soil.moisture = 55;
  state.beds[4].soil.moisture = 40;
  return state;
}

function plantSeed(state, bedIndex, cropId, free) {
  const bed = state.beds[bedIndex];
  if (!bed.soil.tilled || bed.cropId) return false;
  if (!free) {
    if ((state.seeds[cropId] || 0) <= 0) return false;
    state.seeds[cropId]--;
    if (state.tools.includes('trowel') && chance(state._rng, 0.25)) {
      state.seeds[cropId]++;
      addMessage(state, 'Lucky trowel! A bonus seed popped back into your bag.');
    }
  }
  bed.cropId = cropId;
  bed.progress = 0;
  bed.aphids = false;
  return true;
}

export function addMessage(state, text) {
  state.messages.push(text);
  if (state.messages.length > 6) state.messages.shift();
}

export function awardMedal(state, id) {
  if (state.medals[id]) return null;
  state.medals[id] = true;
  const medal = MEDALS.find((m) => m.id === id);
  addMessage(state, `Medal earned: ${medal.name}!`);
  return medal ? medal.name : null;
}

function checkMedals(state) {
  const fresh = [];
  if (state.totalHarvests >= 1) { const m = awardMedal(state, 'first-harvest'); if (m) fresh.push(m); }
  if (state.totalHarvests >= 10) { const m = awardMedal(state, 'ten-harvests'); if (m) fresh.push(m); }
  if (state.totalHarvests >= 100) { const m = awardMedal(state, 'hundred-harvests'); if (m) fresh.push(m); }
  if (state.beds.every((b) => b.cropId)) { const m = awardMedal(state, 'full-garden'); if (m) fresh.push(m); }
  if (state.crowShooed >= 5) { const m = awardMedal(state, 'crow-shooer'); if (m) fresh.push(m); }
  if (state.coins >= 500) { const m = awardMedal(state, 'rich'); if (m) fresh.push(m); }
  if (state.day >= 28) { const m = awardMedal(state, 'full-year'); if (m) fresh.push(m); }
  return fresh;
}

function updateScore(state) {
  state.score = state.coins + state.totalHarvests;
}

// --- Player actions -------------------------------------------------------

function useToolOnBed(state, bedIndex, audio) {
  const bed = state.beds[bedIndex];
  const tool = state.selectedTool;
  if (tool === 'water') {
    if (state.water <= 0) { addMessage(state, 'Can is empty! Refill at the well (free).'); audio.error(); return; }
    waterSoil(bed.soil);
    state.water--;
    audio.water();
    addMessage(state, `Watered bed ${bedIndex + 1} (${bed.soil.moisture}% moist).`);
  } else if (tool === 'plant') {
    const cropId = state.selectedSeed;
    if (!cropId) { addMessage(state, 'Pick a seed from your inventory first.'); audio.error(); return; }
    if (!bed.soil.tilled) { addMessage(state, 'Till this bed with the hoe first.'); audio.error(); return; }
    if (bed.cropId) { addMessage(state, 'This bed is already planted.'); audio.error(); return; }
    if (plantSeed(state, bedIndex, cropId, false)) {
      audio.plant();
      addMessage(state, `Planted ${cropById(cropId).name} in bed ${bedIndex + 1}.`);
    } else {
      addMessage(state, 'No seeds of that kind left — buy more in the Shop.');
      audio.error();
    }
  } else if (tool === 'harvest') {
    if (!bed.cropId) { addMessage(state, 'Nothing to harvest here.'); return; }
    if (bed.progress < 1) {
      addMessage(state, `${cropById(bed.cropId).name} is not ripe yet (${Math.round(bed.progress * 100)}%).`);
      audio.error();
      return;
    }
    harvestBed(state, bedIndex, audio);
  } else if (tool === 'hoe') {
    if (!state.tools.includes('hoe')) { addMessage(state, 'Buy the Sturdy Hoe in the Shop first.'); audio.error(); return; }
    if (bed.soil.tilled) { addMessage(state, 'This bed is already tilled.'); return; }
    bed.soil.tilled = true;
    audio.plant();
    addMessage(state, `Tilled bed ${bedIndex + 1}. Ready to plant!`);
  } else if (tool === 'compost') {
    if ((state.supplies.compost || 0) <= 0) { addMessage(state, 'No compost left — buy a Compost Bag in the Shop.'); audio.error(); return; }
    state.supplies.compost--;
    if (bed.aphids) cureAphids(bed);
    bed.soil.composted = true;
    bed.progress = Math.min(1, bed.progress + 0.15);
    audio.plant();
    addMessage(state, `Composted bed ${bedIndex + 1}. The soil smells rich!`);
  } else if (tool === 'fertilizer') {
    if ((state.supplies.fertilizer || 0) <= 0) { addMessage(state, 'No fertilizer left — buy some in the Shop.'); audio.error(); return; }
    if (!bed.cropId) { addMessage(state, 'Fertilizer needs a growing plant.'); return; }
    state.supplies.fertilizer--;
    bed.progress = Math.min(1, bed.progress + 1 / cropById(bed.cropId).growDays);
    audio.harvest();
    addMessage(state, `Fertilizer! ${cropById(bed.cropId).name} jumped a day ahead.`);
  } else if (tool === 'scarecrow') {
    if ((state.supplies.scarecrow || 0) <= 0) { addMessage(state, 'No scarecrow left — buy one in the Shop.'); audio.error(); return; }
    if (bed.scarecrow) { addMessage(state, 'This bed already has a scarecrow.'); return; }
    state.supplies.scarecrow--;
    bed.scarecrow = true;
    audio.plant();
    addMessage(state, 'Scarecrow posted! Crows will keep away from this bed.');
  } else if (tool === 'sprinkler') {
    if ((state.supplies.sprinkler || 0) <= 0) { addMessage(state, 'No sprinkler left — buy one in the Shop.'); audio.error(); return; }
    if (bed.sprinkler) { addMessage(state, 'This bed already has a sprinkler.'); return; }
    state.supplies.sprinkler--;
    bed.sprinkler = true;
    audio.water();
    addMessage(state, 'Sprinkler installed! It waters this bed every morning.');
  } else if (tool === 'diagnose') {
    if (!bed.cropId) { addMessage(state, 'Nothing planted here to diagnose.'); return; }
    state.modal = { type: 'diagnose', data: diagnoseBed(state, bedIndex) };
  }
  checkMedals(state);
  updateScore(state);
}

function harvestBed(state, bedIndex, audio) {
  const bed = state.beds[bedIndex];
  const crop = cropById(bed.cropId);
  const mult = marketMultiplier(crop.id, state.day, state.seed);
  const price = sellPriceOf(crop, state.day, state.seed, state.tools.includes('beehive'), mult);
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + 1;
  state.totalHarvests++;
  state.coins += price;
  state.totalEarned += price;
  state._harvestedToday = (state._harvestedToday || 0) + 1;
  state._earnedToday = (state._earnedToday || 0) + price;
  bed.cropId = null;
  bed.progress = 0;
  bed.aphids = false;
  audio.harvest();
  audio.coin();
  addMessage(state, `Harvested ${crop.name} — sold for ${price} coins!`);
  // Order fulfilment: check the neighbour's order.
  if (!state.order.done && state.order.cropId === crop.id) {
    const have = state.harvest[crop.id] || 0;
    if (have >= state.order.amount) {
      state.order.done = true;
      state.coins += state.order.bonus;
      state.totalEarned += state.order.bonus;
      addMessage(state, `Order complete! ${state.order.neighbour} pays +${state.order.bonus} bonus coins.`);
      audio.coin();
    }
  }
  checkMedals(state);
  updateScore(state);
}

export function diagnoseBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  const crop = cropById(bed.cropId);
  const season = seasonOfDay(state.day);
  const stage = growthStage(bed.progress);
  const reasons = [];
  if (bed.progress >= 1) {
    reasons.push({ ok: true, text: 'It is ripe! Harvest it with the Harvest tool.' });
  } else {
    reasons.push({ ok: !isThirsty(crop, bed.soil), text: isThirsty(crop, bed.soil) ? `Thirsty: soil is ${bed.soil.moisture}% moist, ${crop.name} wants more water.` : 'Watered enough for today.' });
    reasons.push({ ok: crop.season === season.id, text: crop.season === season.id ? `In season: ${crop.name} loves ${season.name}.` : `Out of season: ${crop.name} loves ${crop.season}, not ${season.name} — grows half speed.` });
    reasons.push({ ok: !bed.aphids, text: bed.aphids ? 'Aphids! Treat with compost to cure.' : 'No aphids.' });
    reasons.push({ ok: bed.soil.composted, text: bed.soil.composted ? 'Composted: rich soil, happy plant.' : 'Not composted yet: compost adds a growth boost.' });
    reasons.push({ ok: stage > 0, text: `Stage: ${['seed', 'sprout', 'growing', 'flowering', 'mature'][stage]} — needs ${crop.growDays} watered days to ripen.` });
  }
  return { cropName: crop.name, stage: ['seed', 'sprout', 'growing', 'flowering', 'mature'][stage], progress: bed.progress, reasons };
}

// --- The day cycle ---------------------------------------------------------

export function endDay(state, audio) {
  const rng = makeRng(hashSeed(`night-${state.seed}-${state.day}`));
  const season = seasonOfDay(state.day);
  const rained = state.weather === 'rainy';
  let grew = 0;
  let crowVisits = 0;
  let aphidBeds = 0;
  state.beds.forEach((bed) => {
    if (bed.sprinkler) waterSoil(bed.soil);
    if (rained) bed.soil.moisture = 100;
    if (bed.cropId) {
      const crop = cropById(bed.cropId);
      const wet = bed.soil.moisture >= 30;
      const factor = seasonGrowthFactor(crop, season.id) * (wet ? 1 : 0.25) * (bed.aphids ? 0 : 1);
      if (factor > 0 && bed.progress < 1) {
        bed.progress = Math.min(1, bed.progress + factor / crop.growDays);
        grew++;
      }
      if (bed.soil.moisture < 15 && bed.progress < 1) {
        bed.progress = Math.max(0.05, bed.progress - 0.05);
      }
    }
    drySoilOvernight(bed.soil, rained);
    if (bed.aphids) aphidBeds++;
  });
  // The crow may visit tonight; scarecrows near a bed keep it away.
  const scarecrowBeds = state.beds.map((b, i) => (b.scarecrow ? i : -1)).filter((i) => i >= 0);
  const crowPick = maybeSpawnCrow(rng, state.day, scarecrowBeds, state.beds);
  if (crowPick) {
    crowVisits = 1;
    crowPeck(state.beds[crowPick.bed]);
    state.crow = { active: true, bed: crowPick.bed, pecks: 1 };
    addMessage(state, `A crow pecked at bed ${crowPick.bed + 1} overnight! Click it to shoo.`);
    audio.crow();
  } else {
    state.crow = { active: false, bed: -1, pecks: 0 };
  }
  // Aphids may appear on growing beds.
  const aphidHits = maybeSpawnAphids(rng, state.beds);
  aphidHits.forEach((i) => { state.beds[i].aphids = true; });
  if (aphidHits.length > 0) addMessage(state, `Aphids found on ${aphidHits.length} bed(s)! Compost cures them.`);
  if (rained && state.tools.includes('rainbarrel')) state.water = state.waterMax;
  // Advance to the next day.
  const report = {
    day: state.day,
    weather: state.weather,
    grew,
    harvestedToday: state._harvestedToday || 0,
    earnedToday: state._earnedToday || 0,
    crowVisits,
    aphidBeds,
    nextSeason: seasonOfDay(state.day + 1).name,
    nextWeather: weatherForDay(state.day + 1, state.seed),
    nextOrder: orderForDay(state.day + 1, state.seed),
    coins: state.coins,
    totalHarvests: state.totalHarvests,
    score: state.score,
    newMedals: [],
  };
  state._harvestedToday = 0;
  state._earnedToday = 0;
  state.day++;
  state.daysPlayed++;
  state.weather = report.nextWeather;
  state.order = report.nextOrder;
  if (state.water < state.waterMax && state.weather === 'rainy') state.water = state.waterMax;
  report.newMedals = checkMedals(state);
  updateScore(state);
  audio.endDay();
  state.modal = { type: 'report', data: report };
  addMessage(state, `Day ${state.day} begins — ${report.nextSeason}, ${report.nextWeather}.`);
}

// --- Click + key handling ---------------------------------------------------

function handleClick(state, x, y, audio) {
  // A modal open: only its buttons answer.
  if (state.modal) {
    const m = state.modal;
    if (m.type === 'shop') {
      if (state._modalClose && hitRect(x, y, state._modalClose)) { state.modal = null; return; }
      for (const b of state._shopSeedButtons || []) {
        if (hitRect(x, y, b)) {
          if (state.coins < b.price) { addMessage(state, 'Not enough coins for that seed.'); audio.error(); return; }
          state.coins -= b.price;
          state.seeds[b.id] = (state.seeds[b.id] || 0) + 1;
          state.selectedSeed = b.id;
          state.selectedTool = 'plant';
          audio.coin();
          addMessage(state, `Bought 1 ${cropById(b.id).name} seed for ${b.price} coins.`);
          updateScore(state);
          return;
        }
      }
      for (const b of state._shopToolButtons || []) {
        if (hitRect(x, y, b)) {
          if (b.owned) { addMessage(state, 'You already own that.'); return; }
          if (state.coins < b.price) { addMessage(state, 'Not enough coins for that tool.'); audio.error(); return; }
          state.coins -= b.price;
          buyTool(state, b.id, audio);
          updateScore(state);
          return;
        }
      }
      return;
    }
    if (m.type === 'report') {
      if (state._reportButton && hitRect(x, y, state._reportButton)) state.modal = null;
      return;
    }
    // Diagnose / help / medals close on any click.
    state.modal = null;
    return;
  }
  // The crow is clickable wherever it sits.
  if (state.crow.active) {
    const r = bedRect(state.crow.bed);
    if (hitRect(x, y, { x: r.x + r.w - 80, y: r.y + 10, w: 80, h: 60 })) {
      state.crow.active = false;
      state.crowShooed++;
      audio.shoo();
      addMessage(state, 'Shooed the crow away! The garden is safe... for now.');
      checkMedals(state);
      return;
    }
  }
  // Top bar buttons.
  for (const b of state._topButtons || []) {
    if (hitRect(x, y, { x: b.x, y: 12, w: b.id === 'help' ? 48 : 62, h: 40 })) {
      if (b.id === 'mute') { state.muted = audio.toggleMute(); }
      else if (b.id === 'help') state.modal = { type: 'help', data: null };
      else if (b.id === 'medals') state.modal = { type: 'medals', data: null };
      return;
    }
  }
  // Right panel: tool belt, well, seeds, shop, end day.
  for (const b of state._toolButtons || []) {
    if (hitRect(x, y, b)) {
      if (b.locked) { addMessage(state, 'Buy the Sturdy Hoe in the Shop first.'); audio.error(); return; }
      state.selectedTool = b.id;
      audio.plant();
      return;
    }
  }
  if (state._wellButton && hitRect(x, y, state._wellButton)) {
    state.water = state.waterMax;
    audio.water();
    addMessage(state, 'Can refilled at the well — free, as always.');
    return;
  }
  for (const b of state._seedButtons || []) {
    if (hitRect(x, y, b)) {
      state.selectedSeed = b.id;
      state.selectedTool = 'plant';
      audio.plant();
      addMessage(state, `Selected ${cropById(b.id).name} seeds — click an empty bed to plant.`);
      return;
    }
  }
  if (state._shopButton && hitRect(x, y, state._shopButton)) { state.modal = { type: 'shop', data: null }; return; }
  if (state._endDayButton && hitRect(x, y, state._endDayButton)) { endDay(state, audio); return; }
  // The garden beds.
  const bedIndex = bedAtPoint(x, y);
  if (bedIndex >= 0) {
    useToolOnBed(state, bedIndex, audio);
  }
}

function buyTool(state, id, audio) {
  const passive = ['trowel', 'beehive', 'rainbarrel', 'mulch', 'goldcan', 'hoe'];
  if (passive.includes(id)) {
    state.tools.push(id);
    if (id === 'goldcan') state.waterMax = 20;
    if (id === 'mulch') state.beds.forEach((b) => { b.soil.mulched = true; });
    addMessage(state, `Bought ${SHOP_TOOLS.find((t) => t.id === id).name}!`);
  } else {
    // Consumables: one purchase gives a small stock.
    const stock = { compost: 3, fertilizer: 3, scarecrow: 2, sprinkler: 2 }[id] || 1;
    state.supplies[id] = (state.supplies[id] || 0) + stock;
    if (id === 'scarecrow' || id === 'sprinkler') state.tools.push(id);
    addMessage(state, `Bought ${SHOP_TOOLS.find((t) => t.id === id).name} (×${stock}). Use it from the tool belt.`);
  }
  audio.coin();
}

function handleKey(state, key, audio) {
  if (key === 'escape') { state.modal = null; return; }
  if (state.modal) return;
  const toolIndex = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].indexOf(key);
  if (toolIndex >= 0) {
    const tool = TOOL_ORDER[toolIndex];
    if (tool === 'hoe' && !state.tools.includes('hoe')) { addMessage(state, 'Buy the Sturdy Hoe in the Shop first.'); audio.error(); return; }
    state.selectedTool = tool;
    return;
  }
  if (key === 's') state.modal = { type: 'shop', data: null };
  else if (key === 'e') endDay(state, audio);
  else if (key === 'm') state.muted = audio.toggleMute();
  else if (key === 'h') state.modal = { type: 'help', data: null };
}

// --- Boot -------------------------------------------------------------------

export function startGame(canvas) {
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || '1', 10) || 1;
  const shot = params.get('shot');
  const state = newGame(seed);
  const audio = createAudio();
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas, {
    onClick: (x, y) => handleClick(state, x, y, audio),
    onKey: (key) => handleKey(state, key, audio),
  });

  // Screenshot mode: a fixed, deterministic garden, one frame, no clock.
  if (shot) {
    applyShot(state, shot, seed);
    drawGame(ctx, state, { mouseX: 640, mouseY: 300 }, 1200);
    document.title = 'Sunpetal Acres — ' + shot;
    window.__sunpetal = { state, audio };
    return { state, audio };
  }

  let last = performance.now();
  function frame(now) {
    const dt = now - last;
    last = now;
    // The crow pecks while it waits: a slow, visible threat.
    if (state.crow.active) {
      state.crow.pecks += dt / 9000;
      if (state.crow.pecks >= 1) {
        state.crow.pecks = 0;
        const bed = state.beds[state.crow.bed];
        if (bed.cropId && bed.progress > 0.05) {
          crowPeck(bed);
          addMessage(state, `The crow pecked your ${cropById(bed.cropId).name}! Shoo it!`);
        }
      }
    }
    drawGame(ctx, state, input, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__sunpetal = { state, audio };
  return { state, audio };
}

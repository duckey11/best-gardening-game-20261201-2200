// shots.js — deterministic screenshot scenes for ?shot=.
// Each mode builds the same garden from the same seed every time, so a
// screenshot taken today matches one taken tomorrow: start is the tidy
// opening garden, play is mid-game with crops at every stage and the
// watering can in hand, harvest is a busy harvest, end is the day report.
import { cropById } from './crops.js';
import { makeRng, hashSeed } from './random.js';
import { orderForDay } from './shop.js';
import { weatherForDay, seasonOfDay } from './seasons.js';

const STAGE_PROGRESS = [0.05, 0.3, 0.6, 0.85, 1.0];

function plantAt(state, bedIndex, cropId, stage) {
  const bed = state.beds[bedIndex];
  bed.cropId = cropId;
  bed.progress = STAGE_PROGRESS[stage];
  bed.soil.tilled = true;
  bed.soil.moisture = 45 + stage * 10;
}

export function applyShot(state, shot, seed) {
  const rng = makeRng(hashSeed('shot-' + shot + '-' + seed));
  // A clean slate: every bed tilled and empty.
  state.beds.forEach((b) => {
    b.cropId = null;
    b.progress = 0;
    b.aphids = false;
    b.scarecrow = false;
    b.sprinkler = false;
    b.soil.tilled = true;
    b.soil.moisture = 55;
    b.soil.mulched = false;
    b.soil.composted = false;
  });
  state.crow = { active: false, bed: -1, pecks: 0 };
  state.modal = null;
  state.selectedTool = 'water';
  state.water = state.waterMax;

  if (shot === 'start') {
    // The tidy opening garden: grandma's three starter beds at three
    // stages, the rest tilled and waiting, can full, seeds in the bag.
    plantAt(state, 0, 'sunpetal', 1);
    plantAt(state, 1, 'moonmelon', 2);
    plantAt(state, 4, 'goldcorn', 3);
    state.day = 1;
    state.coins = 40;
    state.weather = 'sunny';
    state.seeds = { sunpetal: 3, mintleaf: 2, starcarrot: 2 };
    state.harvest = {};
    state.totalHarvests = 0;
    state.messages = ['Welcome to Sunpetal Acres! Plant a seed, water it, harvest it.'];
  } else if (shot === 'play') {
    // Mid-game: every stage on show, a crow to shoo, the can in hand.
    const plan = [
      ['sunpetal', 1], ['mintleaf', 2], ['starcarrot', 3], ['moonmelon', 4],
      ['goldcorn', 2], ['emberberry', 3], ['rosepumpkin', 1], ['cloudbean', 4],
      ['acornut', 2], ['frostpea', 3], ['snowberry', 4], ['iceturnip', 1],
    ];
    plan.forEach(([cropId, stage], i) => plantAt(state, i, cropId, stage));
    state.beds[3].aphids = true;
    state.beds[7].scarecrow = true;
    state.beds[8].sprinkler = true;
    state.crow = { active: true, bed: 5, pecks: 0 };
    state.day = 6;
    state.coins = 128;
    state.weather = 'sunny';
    state.water = 7;
    state.seeds = { sunpetal: 2, moonmelon: 1, emberberry: 3, rosepumpkin: 1 };
    state.harvest = { mintleaf: 4, starcarrot: 2, goldcorn: 1 };
    state.totalHarvests = 7;
    state.tools = ['hoe', 'trowel'];
    state.supplies = { compost: 2, fertilizer: 1, scarecrow: 1, sprinkler: 0 };
    state.order = { neighbour: 'Mara', cropId: 'moonmelon', cropName: 'Moonmelon', amount: 3, bonus: 18, done: false };
    state.messages = ['The crow is back! Click it to shoo it away.', 'Moonmelon is ripe — harvest it!'];
  } else if (shot === 'harvest') {
    // A busy harvest: most beds ripe, baskets filling up.
    const ripe = ['sunpetal', 'moonmelon', 'goldcorn', 'emberberry', 'rosepumpkin', 'cloudbean', 'snowberry', 'starcarrot'];
    ripe.forEach((cropId, i) => plantAt(state, i, cropId, 4));
    plantAt(state, 8, 'acornut', 3);
    plantAt(state, 9, 'frostpea', 2);
    plantAt(state, 10, 'iceturnip', 3);
    plantAt(state, 11, 'mintleaf', 1);
    state.day = 9;
    state.coins = 214;
    state.weather = 'cloudy';
    state.selectedTool = 'harvest';
    state.seeds = { sunpetal: 1, goldcorn: 2 };
    state.harvest = { sunpetal: 6, moonmelon: 3, goldcorn: 5, emberberry: 2 };
    state.totalHarvests = 16;
    state.tools = ['hoe', 'trowel', 'beehive'];
    state.order = { neighbour: 'Bram', cropId: 'goldcorn', cropName: 'Goldcorn', amount: 2, bonus: 14, done: true };
    state.messages = ['A bumper harvest! Pick everything ripe.', 'Order complete! Bram pays +14 bonus coins.'];
  } else if (shot === 'end') {
    // The end-of-day report over a garden that grew overnight.
    const plan = [
      ['sunpetal', 2], ['mintleaf', 3], ['starcarrot', 4], ['moonmelon', 2],
      ['goldcorn', 4], ['emberberry', 2], ['rosepumpkin', 3], ['cloudbean', 1],
      ['acornut', 2], ['frostpea', 4], ['snowberry', 3], ['iceturnip', 2],
    ];
    plan.forEach(([cropId, stage], i) => plantAt(state, i, cropId, stage));
    // The report opens onto day 8, so the garden, calendar, weather and
    // order card all show day 8 while the report itself recalls day 7.
    const nextWeather = weatherForDay(8, seed);
    const nextOrder = orderForDay(8, seed);
    state.day = 8;
    state.coins = 186;
    state.weather = nextWeather;
    state.seeds = { mintleaf: 2, cloudbean: 1 };
    state.harvest = { sunpetal: 5, starcarrot: 3, goldcorn: 4 };
    state.totalHarvests = 12;
    state.tools = ['hoe', 'trowel'];
    state.order = nextOrder;
    state.modal = {
      type: 'report',
      data: {
        day: 7, weather: 'rainy', grew: 9, harvestedToday: 4, earnedToday: 61,
        crowVisits: 1, aphidBeds: 1,
        nextSeason: seasonOfDay(8).name, nextWeather,
        nextOrder,
        coins: 186, totalHarvests: 12, score: 198, newMedals: ['Busy Hands'],
      },
    };
    state.messages = [`Day 8 begins — ${seasonOfDay(8).name}, ${nextWeather}.`];
  }
  // Keep the score honest: coins + total harvests.
  state.score = state.coins + state.totalHarvests;
  // The calendar and order always match the shot's day.
  if (shot !== 'play' && shot !== 'harvest' && shot !== 'end') {
    state.order = orderForDay(state.day, seed);
  }
  return state;
}

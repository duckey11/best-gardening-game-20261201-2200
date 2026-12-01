// shop.js — the seed shop, the 9+ tools and upgrades, and the neighbours'
// daily orders. Coins are the game's one currency: seeds cost coins,
// harvests sell for coins, and orders pay bonus coins on top.
import { makeRng, pickFrom, rangeInt } from './random.js';
import { CROPS } from './crops.js';

// Every tool or upgrade you can buy with coins. `owned` tools are kept
// in the game state; buying one twice is refused.
export const SHOP_TOOLS = [
  { id: 'hoe', name: 'Sturdy Hoe', price: 15, blurb: 'Till a bed in one tap. (Beds start tilled.)' },
  { id: 'trowel', name: 'Lucky Trowel', price: 25, blurb: 'Planting sometimes drops a bonus seed.' },
  { id: 'compost', name: 'Compost Bag', price: 12, blurb: 'Cures aphids and feeds a bed (+growth).' },
  { id: 'scarecrow', name: 'Scarecrow', price: 30, blurb: 'Crows will not land near it.' },
  { id: 'sprinkler', name: 'Sprinkler', price: 45, blurb: 'Waters its own bed every morning.' },
  { id: 'goldcan', name: 'Golden Can', price: 60, blurb: 'Watering can holds twice as much water.' },
  { id: 'fertilizer', name: 'Fertilizer', price: 18, blurb: 'One tap: a plant jumps a full day ahead.' },
  { id: 'beehive', name: 'Beehive', price: 50, blurb: 'Bees raise every sale price by 2 coins.' },
  { id: 'rainbarrel', name: 'Rain Barrel', price: 35, blurb: 'Rain refills your can to the brim.' },
  { id: 'mulch', name: 'Mulch Pack', price: 20, blurb: 'Beds dry out much slower overnight.' },
];

export const NEIGHBOURS = ['Mara', 'Bram', 'Lila', 'Old Fen', 'Pip', 'Sable'];

// One order a day: a named neighbour wants N of one crop and pays a bonus.
export function orderForDay(day, seed) {
  const rng = makeRng(seed * 4243 + day * 31337);
  const neighbour = pickFrom(rng, NEIGHBOURS);
  const crop = pickFrom(rng, CROPS);
  const amount = rangeInt(rng, 2, 4);
  const bonus = amount * 4 + rangeInt(rng, 2, 8);
  return { neighbour, cropId: crop.id, cropName: crop.name, amount, bonus, done: false };
}

// Sell price of one harvested crop today: base price, daily market
// wobble, and the beehive bonus.
export function sellPriceOf(crop, day, seed, hasBeehive, marketMultiplier) {
  const base = Math.max(1, Math.round(crop.sellPrice * marketMultiplier));
  return base + (hasBeehive ? 2 : 0);
}

// The shop's seed list is just the crops, with their seed prices.
export function seedList() {
  return CROPS.map((c) => ({ id: c.id, name: c.name, price: c.seedPrice, season: c.season }));
}

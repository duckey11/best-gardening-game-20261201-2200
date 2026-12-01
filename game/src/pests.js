// pests.js — the stubborn crow and the aphids.
// The crow flies in, picks a bed with a growing crop and pecks its
// progress away. Click the crow to shoo it, or plant a scarecrow and it
// will not land nearby. Aphids quietly stop a plant growing until you
// treat the bed with compost.
import { makeRng, chance, rangeInt } from './random.js';

export function newCrow() {
  return { active: false, bed: -1, x: 0, y: 0, pecks: 0, timer: 0 };
}

// Each day there is a chance a crow visits. Scarecrows shrink the odds.
export function maybeSpawnCrow(rng, day, scarecrowBeds, beds) {
  if (chance(rng, 0.35)) return null;
  const candidates = beds
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.cropId && b.progress > 0.1 && b.progress < 1);
  if (candidates.length === 0) return null;
  const safe = candidates.filter(({ i }) => !nearScarecrow(i, scarecrowBeds));
  const pool = safe.length > 0 ? safe : candidates;
  const pick = pool[rangeInt(rng, 0, pool.length - 1)];
  return { bed: pick.i, pecks: 0 };
}

export function nearScarecrow(bedIndex, scarecrowBeds) {
  const col = bedIndex % 4;
  const row = Math.floor(bedIndex / 4);
  return scarecrowBeds.some((s) => {
    const sc = s % 4;
    const sr = Math.floor(s / 4);
    return Math.abs(sc - col) <= 1 && Math.abs(sr - row) <= 1;
  });
}

// One peck eats a chunk of the crop's growth.
export function crowPeck(bed) {
  bed.progress = Math.max(0.05, bed.progress - 0.18);
}

// Aphids: a small daily chance per growing bed; an infested plant does
// not grow until compost cures it.
export function maybeSpawnAphids(rng, beds) {
  const hit = [];
  beds.forEach((b, i) => {
    if (b.cropId && b.progress > 0.05 && b.progress < 1 && !b.aphids && chance(rng, 0.12)) {
      hit.push(i);
    }
  });
  return hit;
}

export function cureAphids(bed) {
  bed.aphids = false;
  bed.progress = Math.min(1, bed.progress + 0.1);
}

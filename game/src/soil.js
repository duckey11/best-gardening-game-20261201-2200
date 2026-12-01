// soil.js — one bed's soil and water.
// Moisture is a number 0..100 that carries between days: water today,
// and the bed is still damp tomorrow. Dry soil stalls growth and can
// wilt a crop; wet soil is what makes a plant grow overnight.
export const SOIL_DRY = 0;
export const SOIL_DAMP = 1;
export const SOIL_WET = 2;

export function newSoil() {
  return { moisture: 35, tilled: true, mulched: false, composted: false };
}

export function soilBand(moisture) {
  if (moisture >= 60) return SOIL_WET;
  if (moisture >= 30) return SOIL_DAMP;
  return SOIL_DRY;
}

export function soilBandName(moisture) {
  const band = soilBand(moisture);
  if (band === SOIL_WET) return 'wet';
  if (band === SOIL_DAMP) return 'damp';
  return 'dry';
}

// One watering-can pour adds this much moisture.
export const WATER_POUR = 34;

export function waterSoil(soil) {
  soil.moisture = Math.min(100, soil.moisture + WATER_POUR);
}

// Overnight drying: mulch slows it, rain skips it entirely.
export function drySoilOvernight(soil, rained) {
  if (rained) return;
  const loss = soil.mulched ? 18 : 32;
  soil.moisture = Math.max(0, soil.moisture - loss);
}

// A crop is thirsty when its bed is drier than its water need allows.
export function isThirsty(crop, soil) {
  const need = crop.waterNeed * 22;
  return soil.moisture < need;
}

// crops.js — the 12 original crops of Sunpetal Acres.
// Each crop carries its own schedule, thirst, price and favourite season,
// so the real choice is always "what do I plant now, and what does the
// season reward?" Growth stages (shared by every crop):
//   0 seed · 1 sprout · 2 growing · 3 flowering · 4 mature (ready to pick)
export const GROWTH_STAGES = ['seed', 'sprout', 'growing', 'flowering', 'mature'];

export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', season: 'spring',
    growDays: 3, waterNeed: 2, seedPrice: 4, sellPrice: 12,
    blurb: 'A golden flower that opens at dawn.',
    petal: '#ffd23f', core: '#ff9f1c', leaf: '#3fa34d',
  },
  {
    id: 'mintleaf', name: 'Mintleaf', season: 'spring',
    growDays: 2, waterNeed: 1, seedPrice: 3, sellPrice: 8,
    blurb: 'Cool leaves, quick to grow, quick to sell.',
    petal: '#7ee081', core: '#2e933c', leaf: '#2e933c',
  },
  {
    id: 'starcarrot', name: 'Starcarrot', season: 'spring',
    growDays: 4, waterNeed: 2, seedPrice: 5, sellPrice: 15,
    blurb: 'Orange roots shaped like tiny stars.',
    petal: '#ff7b00', core: '#ffd23f', leaf: '#4c956c',
  },
  {
    id: 'moonmelon', name: 'Moonmelon', season: 'summer',
    growDays: 5, waterNeed: 3, seedPrice: 8, sellPrice: 26,
    blurb: 'Pale melons that ripen under the summer moon.',
    petal: '#c8f7c5', core: '#7ec850', leaf: '#2f6b2f',
  },
  {
    id: 'goldcorn', name: 'Goldcorn', season: 'summer',
    growDays: 4, waterNeed: 2, seedPrice: 6, sellPrice: 18,
    blurb: 'Tall stalks, heavy golden cobs.',
    petal: '#ffe066', core: '#f4a900', leaf: '#5aa469',
  },
  {
    id: 'emberberry', name: 'Emberberry', season: 'summer',
    growDays: 3, waterNeed: 2, seedPrice: 7, sellPrice: 20,
    blurb: 'Berries that glow like banked embers.',
    petal: '#ff4d6d', core: '#c9184a', leaf: '#386641',
  },
  {
    id: 'rosepumpkin', name: 'Rosepumpkin', season: 'autumn',
    growDays: 6, waterNeed: 2, seedPrice: 9, sellPrice: 30,
    blurb: 'A blushing pumpkin, the autumn showpiece.',
    petal: '#ff8fa3', core: '#e85d04', leaf: '#6a994e',
  },
  {
    id: 'cloudbean', name: 'Cloudbean', season: 'autumn',
    growDays: 3, waterNeed: 1, seedPrice: 4, sellPrice: 11,
    blurb: 'Fluffy white pods on a climbing vine.',
    petal: '#f8f9fa', core: '#adb5bd', leaf: '#588157',
  },
  {
    id: 'acornut', name: 'Acornut', season: 'autumn',
    growDays: 5, waterNeed: 1, seedPrice: 6, sellPrice: 17,
    blurb: 'Crunchy nuts from a very small oak.',
    petal: '#b08968', core: '#7f4f24', leaf: '#606c38',
  },
  {
    id: 'frostpea', name: 'Frostpea', season: 'winter',
    growDays: 4, waterNeed: 1, seedPrice: 5, sellPrice: 16,
    blurb: 'Sweet peas that laugh at the frost.',
    petal: '#a8dadc', core: '#457b9d', leaf: '#2a9d8f',
  },
  {
    id: 'snowberry', name: 'Snowberry', season: 'winter',
    growDays: 3, waterNeed: 1, seedPrice: 6, sellPrice: 19,
    blurb: 'White berries, bright against the snow.',
    petal: '#ffffff', core: '#e0aaff', leaf: '#4361ee',
  },
  {
    id: 'iceturnip', name: 'Iceturnip', season: 'winter',
    growDays: 5, waterNeed: 2, seedPrice: 7, sellPrice: 22,
    blurb: 'A crisp turnip with a heart of ice.',
    petal: '#caf0f8', core: '#90e0ef', leaf: '#0077b6',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Stage of a crop from its 0..1 growth progress.
export function growthStage(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.75) return 3;
  if (progress >= 0.45) return 2;
  if (progress >= 0.15) return 1;
  return 0;
}

// How fast a crop grows on a given day: 1.0 in its favourite season,
// 0.5 out of season (it sulks), 0 when it is wilting from thirst.
export function seasonGrowthFactor(crop, seasonName) {
  return crop.season === seasonName ? 1 : 0.5;
}

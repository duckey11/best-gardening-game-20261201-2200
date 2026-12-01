// render.js — every pixel of Sunpetal Acres, drawn on one canvas.
// Layout (1280x720): top bar with coins + season calendar, the 4x3
// garden beds as the hero, a right panel with tools, seed and harvest
// inventories and the neighbour's order, and a bottom message bar.
// The watering can is drawn at the mouse when the water tool is armed.
import { cropById, growthStage, GROWTH_STAGES } from './crops.js';
import { seasonOfDay, dayInSeason, SEASONS } from './seasons.js';
import { soilBandName } from './soil.js';
import { hitRect } from './input.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  garden: { x: 16, y: 76, w: 848, h: 540 },
  bedW: 200, bedH: 164, bedGapX: 16, bedGapY: 16,
  rightPanel: { x: 888, y: 76, w: 376, h: 540 },
  bottomBar: { x: 0, y: 628, w: 1280, h: 92 },
};

export function bedRect(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return {
    x: LAYOUT.garden.x + col * (LAYOUT.bedW + LAYOUT.bedGapX),
    y: LAYOUT.garden.y + row * (LAYOUT.bedH + LAYOUT.bedGapY),
    w: LAYOUT.bedW,
    h: LAYOUT.bedH,
  };
}

export function bedAtPoint(x, y) {
  for (let i = 0; i < 12; i++) {
    if (hitRect(x, y, bedRect(i))) return i;
  }
  return -1;
}

// How each crop looks when mature: flower, fruit, cob, root, berry, pod.
const SHAPES = {
  sunpetal: 'flower', mintleaf: 'leafy', starcarrot: 'root',
  moonmelon: 'fruit', goldcorn: 'cob', emberberry: 'berry',
  rosepumpkin: 'fruit', cloudbean: 'pod', acornut: 'berry',
  frostpea: 'pod', snowberry: 'berry', iceturnip: 'root',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 2.4, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlower(ctx, x, y, r, petalColor, coreColor) {
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlant(ctx, crop, stage, progress, cx, baseY, size, time, aphids) {
  const sway = Math.sin(time / 500 + cx) * 2;
  ctx.save();
  ctx.translate(sway, 0);
  if (stage === 0) {
    // Seeds: three dots tucked in the soil.
    ctx.fillStyle = '#5b3a1e';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(cx + i * 12, baseY - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two bright leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 16);
    ctx.stroke();
    drawLeaf(ctx, cx, baseY - 14, 14, -0.7, crop.leaf);
    drawLeaf(ctx, cx, baseY - 14, 14, 0.7, crop.leaf);
  } else {
    const h = size * (0.45 + stage * 0.18);
    const topY = baseY - h;
    // Stem.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 4, baseY - h / 2, cx, topY);
    ctx.stroke();
    drawLeaf(ctx, cx, baseY - h * 0.45, 18, -0.8, crop.leaf);
    drawLeaf(ctx, cx, baseY - h * 0.65, 16, 0.8, crop.leaf);
    if (stage === 2) {
      drawLeaf(ctx, cx, topY + 8, 14, -0.4, crop.leaf);
    } else if (stage === 3) {
      drawFlower(ctx, cx, topY, 13, crop.petal, crop.core);
    } else {
      const shape = SHAPES[crop.id] || 'flower';
      if (shape === 'flower') {
        drawFlower(ctx, cx, topY, 20, crop.petal, crop.core);
        drawFlower(ctx, cx - 22, topY + 14, 12, crop.petal, crop.core);
        drawFlower(ctx, cx + 22, topY + 14, 12, crop.petal, crop.core);
      } else if (shape === 'fruit') {
        ctx.fillStyle = crop.core;
        ctx.beginPath();
        ctx.ellipse(cx, topY + 6, 26, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.petal;
        ctx.beginPath();
        ctx.ellipse(cx - 7, topY - 2, 8, 6, -0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (shape === 'cob') {
        ctx.fillStyle = crop.petal;
        ctx.beginPath();
        ctx.ellipse(cx, topY + 4, 11, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.core;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 2; c++) {
            ctx.beginPath();
            ctx.arc(cx - 4 + c * 8, topY - 12 + r * 14, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (shape === 'root') {
        ctx.fillStyle = crop.petal;
        ctx.beginPath();
        ctx.moveTo(cx - 10, topY + 2);
        ctx.lineTo(cx + 10, topY + 2);
        ctx.lineTo(cx, topY + 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = crop.core;
        ctx.beginPath();
        ctx.arc(cx, topY - 2, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (shape === 'berry') {
        ctx.fillStyle = crop.petal;
        const spots = [[-12, 0], [0, -8], [12, 0], [-6, 10], [7, 10]];
        for (const [dx, dy] of spots) {
          ctx.beginPath();
          ctx.arc(cx + dx, topY + dy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - 13, topY - 2, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (shape === 'pod') {
        ctx.fillStyle = crop.petal;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.ellipse(cx + i * 14, topY + 6, 6, 16, i * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // leafy: a bushy herb crown.
        ctx.fillStyle = crop.petal;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 14, topY + 8 + Math.sin(a) * 8, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  if (aphids) {
    ctx.fillStyle = '#1d3557';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(cx - 14 + i * 7, baseY - 34 - (i % 2) * 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBed(ctx, state, index, time) {
  const bed = state.beds[index];
  const r = bedRect(index);
  // Soil colour follows moisture: dry is pale, wet is dark.
  const moisture = bed.soil.moisture;
  const soilColor = moisture >= 60 ? '#4e2f1d' : moisture >= 30 ? '#6b4226' : '#8a5a3b';
  ctx.fillStyle = bed.soil.tilled ? soilColor : '#9c9c7a';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y);
    ctx.stroke();
  }
  if (bed.soil.mulched) {
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 4;
    roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
    ctx.stroke();
  }
  if (!bed.soil.tilled) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UNTILLED — hoe me!', r.x + r.w / 2, r.y + r.h / 2);
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 26;
  if (bed.cropId) {
    const crop = cropById(bed.cropId);
    const stage = growthStage(bed.progress);
    drawPlant(ctx, crop, stage, bed.progress, cx, baseY, 90, time, bed.aphids);
    // Stage label + progress bar. The pill grows to fit long crop names;
    // a ripe bed says just its name, the gold READY! pill says the rest.
    const stageText = stage === 4 ? crop.name : `${crop.name} · ${GROWTH_STAGES[stage]}`;
    ctx.font = 'bold 12px sans-serif';
    let labelW = ctx.measureText(stageText).width + 12;
    if (labelW > 132) {
      ctx.font = 'bold 11px sans-serif';
      labelW = ctx.measureText(stageText).width + 12;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, r.x + 8, r.y + 8, Math.min(labelW, r.w - 16), 20, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(stageText, r.x + 14, r.y + 22);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(r.x + 8, r.y + r.h - 16, r.w - 16, 6);
    ctx.fillStyle = stage === 4 ? '#ffd23f' : '#8ac926';
    ctx.fillRect(r.x + 8, r.y + r.h - 16, (r.w - 16) * bed.progress, 6);
    if (stage === 4) {
      ctx.fillStyle = '#ffd23f';
      roundRect(ctx, r.x + r.w - 66, r.y + 8, 58, 20, 8);
      ctx.fill();
      ctx.fillStyle = '#3a2e00';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('READY!', r.x + r.w - 37, r.y + 22);
    }
    if (bed.aphids) {
      ctx.fillStyle = '#ff5964';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('APHIDS!', r.x + r.w - 10, r.y + 22);
    }
  } else if (bed.soil.tilled) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', cx, r.y + r.h / 2);
  }
  // Moisture tag.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, r.x + r.w - 62, r.y + r.h - 34, 54, 16, 6);
  ctx.fill();
  ctx.fillStyle = moisture >= 60 ? '#90e0ef' : moisture >= 30 ? '#e9c46a' : '#ff8fa3';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(soilBandName(moisture), r.x + r.w - 35, r.y + r.h - 22);
  // Scarecrow / sprinkler markers.
  if (bed.scarecrow) {
    // Mini scarecrow: crossed sticks and a straw hat.
    const sx = r.x + 16, sy = r.y + r.h - 52;
    ctx.strokeStyle = '#7f4f24';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - 9, sy + 7); ctx.lineTo(sx + 9, sy + 7); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(sx, sy - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e85d04';
    ctx.fillRect(sx - 8, sy - 11, 16, 4);
  }
  if (bed.sprinkler) {
    // Sprinkler: three blue drops.
    ctx.fillStyle = '#219ebc';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(r.x + 14 + i * 9, r.y + r.h - 44, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The crow, perched and pecking.
  if (state.crow.active && state.crow.bed === index) {
    const bob = Math.sin(time / 180) * 3;
    const crowX = r.x + r.w - 44;
    const crowY = r.y + 44 + bob;
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath();
    ctx.ellipse(crowX, crowY, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(crowX + 12, crowY - 10, 8, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(crowX + 18, crowY - 12);
    ctx.lineTo(crowX + 28, crowY - 8);
    ctx.lineTo(crowX + 18, crowY - 6);
    ctx.closePath();
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(crowX + 14, crowY - 12, 2, 0, Math.PI * 2);
    ctx.fill();
    // Tail feathers.
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(crowX - 14, crowY + 4);
    ctx.lineTo(crowX - 26, crowY + 12);
    ctx.stroke();
    ctx.fillStyle = '#ff5964';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CROW! click to shoo', crowX - 10, crowY + 34);
  }
}

function drawTopBar(ctx, state) {
  const season = seasonOfDay(state.day);
  ctx.fillStyle = '#2d6a4f';
  ctx.fillRect(0, 0, VIEW_W, LAYOUT.topBar.h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  drawFlower(ctx, 28, 26, 11, '#ffd23f', '#ff9f1c');
  ctx.fillText('Sunpetal Acres', 48, 28);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#d8f3dc';
  ctx.fillText('12 crops · 4 seasons · 9 tools · 1 stubborn crow', 16, 48);
  // Coins + score.
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, 330, 12, 150, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#3a2e00';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`${state.coins} coins`, 344, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Score ${state.score}`, 496, 38);
  // Season calendar strip: 28 cells, one per day of the year.
  const calX = 640;
  const calY = 12;
  const cellW = 14;
  const cellH = 20;
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${state.day} · ${season.name} ${dayInSeason(state.day)}/7`, calX, calY + 10);
  for (let d = 1; d <= 28; d++) {
    const s = SEASONS[Math.floor((d - 1) / 7)];
    const x = calX + (d - 1) * cellW;
    ctx.fillStyle = s.color;
    ctx.fillRect(x, calY + 14, cellW - 2, cellH);
    if (d === state.day) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 1, calY + 13, cellW, cellH + 2);
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px sans-serif';
  ctx.fillText(state.weather === 'rainy' ? 'Rain — free watering!' : state.weather === 'cloudy' ? 'Cloudy' : 'Sunny', calX, calY + 52);
  // Buttons: medals, mute, help.
  const buttons = [
    { id: 'medals', label: `Medals ${Object.keys(state.medals).length}/7`, x: 1070 },
    { id: 'mute', label: state.muted ? 'Muted' : 'Sound on', x: 1140 },
    { id: 'help', label: '? Help', x: 1224 },
  ];
  for (const b of buttons) {
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, b.x, 12, b.id === 'help' ? 48 : 62, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + (b.id === 'help' ? 24 : 31), 37);
  }
  state._topButtons = buttons;
}

function drawRightPanel(ctx, state) {
  const p = LAYOUT.rightPanel;
  ctx.fillStyle = '#f4f1de';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tools  (keys 1-9)', p.x + 12, p.y + 22);
  // Tool belt: 3 x 3 grid.
  const tools = [
    { id: 'water', label: 'Water', key: '1' },
    { id: 'plant', label: 'Plant', key: '2' },
    { id: 'harvest', label: 'Harvest', key: '3' },
    { id: 'hoe', label: 'Hoe', key: '4' },
    { id: 'compost', label: 'Compost', key: '5' },
    { id: 'fertilizer', label: 'Fertilizer', key: '6' },
    { id: 'scarecrow', label: 'Scarecrow', key: '7' },
    { id: 'sprinkler', label: 'Sprinkler', key: '8' },
    { id: 'diagnose', label: 'Diagnose', key: '9' },
  ];
  state._toolButtons = [];
  tools.forEach((t, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = p.x + 12 + col * 122;
    const by = p.y + 32 + row * 40;
    const rect = { x: bx, y: by, w: 114, h: 34 };
    const active = state.selectedTool === t.id;
    const locked = t.id === 'hoe' && !state.tools.includes('hoe');
    ctx.fillStyle = active ? '#2d6a4f' : locked ? '#cccccc' : '#ffffff';
    roundRect(ctx, bx, by, 114, 34, 8);
    ctx.fill();
    ctx.strokeStyle = '#2d6a4f';
    ctx.lineWidth = 1;
    roundRect(ctx, bx, by, 114, 34, 8);
    ctx.stroke();
    ctx.fillStyle = active ? '#ffffff' : '#333333';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${t.key} ${t.label}`, bx + 57, by + 21);
    state._toolButtons.push({ ...rect, id: t.id, locked });
  });
  // Water meter + well refill.
  const wy = p.y + 164;
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Water can: ${state.water}/${state.waterMax}`, p.x + 12, wy);
  ctx.fillStyle = '#dbeafe';
  ctx.fillRect(p.x + 150, wy - 11, 150, 12);
  ctx.fillStyle = '#219ebc';
  ctx.fillRect(p.x + 150, wy - 11, 150 * (state.water / state.waterMax), 12);
  ctx.fillStyle = '#219ebc';
  roundRect(ctx, p.x + 308, wy - 14, 56, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Well', p.x + 336, wy);
  state._wellButton = { x: p.x + 308, y: wy - 14, w: 56, h: 20 };
  // Seed inventory.
  const sy = p.y + 196;
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Seed inventory — click to plant', p.x + 12, sy);
  state._seedButtons = [];
  const seedEntries = Object.entries(state.seeds).filter(([, n]) => n > 0);
  if (seedEntries.length === 0) {
    ctx.fillStyle = '#666666';
    ctx.font = '12px sans-serif';
    ctx.fillText('No seeds! Buy some in the Shop (S).', p.x + 12, sy + 22);
  }
  seedEntries.forEach(([id, n], i) => {
    const crop = cropById(id);
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = p.x + 12 + col * 122;
    const by = sy + 10 + row * 30;
    const rect = { x: bx, y: by, w: 114, h: 26 };
    const active = state.selectedTool === 'plant' && state.selectedSeed === id;
    ctx.fillStyle = active ? '#e85d04' : '#ffffff';
    roundRect(ctx, bx, by, 114, 26, 7);
    ctx.fill();
    ctx.strokeStyle = crop.petal;
    ctx.lineWidth = 2;
    roundRect(ctx, bx, by, 114, 26, 7);
    ctx.stroke();
    ctx.fillStyle = active ? '#ffffff' : '#333333';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${crop.name} ×${n}`, bx + 57, by + 17);
    state._seedButtons.push({ ...rect, id });
  });
  // Harvest inventory.
  const hy = p.y + 330;
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Harvest — ${state.totalHarvests} picked total`, p.x + 12, hy);
  const harvestEntries = Object.entries(state.harvest).filter(([, n]) => n > 0);
  if (harvestEntries.length === 0) {
    ctx.fillStyle = '#666666';
    ctx.font = '12px sans-serif';
    ctx.fillText('Nothing harvested yet.', p.x + 12, hy + 22);
  } else {
    const line = harvestEntries.slice(0, 4).map(([id, n]) => `${cropById(id).name} ×${n}`).join('  ');
    ctx.fillStyle = '#333333';
    ctx.font = '13px sans-serif';
    ctx.fillText(line, p.x + 12, hy + 22);
    if (harvestEntries.length > 4) {
      ctx.fillText(`+ ${harvestEntries.length - 4} more kinds…`, p.x + 12, hy + 42);
    }
  }
  // Neighbour order.
  const oy = p.y + 386;
  ctx.fillStyle = '#fff3b0';
  roundRect(ctx, p.x + 12, oy, p.w - 24, 62, 10);
  ctx.fill();
  ctx.fillStyle = '#3a2e00';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Order: ${state.order.neighbour} wants ${state.order.amount}x ${state.order.cropName}`, p.x + 22, oy + 20);
  ctx.font = '12px sans-serif';
  const have = state.harvest[state.order.cropId] || 0;
  ctx.fillText(
    state.order.done ? `Done! +${state.order.bonus} coins earned.` : `You have ${have}/${state.order.amount} — bonus +${state.order.bonus} coins`,
    p.x + 22, oy + 42,
  );
  // Shop + End Day buttons.
  const by = p.y + 462;
  ctx.fillStyle = '#e85d04';
  roundRect(ctx, p.x + 12, by, 168, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Shop (S)', p.x + 96, by + 29);
  state._shopButton = { x: p.x + 12, y: by, w: 168, h: 46 };
  ctx.fillStyle = '#2d6a4f';
  roundRect(ctx, p.x + 196, by, 168, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('End Day (E)', p.x + 280, by + 29);
  state._endDayButton = { x: p.x + 196, y: by, w: 168, h: 46 };
}

function drawBottomBar(ctx, state) {
  const b = LAYOUT.bottomBar;
  ctx.fillStyle = '#283618';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#fefae0';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  const toolHint = {
    water: 'Watering can: click a bed to pour. Refill free at the well.',
    plant: `Planting ${state.selectedSeed ? cropById(state.selectedSeed).name : '—'}: click an empty tilled bed.`,
    harvest: 'Harvest: click a READY plant to pick it.',
    hoe: 'Hoe: click an untilled bed to till it.',
    compost: 'Compost: click a bed to cure aphids and feed it.',
    fertilizer: 'Fertilizer: click a plant to jump it a day ahead.',
    scarecrow: 'Scarecrow: click a bed to guard it from crows.',
    sprinkler: 'Sprinkler: click a bed — it waters itself every morning.',
    diagnose: 'Diagnose: click a plant to learn why it is not growing.',
  }[state.selectedTool] || '';
  ctx.fillText(toolHint, 16, b.y + 24);
  ctx.fillStyle = '#d8f3dc';
  ctx.font = '13px sans-serif';
  const last = state.messages.slice(-2);
  last.forEach((m, i) => ctx.fillText(m, 16, b.y + 48 + i * 20));
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Day ${state.day}/28 · Year ${Math.floor((state.day - 1) / 28) + 1}`, VIEW_W - 16, b.y + 24);
  ctx.fillStyle = '#d8f3dc';
  ctx.font = '12px sans-serif';
  ctx.fillText('Keys: 1-9 tools · S shop · E end day · M mute · H help', VIEW_W - 16, b.y + 48);
}

function drawWateringCanCursor(ctx, state, input, time) {
  if (state.selectedTool !== 'water') {
    // A small pointer ring for other tools.
    ctx.strokeStyle = '#2d6a4f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(input.mouseX, input.mouseY, 10, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  const x = input.mouseX;
  const y = input.mouseY;
  const tilt = Math.sin(time / 300) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // Can body.
  ctx.fillStyle = '#219ebc';
  roundRect(ctx, -16, -10, 30, 22, 6);
  ctx.fill();
  // Spout.
  ctx.strokeStyle = '#219ebc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(30, -14);
  ctx.stroke();
  // Handle.
  ctx.strokeStyle = '#1565a0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-16, 1, 9, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();
  // Water drops falling from the spout.
  ctx.fillStyle = '#90e0ef';
  for (let i = 0; i < 3; i++) {
    const dy = ((time / 12 + i * 12) % 36);
    ctx.beginPath();
    ctx.arc(30 + i * 2, -14 + dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#1565a0';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Water ${state.water}/${state.waterMax}`, x + 12, y + 26);
}

// --- Modals ---------------------------------------------------------------

function modalBackdrop(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawShopModal(ctx, state) {
  modalBackdrop(ctx);
  const x = 140, y = 60, w = 1000, h = 600;
  ctx.fillStyle = '#fefae0';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Seed & Tool Shop', x + 24, y + 40);
  ctx.fillStyle = '#333333';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Your coins: ${state.coins}`, x + 700, y + 40);
  // Seeds column.
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Seeds', x + 24, y + 76);
  state._shopSeedButtons = [];
  const crops = state._allCrops;
  crops.forEach((crop, i) => {
    const ry = y + 88 + i * 38;
    const owned = state.seeds[crop.id] || 0;
    ctx.fillStyle = '#333333';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name} (${crop.season}) — own ${owned}`, x + 24, ry + 16);
    ctx.fillStyle = '#e85d04';
    roundRect(ctx, x + 330, ry, 90, 26, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Buy ${crop.seedPrice}c`, x + 375, ry + 18);
    state._shopSeedButtons.push({ x: x + 330, y: ry, w: 90, h: 26, id: crop.id, price: crop.seedPrice });
  });
  // Tools column.
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tools & upgrades', x + 470, y + 76);
  state._shopToolButtons = [];
  state._shopTools.forEach((tool, i) => {
    const ry = y + 88 + i * 44;
    const owned = state.tools.includes(tool.id) || (state.supplies[tool.id] || 0) > 0;
    ctx.fillStyle = '#333333';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(tool.name, x + 470, ry + 12);
    ctx.fillStyle = '#666666';
    ctx.font = '12px sans-serif';
    ctx.fillText(tool.blurb, x + 470, ry + 28);
    const label = owned ? 'Owned' : `Buy ${tool.price}c`;
    ctx.fillStyle = owned ? '#999999' : '#2d6a4f';
    roundRect(ctx, x + 880, ry, 90, 26, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 925, ry + 18);
    state._shopToolButtons.push({ x: x + 880, y: ry, w: 90, h: 26, id: tool.id, price: tool.price, owned });
  });
  ctx.fillStyle = '#666666';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a Buy button, or press S / Esc to close.', x + w / 2, y + h - 18);
  state._modalClose = { x: x + w - 46, y: y + 10, w: 34, h: 34 };
  ctx.fillStyle = '#ff5964';
  roundRect(ctx, state._modalClose.x, state._modalClose.y, 34, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('✕', x + w - 29, y + 34);
}

function drawDiagnoseModal(ctx, state) {
  const d = state.modal.data;
  modalBackdrop(ctx);
  const x = 390, y = 200, w = 500, h = 300;
  ctx.fillStyle = '#fefae0';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Why is it not growing?`, x + 24, y + 40);
  ctx.fillStyle = '#333333';
  ctx.font = '15px sans-serif';
  ctx.fillText(`${d.cropName} — ${d.stage} (${Math.round(d.progress * 100)}% grown)`, x + 24, y + 72);
  d.reasons.forEach((r, i) => {
    ctx.fillStyle = r.ok ? '#2d6a4f' : '#c9184a';
    ctx.font = (r.ok ? '' : 'bold ') + '14px sans-serif';
    ctx.fillText((r.ok ? '✓ ' : '✗ ') + r.text, x + 24, y + 106 + i * 28);
  });
  ctx.fillStyle = '#666666';
  ctx.font = '13px sans-serif';
  ctx.fillText('Click anywhere or press Esc to close.', x + 24, y + h - 20);
}

function drawReportModal(ctx, state) {
  const rep = state.modal.data;
  modalBackdrop(ctx);
  const x = 340, y = 130, w = 600, h = 420;
  ctx.fillStyle = '#fefae0';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Night ${rep.day} — Day Report`, x + 24, y + 44);
  ctx.fillStyle = '#333333';
  ctx.font = '15px sans-serif';
  const lines = [
    `Weather was: ${rep.weather}.`,
    `Plants grew: ${rep.grew} bed${rep.grew === 1 ? '' : 's'} watered by you or the rain.`,
    `Harvested today: ${rep.harvestedToday} crop${rep.harvestedToday === 1 ? '' : 's'} (+${rep.earnedToday} coins).`,
    `Crow visits: ${rep.crowVisits}. Aphid beds: ${rep.aphidBeds}.`,
    `Tomorrow: Day ${rep.day + 1} — ${rep.nextSeason} · ${rep.nextWeather}.`,
    `New order: ${rep.nextOrder.neighbour} wants ${rep.nextOrder.amount}× ${rep.nextOrder.cropName} (+${rep.nextOrder.bonus} coins).`,
    `Coins: ${rep.coins} · Total harvests: ${rep.totalHarvests} · Score: ${rep.score}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 24, y + 84 + i * 30));
  if (rep.newMedals.length > 0) {
    ctx.fillStyle = '#e85d04';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`New medal: ${rep.newMedals.join(', ')}`, x + 24, y + 84 + lines.length * 30);
  }
  ctx.fillStyle = '#2d6a4f';
  roundRect(ctx, x + w / 2 - 90, y + h - 64, 180, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Start Day ' + (rep.day + 1), x + w / 2, y + h - 36);
  state._reportButton = { x: x + w / 2 - 90, y: y + h - 64, w: 180, h: 44 };
}

function drawHelpModal(ctx, state) {
  modalBackdrop(ctx);
  const x = 340, y = 110, w = 600, h = 480;
  ctx.fillStyle = '#fefae0';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('How to play Sunpetal Acres', x + 24, y + 44);
  ctx.fillStyle = '#333333';
  ctx.font = '14px sans-serif';
  const lines = [
    '1. Pick a seed from your inventory, then click an empty bed to plant it.',
    '2. Water it! Dry soil stalls growth. Refill your can at the well.',
    '3. Rain waters everything for free. Sprinklers water their bed daily.',
    '4. Plants grow overnight. Harvest READY plants, then sell them in the Shop.',
    '5. Each crop loves one season: out of season it grows half as fast.',
    '6. Fill the neighbour’s daily order for bonus coins.',
    '7. Shoo the crow by clicking it. Cure aphids with compost.',
    '8. Buy tools in the Shop: hoe, scarecrow, beehive, golden can and more.',
    '',
    'Keys: 1-9 tools · S shop · E end day · M mute · Esc close.',
    'Score = coins + harvests. Medals for first harvest, 100 harvests,',
    'a full garden, 5 shooed crows, 500 coins and a full year (28 days).',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 24, y + 84 + i * 26));
  ctx.fillStyle = '#666666';
  ctx.font = '13px sans-serif';
  ctx.fillText('Click anywhere or press Esc to close.', x + 24, y + h - 20);
}

function drawMedalsModal(ctx, state) {
  modalBackdrop(ctx);
  const x = 390, y = 150, w = 500, h = 400;
  ctx.fillStyle = '#fefae0';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Medals', x + 24, y + 42);
  ctx.fillStyle = '#333333';
  ctx.font = '14px sans-serif';
  state._medalList.forEach((m, i) => {
    const earned = !!state.medals[m.id];
    ctx.fillStyle = earned ? '#2d6a4f' : '#999999';
    ctx.fillText((earned ? '* ' : 'o ') + m.name + ' — ' + m.desc, x + 24, y + 82 + i * 32);
  });
  ctx.fillStyle = '#666666';
  ctx.font = '13px sans-serif';
  ctx.fillText('Click anywhere or press Esc to close.', x + 24, y + h - 20);
}

export function drawGame(ctx, state, input, time) {
  const season = seasonOfDay(state.day);
  // Sky + grass background shifts with the season.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, LAYOUT.topBar.h, VIEW_W, VIEW_H - LAYOUT.topBar.h - LAYOUT.bottomBar.h);
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(33,158,188,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const rx = (i * 53) % VIEW_W;
      const ry = 80 + ((i * 37 + Math.floor(time / 20)) % 520);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
      ctx.stroke();
    }
  }
  drawTopBar(ctx, state);
  for (let i = 0; i < 12; i++) drawBed(ctx, state, i, time);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  if (state.modal) {
    if (state.modal.type === 'shop') drawShopModal(ctx, state);
    else if (state.modal.type === 'diagnose') drawDiagnoseModal(ctx, state);
    else if (state.modal.type === 'report') drawReportModal(ctx, state);
    else if (state.modal.type === 'help') drawHelpModal(ctx, state);
    else if (state.modal.type === 'medals') drawMedalsModal(ctx, state);
  }
  if (input && input.mouseX >= 0) drawWateringCanCursor(ctx, state, input, time);
}

// The glasshouse scene: sky and glass above, four raised beds below, and the
// soil itself telling the story — pale and cracked when thirsty, dark when
// watered, dotted with droplet and leaf pips so moisture and richness read
// at a glance. The beds are the hero of the frame; the glass stays thin at
// the edges so nothing crosses the crops.

import { CROP_BY_ID, SHORT_NAMES, STAGE_LABELS, progressPips, qualityStars, stageOf } from './crop-catalogue.js';
import { SEASON_NAMES, SEASON_SKIES, seasonOfDay } from './season-calendar.js';
import { weatherForDay } from './weather-forecast.js';
import { beePairs, hasBeeSynergy } from './garden-state.js';
import { drawPlant } from './plant-art.js';
import { drawGardener } from './gardener.js';
import { drawFx } from './feedback-fx.js';

export const CANVAS_W = 880;
export const CANVAS_H = 596;

const BED_W = 398;
const BED_H = 172;
const BED_X = [30, 452];
const BED_Y = [152, 350];
const PLOT_W = 120;
const PLOT_H = 71;

export const BARREL = { x: 824, y: 530, r: 30 };

/** The rectangle of plot `index` (bed-major, then row, then column). */
export function plotRect(index) {
  const bed = Math.floor(index / 6);
  const within = index % 6;
  const col = within % 3;
  const row = Math.floor(within / 3);
  const x = BED_X[bed % 2] + 11 + col * 128;
  const y = BED_Y[Math.floor(bed / 2)] + 11 + row * 79;
  return { x, y, w: PLOT_W, h: PLOT_H, cx: x + PLOT_W / 2, cy: y + PLOT_H / 2, bed, row };
}

/** The plot under a canvas point, or -1. */
export function plotAtPoint(x, y) {
  for (let i = 0; i < 24; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

/** Where the gardener stands: in front of the cursor plot, or at the barrel. */
export function gardenerTarget(state) {
  if (state.gardener.atBarrel) return { x: BARREL.x - 52, y: BARREL.y + 26 };
  const r = plotRect(state.cursor);
  return { x: Math.max(34, r.cx - 78), y: r.y + r.h + 44 };
}

function lerpColor(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Soil colour from moisture: pale dry, mid damp, dark wet. */
function soilColor(moisture) {
  if (moisture < 50) return lerpColor('#c9a87a', '#8a5f3d', moisture / 50);
  return lerpColor('#8a5f3d', '#5b3a29', (moisture - 50) / 50);
}

function pipCount(value) {
  return value >= 66 ? 3 : value >= 33 ? 2 : value >= 12 ? 1 : 0;
}

function dropletPip(ctx, x, y, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y - 6.5);
  ctx.quadraticCurveTo(x + 5.2, y + 1.3, x + 4.4, y + 4.4);
  ctx.quadraticCurveTo(x, y + 8.3, x - 4.4, y + 4.4);
  ctx.quadraticCurveTo(x - 5.2, y + 1.3, x, y - 6.5);
  if (filled) {
    ctx.fillStyle = '#2f7fe0';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(47,127,224,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

function leafPip(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.beginPath();
  ctx.moveTo(-5.2, 2.6);
  ctx.quadraticCurveTo(0, -6.5, 6.5, -3.9);
  ctx.quadraticCurveTo(3.9, 3.9, -5.2, 2.6);
  if (filled) {
    ctx.fillStyle = '#3e8e4f';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(62,142,79,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSky(ctx, state, t) {
  const season = seasonOfDay(state.day);
  const [top, horizon, tint] = SEASON_SKIES[season];
  const grad = ctx.createLinearGradient(0, 0, 0, 170);
  grad.addColorStop(0, top);
  grad.addColorStop(1, horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, 170);
  const sunX = season === 'winter' ? 640 : 720;
  const sunY = season === 'winter' ? 64 : 52;
  // Winter's sun is a pale disc behind frost haze, not summer's glare.
  const sunR = season === 'winter' ? 13 : 21;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, season === 'winter' ? 48 : 90);
  glow.addColorStop(0, season === 'winter' ? 'rgba(240,238,220,0.5)' : 'rgba(255,240,170,0.85)');
  glow.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 95, sunY - 95, 190, 190);
  ctx.fillStyle = season === 'winter' ? '#f2ecd8' : '#fff3b0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[150, 46, 1], [400, 30, 0.7], [560, 66, 0.85]]) {
    const drift = ((t * 4 * s + cx) % 980) - 50;
    ctx.beginPath();
    ctx.ellipse(drift, cy, 34 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + 22 * s, cy + 3, 24 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = season === 'winter' ? '#cfe0ee' : season === 'autumn' ? '#c98d5f' : '#8fbf7f';
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(180, 104, 360, 138);
  ctx.quadraticCurveTo(560, 172, 720, 128);
  ctx.quadraticCurveTo(810, 106, 880, 132);
  ctx.lineTo(880, 170);
  ctx.lineTo(0, 170);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, CANVAS_W, 170);
}

function drawGlass(ctx, state) {
  const season = seasonOfDay(state.day);
  ctx.strokeStyle = 'rgba(27,67,50,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(6, 146);
  ctx.quadraticCurveTo(440, -58, 874, 146);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, 146);
  ctx.quadraticCurveTo(440, -28, 850, 146);
  ctx.stroke();
  for (const x of [150, 440, 730]) {
    ctx.beginPath();
    ctx.moveTo(x, 146);
    ctx.lineTo(x, x === 440 ? 22 : 66);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.moveTo(120, 146);
  ctx.lineTo(300, 6);
  ctx.lineTo(380, 6);
  ctx.lineTo(230, 146);
  ctx.closePath();
  ctx.fill();
  for (const x of [196, 684]) {
    ctx.strokeStyle = 'rgba(27,67,50,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 44);
    ctx.lineTo(x, 62);
    ctx.stroke();
    const lanternGlow = ctx.createRadialGradient(x, 74, 2, x, 74, season === 'winter' ? 64 : 22);
    lanternGlow.addColorStop(0, season === 'winter' ? 'rgba(255,190,80,0.75)' : 'rgba(255,220,140,0.4)');
    lanternGlow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = lanternGlow;
    ctx.fillRect(x - 66, 8, 132, 132);
    ctx.fillStyle = '#c49a3c';
    ctx.fillRect(x - 7, 62, 14, 20);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x - 4, 66, 8, 12);
  }
  if (season === 'winter') {
    for (const [cx, cy] of [[0, 0], [880, 0], [0, 168], [880, 168]]) {
      const frost = ctx.createRadialGradient(cx, cy, 6, cx, cy, 150);
      frost.addColorStop(0, 'rgba(255,255,255,0.5)');
      frost.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = frost;
      ctx.fillRect(Math.min(cx, 730), Math.min(cy, 20), 150, 150);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.4;
    for (const [x, y, len] of [[40, 20, 34], [838, 26, 30], [60, 130, 26], [820, 126, 26]]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * 0.6, y + len);
      ctx.moveTo(x + len * 0.3, y + len * 0.5);
      ctx.lineTo(x + len * 0.75, y + len * 0.42);
      ctx.stroke();
    }
  }
}

function drawShelfAndSign(ctx, state) {
  ctx.fillStyle = '#8a6b45';
  ctx.fillRect(24, 140, 832, 7);
  const potColors = ['#c96f4a', '#7b4fa6', '#2a9d8f', '#c49a3c', '#d6455b', '#5b5bd6'];
  for (let i = 0; i < 9; i += 1) {
    const x = 52 + i * 52;
    if (x > 640 && x < 780) continue;
    ctx.fillStyle = potColors[i % potColors.length];
    ctx.beginPath();
    ctx.moveTo(x, 140);
    ctx.lineTo(x + 4, 126);
    ctx.lineTo(x + 20, 126);
    ctx.lineTo(x + 24, 140);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3e8e4f';
    ctx.beginPath();
    ctx.ellipse(x + 12, 120, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(742, 100);
  ctx.rotate(-0.03);
  ctx.fillStyle = '#a4713f';
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-64, -26, 128, 46, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = '700 23px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('make.fun', 0, 2);
  ctx.font = '700 10.5px Georgia, serif';
  ctx.fillText('GARDENING BOUNTY', 0, 16);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(27,67,50,0.92)';
  ctx.beginPath();
  ctx.roundRect(14, 12, 238, 44, 10);
  ctx.fill();
  ctx.strokeStyle = '#c49a3c';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = '700 23px Georgia, serif';
  const season = seasonOfDay(state.day);
  ctx.fillText(`${SEASON_NAMES[season].toUpperCase()} · Day ${state.day}/28`, 26, 42);
}

function drawFloor(ctx) {
  ctx.fillStyle = '#e0c491';
  ctx.fillRect(0, 147, CANVAS_W, CANVAS_H - 147);
  ctx.fillStyle = '#d3b67e';
  ctx.fillRect(428, 147, 48, CANVAS_H - 147);
  ctx.fillRect(0, 326, CANVAS_W, 22);
  ctx.strokeStyle = 'rgba(140,105,60,0.35)';
  ctx.lineWidth = 1.4;
  for (let x = 0; x < CANVAS_W; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 147);
    ctx.lineTo(x - 14, CANVAS_H);
    ctx.stroke();
  }
}

function drawBedFrame(ctx, bedIndex) {
  const x = BED_X[bedIndex % 2];
  const y = BED_Y[Math.floor(bedIndex / 2)];
  ctx.fillStyle = '#8a6b45';
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, BED_W + 8, BED_H + 8, 9);
  ctx.fill();
  ctx.fillStyle = '#a4713f';
  ctx.beginPath();
  ctx.roundRect(x, y, BED_W, BED_H, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,52,26,0.5)';
  ctx.lineWidth = 1.6;
  for (const off of [BED_H / 3, (BED_H * 2) / 3]) {
    ctx.beginPath();
    ctx.moveTo(x + 3, y + off);
    ctx.lineTo(x + BED_W - 3, y + off);
    ctx.stroke();
  }
  ctx.fillStyle = '#6e4a26';
  for (const [px, py] of [[x, y], [x + BED_W - 12, y], [x, y + BED_H - 12], [x + BED_W - 12, y + BED_H - 12]]) {
    ctx.fillRect(px, py, 12, 12);
  }
}

function drawPlot(ctx, state, index, t) {
  const plot = state.plots[index];
  const r = plotRect(index);
  ctx.fillStyle = soilColor(plot.moisture);
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,36,18,0.35)';
  ctx.lineWidth = 1.2;
  for (const off of [0.3, 0.55, 0.8]) {
    ctx.beginPath();
    ctx.moveTo(r.x + 7, r.y + r.h * off);
    ctx.lineTo(r.x + r.w - 7, r.y + r.h * off);
    ctx.stroke();
  }
  if (plot.moisture < 25) {
    ctx.strokeStyle = 'rgba(70,45,22,0.65)';
    ctx.lineWidth = 1.5;
    const seedOff = (index * 37) % 30;
    ctx.beginPath();
    ctx.moveTo(r.x + 18 + seedOff, r.y + 14);
    ctx.lineTo(r.x + 34 + seedOff, r.y + 30);
    ctx.lineTo(r.x + 26 + seedOff, r.y + 44);
    ctx.moveTo(r.x + 34 + seedOff, r.y + 30);
    ctx.lineTo(r.x + 52 + seedOff, r.y + 38);
    ctx.stroke();
  }
  if (plot.fertility >= 75) {
    ctx.fillStyle = 'rgba(255,205,66,0.85)';
    for (const [ox, oy] of [[22, 20], [r.w - 30, 26], [r.w / 2 + 12, 14]]) {
      const sx = r.x + ox;
      const sy = r.y + oy;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4);
      ctx.lineTo(sx + 1.4, sy - 1.4);
      ctx.lineTo(sx + 4, sy);
      ctx.lineTo(sx + 1.4, sy + 1.4);
      ctx.lineTo(sx, sy + 4);
      ctx.lineTo(sx - 1.4, sy + 1.4);
      ctx.lineTo(sx - 4, sy);
      ctx.lineTo(sx - 1.4, sy - 1.4);
      ctx.closePath();
      ctx.fill();
    }
  }
  const drops = pipCount(plot.moisture);
  for (let i = 0; i < 3; i += 1) dropletPip(ctx, r.x + 12 + i * 13, r.y + 11, i < drops);
  const leaves = pipCount(plot.fertility);
  for (let i = 0; i < 3; i += 1) leafPip(ctx, r.x + r.w - 12 - i * 13, r.y + 11, i < leaves);
  if (plot.crop) {
    const stage = stageOf(plot.growth);
    let scale = r.bed < 2 ? 1.52 : 1.66;
    if (plot.crop === 'moonbean') scale = Math.min(scale, 1.32);
    if (stage === 4) scale *= 1.12;
    const wilt = plot.moisture < 20 && stage < 4;
    const baseY = r.y + r.h - 18;
    drawPlant(ctx, plot.crop, stage, r.cx, baseY, scale, wilt);
    // Stage dots ride top-centre, small enough to leave the plant its silhouette.
    const pips = progressPips(plot.growth);
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(r.cx - 19 + i * 9.5, r.y + 11, 3.2, 0, Math.PI * 2);
      if (i < pips) {
        ctx.fillStyle = stage === 4 ? '#e9a13b' : '#3e8e4f';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,248,231,0.8)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
    if (plot.aphids) {
      ctx.fillStyle = '#8a8f7a';
      ctx.strokeStyle = 'rgba(50,54,38,0.7)';
      ctx.lineWidth = 1;
      for (const [ox, oy] of [[-20, -8], [-9, -18], [4, -11], [14, -20], [22, -4]]) {
        ctx.beginPath();
        ctx.ellipse(r.cx + ox, baseY + oy, 3.6, 2.6, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const tagW = 92;
      ctx.fillStyle = '#c0392b';
      ctx.strokeStyle = '#7b241c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      // The tag straddles the plot's top edge, over frame and pips, so the
      // crop it warns about stays fully visible beneath it.
      ctx.roundRect(r.cx - tagW / 2, r.y - 3, tagW, 16, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff8e7';
      ctx.font = '800 10.5px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ASH APHIDS!', r.cx, r.y + 8.5);
      ctx.textAlign = 'left';
    }
    // Frost stalls every crop but the hardy kale tonight; the icy tag says
    // so on the bed itself, the way the pest tags name their trouble.
    if (weatherForDay(state.seed, state.year, state.day) === 'frost'
      && !CROP_BY_ID[plot.crop].hardy && stage >= 1 && stage <= 3) {
      const tagW = 98;
      // Straddling the plot's top edge like the aphid tag, clear of the
      // stalled crop's leaves; stacked below it when both share a bed.
      const tagY = r.y + (plot.aphids ? 15 : -3);
      ctx.fillStyle = 'rgba(234,247,255,0.96)';
      ctx.strokeStyle = '#3d5a73';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(r.cx - tagW / 2, tagY, tagW, 15, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2c4a63';
      ctx.font = '800 9.5px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('❄ FROST — stalled', r.cx, tagY + 11);
      ctx.textAlign = 'left';
    }
    if (seasonOfDay(state.day) === 'winter' && plot.crop === 'moonbean' && stage >= 2) {
      ctx.strokeStyle = 'rgba(234,247,255,0.85)';
      ctx.lineWidth = 1.6;
      const crossY = baseY - 58 * scale * 0.55;
      ctx.beginPath();
      ctx.moveTo(r.cx - 13 * scale, crossY);
      ctx.lineTo(r.cx + 13 * scale, crossY);
      ctx.stroke();
      ctx.fillStyle = '#eaf7ff';
      for (const [ox, oy] of [[-15, 15], [9, 9], [18, 23]]) {
        const sx = r.cx + ox;
        const sy = r.y + oy;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4);
        ctx.lineTo(sx + 1.2, sy - 1.2);
        ctx.lineTo(sx + 4, sy);
        ctx.lineTo(sx + 1.2, sy + 1.2);
        ctx.lineTo(sx, sy + 4);
        ctx.lineTo(sx - 1.2, sy + 1.2);
        ctx.lineTo(sx - 4, sy);
        ctx.lineTo(sx - 1.2, sy - 1.2);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (wilt) {
      // Top-right corner, clear of the frost/aphid tags straddling the
      // plot's top edge at centre.
      const bx = r.x + r.w - 13;
      const by = r.y + 8;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#2f7fe0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      dropletPip(ctx, bx - 2, by + 1, true);
      ctx.fillStyle = '#c0392b';
      ctx.font = '800 12px Arial, sans-serif';
      ctx.fillText('!', bx + 3, by + 4.5);
    }
    if (stage === 4 && Math.sin(t * 2.2 + index * 1.7) > 0.55) {
      ctx.fillStyle = 'rgba(255,205,66,0.9)';
      const sx = r.cx + 20;
      const sy = r.y + 16;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 2, sy - 2);
      ctx.lineTo(sx + 6, sy);
      ctx.lineTo(sx + 2, sy + 2);
      ctx.lineTo(sx, sy + 6);
      ctx.lineTo(sx - 2, sy + 2);
      ctx.lineTo(sx - 6, sy);
      ctx.lineTo(sx - 2, sy - 2);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    if (seasonOfDay(state.day) === 'winter') {
      // Snow drifts along the resting bed's top edge — overlapping mounds
      // with sparkles, so the bed reads as snowed-in, not blank.
      ctx.fillStyle = 'rgba(234,247,255,0.92)';
      for (const [ox, ow] of [[24, 30], [58, 36], [94, 28]]) {
        ctx.beginPath();
        ctx.ellipse(r.x + ox, r.y + 9, ow / 2, 6.5, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(61,90,115,0.55)';
      ctx.lineWidth = 1.2;
      for (const [ox, oy] of [[26, 22], [r.w / 2, 25], [r.w - 28, 21]]) {
        const sx = r.x + ox;
        const sy = r.y + oy;
        ctx.beginPath();
        ctx.moveTo(sx - 3.4, sy);
        ctx.lineTo(sx + 3.4, sy);
        ctx.moveTo(sx, sy - 3.4);
        ctx.lineTo(sx, sy + 3.4);
        ctx.moveTo(sx - 2.4, sy - 2.4);
        ctx.lineTo(sx + 2.4, sy + 2.4);
        ctx.moveTo(sx + 2.4, sy - 2.4);
        ctx.lineTo(sx - 2.4, sy + 2.4);
        ctx.stroke();
      }
    }
  }
}

/**
 * Label bars for every plot, drawn after all plants: tall crops overflow
 * into the plot above, and the name tag must never be painted over.
 */
function drawPlotLabels(ctx, state) {
  const winter = seasonOfDay(state.day) === 'winter';
  state.plots.forEach((plot, index) => {
    const r = plotRect(index);
    if (plot.crop) {
      const stage = stageOf(plot.growth);
      const stars = stage === 4 ? (plot.quality > 0 ? plot.quality : qualityStars(plot.fertility)) : 0;
      drawLabelBar(ctx, r, SHORT_NAMES[plot.crop], STAGE_LABELS[stage], stage === 4 ? '#c2571b' : '#2e6b4f', stars);
      if (stage === 4) {
        // The RIPE ribbon rides with the tags, over the gardener's basket.
        ctx.save();
        ctx.translate(r.x + r.w - 26, r.y + 13);
        ctx.rotate(0.06);
        ctx.fillStyle = '#e9a13b';
        ctx.strokeStyle = '#8a6414';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-21, -9, 42, 17, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff8e7';
        ctx.font = '800 11.5px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RIPE', 0, 4.5);
        ctx.restore();
        ctx.textAlign = 'left';
      }
    } else {
      drawLabelBar(ctx, r, 'Resting', `${soilWord(plot.fertility)} soil`, '#6b5636', 0, winter);
    }
  });
}

function soilWord(fertility) {
  return fertility >= 66 ? 'Rich' : fertility >= 33 ? 'Fair' : fertility >= 12 ? 'Tired' : 'Spent';
}

/**
 * The cream name tag along a plot's foot: crop and stage in words, so every
 * bed names itself even shrunk to a thumbnail. Ripe crops carry their
 * quality stars on the tag itself, keeping the plant's silhouette clean.
 */
function drawLabelBar(ctx, r, name, stageText, stageColor, stars = 0, icy = false) {
  const starText = stars > 0 ? ` ${'★'.repeat(stars)}` : '';
  const full = `${name} · ${stageText}${starText}`;
  ctx.font = '800 9.5px Arial, sans-serif';
  if (ctx.measureText(full).width > r.w - 18) ctx.font = '800 8.5px Arial, sans-serif';
  // A content-sized pill, not a full-width strip: the plant keeps the plot.
  const pillW = Math.min(r.w - 6, ctx.measureText(full).width + 12);
  ctx.fillStyle = icy ? 'rgba(230,241,248,0.96)' : 'rgba(255,248,231,0.95)';
  ctx.strokeStyle = icy ? 'rgba(61,90,115,0.75)' : 'rgba(27,67,50,0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(r.x + 3, r.y + r.h - 15, pillW, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1b4332';
  ctx.fillText(name, r.x + 8, r.y + r.h - 5.5);
  const nameW = ctx.measureText(name).width;
  ctx.fillStyle = icy ? '#3d5a73' : stageColor;
  ctx.fillText(` · ${stageText}`, r.x + 8 + nameW, r.y + r.h - 5.5);
  if (stars > 0) {
    const stageW = ctx.measureText(` · ${stageText}`).width;
    ctx.fillStyle = '#d98e04';
    ctx.fillText(starText, r.x + 8 + nameW + stageW, r.y + r.h - 5.5);
  }
}

function drawBee(ctx, x, y, flap) {
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.ellipse(x - 1, y - 5, 5.5 * flap + 2, 3, -0.5, 0, Math.PI * 2);
  ctx.ellipse(x + 3, y - 5, 5.5 * flap + 2, 3, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c230';
  ctx.strokeStyle = 'rgba(90,60,0,0.65)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(x, y, 7.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#3a2c08';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 4.2);
  ctx.lineTo(x - 2, y + 4.2);
  ctx.moveTo(x + 2.4, y - 4.4);
  ctx.lineTo(x + 2.4, y + 4.4);
  ctx.stroke();
}

/** Bees over every working melon–kale pair, under a banner that names the pair. */
function drawBees(ctx, state, t) {
  beePairs(state).forEach(([a, b], pairIndex) => {
    const ra = plotRect(a);
    const rb = plotRect(b);
    const mx = (ra.cx + rb.cx) / 2;
    const topY = Math.min(ra.y, rb.y);
    // Banner-sized, not tag-sized: the synergy is a headline system, so it
    // straddles the pair it pays for and reads across the whole frame.
    ctx.font = '800 12.5px Arial, sans-serif';
    const tagText = 'BEE SYNERGY +15% · MELON × KALE';
    const tagW = ctx.measureText(tagText).width + 26;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.roundRect(mx - tagW / 2 + 2, topY - 9, tagW, 21, 10);
    ctx.fill();
    ctx.fillStyle = '#2e6b4f';
    ctx.strokeStyle = '#c49a3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Straddling the bed's top edge: the banner clears the fruit and the
    // RIPE ribbons below it, and the ribbons draw over its lower edge.
    ctx.roundRect(mx - tagW / 2, topY - 12, tagW, 21, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff8e7';
    ctx.textAlign = 'center';
    ctx.fillText(tagText, mx, topY + 2.5);
    ctx.textAlign = 'left';
    for (let k = 0; k < 3; k += 1) {
      const ang = t * 1.6 + k * 2.09 + pairIndex * 1.3;
      const bx = mx + Math.cos(ang) * 40;
      const by = topY + 34 + Math.sin(ang * 1.35) * 4;
      drawBee(ctx, bx, by, Math.abs(Math.sin(t * 11 + k * 2)) * 0.4 + 0.6);
    }
  });
}

/** The watering callout over the bed that just drank. */
function drawWateringBanner(ctx, state) {
  const index = state.plots.findIndex((plot, i) => plot.freshWater && plot.moisture >= 90
    && (state.frozen || (state.lastWateredIndex === i && state.gardener.toolAnim > 0.08)));
  if (index < 0) return;
  const r = plotRect(index);
  const plot = state.plots[index];
  const text = `WATERED! · MOISTURE ${Math.round(plot.moisture)}% · +25% GROWTH`;
  ctx.font = '800 11.5px Arial, sans-serif';
  const w = ctx.measureText(text).width + 24;
  // Shifted right of the plot centre so the gardener, who stands left of the
  // bed pouring, never covers the words.
  const x = Math.max(8, Math.min(CANVAS_W - 8 - w, r.cx + 120 - w / 2));
  const y = r.y + 2;
  ctx.fillStyle = '#0f5e63';
  ctx.strokeStyle = '#c49a3c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 19, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.textAlign = 'center';
  ctx.fillText(text, x + w / 2, y + 13.5);
  ctx.textAlign = 'left';
}

/** The grocer's cart waits by the door through winter, crates loaded. */
function drawGrocerCart(ctx, state) {
  if (seasonOfDay(state.day) !== 'winter') return;
  ctx.save();
  ctx.translate(22, 518);
  ctx.scale(1.28, 1.28);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.ellipse(46, 42, 52, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(86, 22);
  ctx.lineTo(104, 10);
  ctx.stroke();
  ctx.fillStyle = '#8a6b45';
  ctx.fillRect(0, 20, 88, 7);
  ctx.fillStyle = '#4e3822';
  for (const wx of [16, 72]) {
    ctx.beginPath();
    ctx.arc(wx, 34, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c49a3c';
    ctx.beginPath();
    ctx.arc(wx, 34, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e3822';
  }
  const crates = [[2, '#bfe9e4'], [31, '#7b4fa6'], [60, '#e88ca0']];
  for (const [cx, color] of crates) {
    ctx.fillStyle = '#a4713f';
    ctx.strokeStyle = '#6e4a26';
    ctx.lineWidth = 1.4;
    ctx.fillRect(cx, 6, 26, 15);
    ctx.strokeRect(cx, 6, 26, 15);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx + 13, 5, 8, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1b4332';
  ctx.fillRect(28, 21, 34, 11);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '700 8px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GROCER', 45, 29.5);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawBarrel(ctx, state) {
  const { x, y, r } = BARREL;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + r - 2, r + 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7c5a38';
  ctx.strokeStyle = '#4e3822';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - r, y - r * 0.7);
  ctx.lineTo(x - r * 0.85, y + r * 0.85);
  ctx.lineTo(x + r * 0.85, y + r * 0.85);
  ctx.lineTo(x + r, y - r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.7, r, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4a90d9';
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#4e3822';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.95, y - r * 0.1);
  ctx.lineTo(x + r * 0.95, y - r * 0.1);
  ctx.moveTo(x - r * 0.9, y + r * 0.45);
  ctx.lineTo(x + r * 0.9, y + r * 0.45);
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = '700 10px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RAIN', x, y + 8);
  ctx.fillText('BARREL', x, y + 19);
  ctx.textAlign = 'left';
}

function drawButterflies(ctx, state, t) {
  const season = seasonOfDay(state.day);
  if (season !== 'spring' && season !== 'summer') return;
  if (state.frozen) return;
  for (const [phase, color] of [[0, '#f4a261'], [2.4, '#b79ced']]) {
    const x = 440 + Math.sin(t * 0.35 + phase) * 300;
    const y = 230 + Math.sin(t * 0.9 + phase * 2) * 60 + Math.cos(t * 0.23 + phase) * 40;
    const flap = Math.abs(Math.sin(t * 9 + phase)) * 0.45 + 0.55;
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(36,52,40,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x - 6 * flap, y, 7 * flap + 2, 4.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 6 * flap, y, 7 * flap + 2, 4.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#243428';
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 1.8, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWeatherEffects(ctx, state, t) {
  const weather = weatherForDay(state.seed, state.year, state.day);
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(90,160,240,0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 46; i += 1) {
      const x = ((i * 173 + t * 260) % 920) - 20;
      const y = ((i * 97 + t * 420) % 600);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 15);
      ctx.stroke();
    }
  } else if (weather === 'frost') {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 26; i += 1) {
      const x = (i * 137 + Math.sin(t + i) * 8) % CANVAS_W;
      const y = (i * 89 + t * 22) % CANVAS_H;
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * The hook banner across the glass: the game's promise in one line, big
 * enough to read before a single bed does.
 */
function drawHookBanner(ctx) {
  const text = 'Grow the year. Feed the cafés. Beat the frost.';
  let size = 19;
  ctx.font = `700 ${size}px Georgia, serif`;
  while (ctx.measureText(text).width > 404 && size > 13) {
    size -= 0.5;
    ctx.font = `700 ${size}px Georgia, serif`;
  }
  const w = ctx.measureText(text).width + 34;
  const x = 476 - w / 2;
  const y = 12;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 3, w, 34, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(27,67,50,0.94)';
  ctx.strokeStyle = '#c49a3c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 34, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.textAlign = 'center';
  ctx.fillText(text, 476, y + 23);
  ctx.textAlign = 'left';
}

/** One labelled bar of the bed inspector: name, fill, and the number itself. */
function inspectorBar(ctx, x, y, w, label, pct, color) {
  ctx.font = '800 9.5px Arial, sans-serif';
  ctx.fillStyle = '#2e6b4f';
  ctx.fillText(label, x, y + 9);
  const barX = x + 52;
  const barW = w - 52 - 34;
  ctx.fillStyle = '#e7ddc2';
  ctx.beginPath();
  ctx.roundRect(barX, y + 1, barW, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = color;
  if (pct > 0) {
    ctx.beginPath();
    ctx.roundRect(barX, y + 1, Math.max(7, (barW * pct) / 100), 9, 4.5);
    ctx.fill();
  }
  ctx.font = '800 11px Arial, sans-serif';
  ctx.fillStyle = '#1b4332';
  ctx.fillText(`${Math.round(pct)}%`, barX + barW + 4, y + 10);
}

/**
 * The selected bed's inspector card, anchored to the bed it describes:
 * name and stage, moisture and soil as bars with numbers, days to ripe,
 * and every live system acting on the bed — the readouts a gardener
 * plans by, at the size the beds themselves are drawn.
 */
function drawBedInspector(ctx, state) {
  const index = state.cursor;
  const plot = state.plots[index];
  const r = plotRect(index);
  const w = 150;
  const h = 70;
  const x = Math.max(8, Math.min(CANVAS_W - w - 8, r.cx - w / 2));
  const below = r.row === 0;
  // Above-row cards sit high enough to clear the name tags of the row
  // above; below-row cards tuck under their bed. Either way the card
  // covers soil and pips, not another bed's label.
  const y = below ? r.y + r.h + 6 : r.y - h - 30;
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 3, w, h, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,248,231,0.97)';
  ctx.strokeStyle = '#1b4332';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  // A short pointer stub toward the bed: it names the anchor without
  // crossing another bed's label on its way there.
  ctx.fillStyle = 'rgba(255,248,231,0.97)';
  ctx.strokeStyle = '#1b4332';
  ctx.beginPath();
  if (below) {
    ctx.moveTo(r.cx - 7, y + 1);
    ctx.lineTo(r.cx + 7, y + 1);
    ctx.lineTo(r.cx, y - 8);
  } else {
    ctx.moveTo(r.cx - 7, y + h - 1);
    ctx.lineTo(r.cx + 7, y + h - 1);
    ctx.lineTo(r.cx, y + h + 8);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const padX = x + 8;
  const innerW = w - 16;
  if (!plot.crop) {
    ctx.font = '800 11.5px Arial, sans-serif';
    ctx.fillStyle = '#1b4332';
    ctx.fillText('Fallow bed · resting', padX, y + 15);
    inspectorBar(ctx, padX, y + 21, innerW, 'WATER', plot.moisture, '#2f7fe0');
    inspectorBar(ctx, padX, y + 35, innerW, 'SOIL', plot.fertility, '#3e8e4f');
    ctx.font = '700 9.5px Arial, sans-serif';
    ctx.fillStyle = '#2e6b4f';
    ctx.fillText('Resting +4 soil/day · plant with 1–6', padX, y + 59);
    return;
  }
  const crop = CROP_BY_ID[plot.crop];
  const stage = stageOf(plot.growth);
  const stars = stage === 4 ? (plot.quality > 0 ? plot.quality : qualityStars(plot.fertility)) : 0;
  ctx.font = '800 11.5px Arial, sans-serif';
  ctx.fillStyle = '#1b4332';
  ctx.fillText(`${SHORT_NAMES[plot.crop]} · ${stage + 1}/5 ${STAGE_LABELS[stage]}`, padX, y + 15);
  inspectorBar(ctx, padX, y + 21, innerW, 'WATER', plot.moisture, '#2f7fe0');
  inspectorBar(ctx, padX, y + 35, innerW, 'SOIL', plot.fertility, plot.fertility >= 50 ? '#3e8e4f' : '#c98d5f');
  const eta = stage === 4 ? `RIPE ${'★'.repeat(stars)} · harvest!` : `${Math.max(1, Math.ceil((1 - plot.growth) * crop.days))}d to ripe`;
  const badges = [];
  if (plot.aphids) badges.push('APHIDS — click to shoo');
  if (hasBeeSynergy(state, index)) badges.push('BEES +15%');
  if (plot.freshWater) badges.push('FRESH +25%');
  if (weatherForDay(state.seed, state.year, state.day) === 'frost') {
    badges.push(crop.hardy ? 'FROST — hardy' : stage === 4 ? 'FROST — pick it' : 'FROST — stalled');
  }
  ctx.font = '800 10.5px Arial, sans-serif';
  ctx.fillStyle = stage === 4 ? '#c2571b' : '#2e6b4f';
  ctx.fillText(eta, padX, y + 57);
  if (badges.length > 0) {
    ctx.font = '800 9px Arial, sans-serif';
    ctx.fillStyle = plot.aphids ? '#c0392b' : '#0f5e63';
    ctx.fillText(badges.join(' · '), padX, y + 66);
  }
}

/** Draw the whole garden for one frame. `view` carries hover plot and time. */
export function drawGarden(ctx, state, view) {
  const t = view.t;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawSky(ctx, state, t);
  drawFloor(ctx);
  for (let bed = 0; bed < 4; bed += 1) drawBedFrame(ctx, bed);
  for (let bed = 0; bed < 4; bed += 1) {
    for (let within = 0; within < 6; within += 1) drawPlot(ctx, state, bed * 6 + within, t);
  }
  drawBarrel(ctx, state);
  drawGrocerCart(ctx, state);
  if (view.hover >= 0 && view.hover !== state.cursor) {
    const r = plotRect(view.hover);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, 8);
    ctx.stroke();
  }
  const cursor = plotRect(state.cursor);
  ctx.strokeStyle = '#c49a3c';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.roundRect(cursor.x - 3, cursor.y - 3, cursor.w + 6, cursor.h + 6, 9);
  ctx.stroke();
  const target = gardenerTarget(state);
  const walkPhase = state.gardener.walkPhase ?? 0;
  drawGardener(ctx, state, state.gardener.x || target.x, state.gardener.y || target.y, walkPhase);
  // Bees first, then the name tags over them: a bee at the bottom of its
  // orbit never sits on a label's words. The banner rides above the beds
  // either way — it clears the RIPE ribbons and the tags alike.
  drawBees(ctx, state, t);
  drawPlotLabels(ctx, state);
  drawButterflies(ctx, state, t);
  drawWeatherEffects(ctx, state, t);
  drawFx(ctx, state);
  drawWateringBanner(ctx, state);
  drawGlass(ctx, state);
  drawShelfAndSign(ctx, state);
  drawHookBanner(ctx);
  drawBedInspector(ctx, state);
  if (state.dayFade > 0) {
    ctx.fillStyle = `rgba(16,24,48,${Math.min(0.82, state.dayFade)})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    if (state.dayFade > 0.35) {
      ctx.fillStyle = '#fff8e7';
      ctx.font = '700 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Day ${state.day} — ${SEASON_NAMES[seasonOfDay(state.day)]}`, CANVAS_W / 2, CANVAS_H / 2 - 34);
      ctx.font = '600 16px Georgia, serif';
      const summary = state.daySummary ?? [];
      summary.slice(0, 4).forEach((line, i) => {
        ctx.fillText(line, CANVAS_W / 2, CANVAS_H / 2 + 2 + i * 22);
      });
      ctx.textAlign = 'left';
    }
  }
}

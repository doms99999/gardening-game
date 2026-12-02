// Glasshouse Almanac — boot and main loop. This module wires the pieces
// together: state from garden-state.js, the overnight rules from
// day-cycle.js, rendering from garden-scene.js, panels from hud-panels.js,
// input from input-controls.js and sound from audio-synth.js. It also runs
// the small ceremonies — the gardener walking between plots, droplets while
// pouring, and the dusk fade that carries the garden into its next day.

import { newGame, useToolOnPlot, refillCan, buySeed, sellHarvest } from './garden-state.js';
import { endDay } from './day-cycle.js';
import { deliverOrder } from './market-orders.js';
import { drawGarden, gardenerTarget, plotRect } from './garden-scene.js';
import { canSpoutPosition } from './gardener.js';
import { spawnWaterDroplets, spawnSoilPuffs, spawnSparkles, spawnFloater, updateFx } from './feedback-fx.js';
import { renderHud, attachHudActions, plotTooltipHtml } from './hud-panels.js';
import { attachInput } from './input-controls.js';
import { playSound, setMuted } from './audio-synth.js';
import { stageShot } from './screenshot-scenes.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') ?? 7) || 7;
const state = newGame(seedParam);
state.dayFade = 0;
state.gardener.walkPhase = 0;

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const tooltip = document.getElementById('plot-tooltip');
let hoverIndex = -1;
let transition = null;

if (params.has('shot')) {
  stageShot(params.get('shot'), state);
  document.getElementById('title-screen').hidden = true;
} else {
  const start = gardenerTarget(state);
  state.gardener.x = start.x;
  state.gardener.y = start.y;
}

function fitApp() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800, 1.2);
  const app = document.getElementById('app');
  app.style.transform = `scale(${scale})`;
  app.style.transformOrigin = 'top left';
  app.style.width = '1280px';
  app.style.height = '800px';
}
window.addEventListener('resize', fitApp);
fitApp();

function fxForResult(result, plotIndex) {
  if (!result) return;
  playSound(result.fx);
  if (plotIndex >= 0) {
    const r = plotRect(plotIndex);
    if (result.fx === 'plant' || result.fx === 'compost') spawnSoilPuffs(state, r.cx, r.y + r.h - 12);
    if (result.fx === 'harvest') {
      spawnSparkles(state, r.cx, r.y + r.h - 16);
      spawnFloater(state, r.cx, r.y - 14, result.message.split('.')[0].replace('Harvested ', '+').replace('Picked ', '+'), '#2e6b4f');
    }
    if (result.fx === 'water') {
      const spout = canSpoutPosition(state, state.gardener.x, state.gardener.y);
      spawnWaterDroplets(state, spout.x, spout.y, 20);
    }
    if (result.fx === 'shoo') {
      spawnSoilPuffs(state, r.cx, r.y + r.h - 20);
      spawnFloater(state, r.cx, r.y - 14, 'Shooed!', '#c0392b');
    }
  }
  if (result.coins) spawnFloater(state, 440, 70, `+${result.coins}c`, '#8a6414');
}

function applyResult(result, plotIndex = -1) {
  if (!result) return;
  state.message = result.message;
  // A quest that just paid announces itself in the message bar and as a
  // floater, so the reward never lands silently.
  const questLine = state.questLines?.shift();
  if (questLine) state.message = `${result.message} ${questLine}`;
  fxForResult(result, plotIndex);
  if (questLine) spawnFloater(state, 440, 104, questLine.replace('Quest complete: ', '✓ '), '#8a6414');
  renderHud(state);
}

const actions = {
  usePlot(index) {
    if (transition) return;
    applyResult(useToolOnPlot(state, index), index);
  },
  refill() {
    if (transition) return;
    applyResult(refillCan(state));
  },
  setTool(tool) {
    state.tool = tool;
    state.gardener.atBarrel = false;
    renderHud(state);
  },
  selectSeed(cropId) {
    state.selectedSeed = cropId;
    state.tool = 'plant';
    state.gardener.atBarrel = false;
    renderHud(state);
  },
  buy(cropId, count) {
    if (state.screen !== 'play') return;
    applyResult(buySeed(state, cropId, count));
  },
  sell(cropId) {
    if (state.screen !== 'play') return;
    applyResult(sellHarvest(state, cropId));
  },
  deliver(orderId) {
    if (state.screen !== 'play') return;
    applyResult(deliverOrder(state, orderId));
  },
  endDay() {
    if (transition || state.screen !== 'play') return;
    playSound('dayBell');
    transition = { startedAt: performance.now(), applied: false };
  },
  toggleMute() {
    state.soundOn = !state.soundOn;
    setMuted(!state.soundOn);
    document.getElementById('sound-button').textContent = state.soundOn ? 'Sound on' : 'Muted';
  },
  toggleHelp() {
    const help = document.getElementById('help-screen');
    help.hidden = !help.hidden;
  },
  helpOpen() {
    return !document.getElementById('help-screen').hidden;
  },
  closeOverlays() {
    document.getElementById('help-screen').hidden = true;
  },
  continueYear() {
    state.screen = 'play';
    document.getElementById('report-screen').hidden = true;
    renderHud(state);
  },
  startGame() {
    state.screen = 'play';
    document.getElementById('title-screen').hidden = true;
    playSound('dayBell');
    renderHud(state);
  },
  hover(index, point) {
    hoverIndex = index;
    if (index >= 0 && point) {
      tooltip.innerHTML = plotTooltipHtml(state, index);
      tooltip.hidden = false;
      // The tooltip lives in the panel's local coordinates, where the canvas
      // is its intrinsic 880x596 whatever the app's display scale is.
      const left = Math.min(point.x + 16, canvas.width - 262);
      const top = Math.max(8, point.y - 10);
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
    } else {
      tooltip.hidden = true;
    }
  },
};

attachInput(canvas, state, actions);
attachHudActions(actions);
document.getElementById('play-button').addEventListener('click', actions.startGame);
document.getElementById('help-button').addEventListener('click', actions.toggleHelp);
document.getElementById('help-close-button').addEventListener('click', actions.closeOverlays);
document.getElementById('sound-button').addEventListener('click', actions.toggleMute);
document.getElementById('end-day-button').addEventListener('click', actions.endDay);
document.getElementById('continue-button').addEventListener('click', actions.continueYear);

function showYearReport() {
  const report = state.yearReport;
  if (!report) return;
  document.getElementById('report-title').textContent = `Year ${report.year} Report`;
  document.getElementById('report-body').innerHTML =
    `<div class="report-grade">${report.grade}</div>` +
    `Earned <strong>${report.earned}c</strong> · Harvested <strong>${report.harvested}</strong> crops<br>` +
    `Orders delivered <strong>${report.ordersFilled}</strong> · Seeds planted <strong>${report.planted}</strong><br>` +
    `The glasshouse keeps its soil. A new spring is waiting.`;
  document.getElementById('report-screen').hidden = false;
  playSound('yearEnd');
}

// The dusk ceremony runs on wall-clock time, not accumulated frame time:
// if frames arrive slowly (background tab, busy device), the fade still
// completes on schedule instead of locking End Day behind a stalled fade.
function stepTransition(now) {
  if (!transition) return;
  const t = (now - transition.startedAt) / 1000;
  if (!transition.applied && t > 0.55) {
    endDay(state);
    renderHud(state);
    transition.applied = true;
  }
  if (t <= 0.55) {
    state.dayFade = Math.min(0.85, t * 1.8);
  } else if (t <= 1.7) {
    state.dayFade = 0.85;
  } else if (t <= 2.25) {
    state.dayFade = Math.max(0, 0.85 - (t - 1.7) * 1.8);
  } else {
    state.dayFade = 0;
    transition = null;
    if (state.screen === 'report') showYearReport();
  }
}

function stepGardener(dt) {
  const target = gardenerTarget(state);
  const g = state.gardener;
  const dx = target.x - g.x;
  const dy = target.y - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 3) {
    const speed = 300;
    const step = Math.min(dist, speed * dt);
    g.x += (dx / dist) * step;
    g.y += (dy / dist) * step;
    if (Math.abs(dx) > 4) g.facing = dx > 0 ? 1 : -1;
    g.walkPhase += dt * 11;
  } else {
    g.walkPhase *= 0.8;
  }
  if (g.toolAnim > 0) {
    g.toolAnim = Math.max(0, g.toolAnim - dt * 1.6);
    if (state.tool === 'water' && g.toolAnim > 0.35 && dist <= 30) {
      const spout = canSpoutPosition(state, g.x, g.y);
      spawnWaterDroplets(state, spout.x, spout.y, 2);
    }
  }
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!state.frozen) {
    state.animTime += dt;
    stepTransition(now);
    stepGardener(dt);
    updateFx(state, dt);
  }
  drawGarden(ctx, state, { hover: hoverIndex, t: state.animTime });
  requestAnimationFrame(frame);
}

renderHud(state);
requestAnimationFrame(frame);

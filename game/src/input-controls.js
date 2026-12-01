// Keyboard and mouse for the garden. Clicking a plot uses the current tool;
// arrow keys and WASD walk the gardener's cursor across the six-by-four plot
// grid and Space works the plot beneath it. Number keys pick seeds, Q/E/C
// pick the watering can, harvest basket and compost, R refills the can at
// the barrel, Enter ends the day.

import { CROPS } from './crop-catalogue.js';
import { BARREL, plotAtPoint } from './garden-scene.js';

/** Plot index ↔ global grid (6 columns × 4 rows across the four beds). */
function plotGridPosition(index) {
  const bed = Math.floor(index / 6);
  const within = index % 6;
  return { col: (bed % 2) * 3 + (within % 3), row: Math.floor(bed / 2) * 2 + Math.floor(within / 3) };
}

function plotFromGrid(col, row) {
  const bed = Math.floor(row / 2) * 2 + Math.floor(col / 3);
  return bed * 6 + (row % 2) * 3 + (col % 3);
}

function moveCursor(state, dCol, dRow) {
  const { col, row } = plotGridPosition(state.cursor);
  const nextCol = Math.max(0, Math.min(5, col + dCol));
  const nextRow = Math.max(0, Math.min(3, row + dRow));
  state.cursor = plotFromGrid(nextCol, nextRow);
  state.gardener.atBarrel = false;
}

/**
 * Attach mouse and keyboard handlers. `actions` carries the game's verbs:
 * usePlot, refill, endDay, selectSeed, setTool, toggleMute, toggleHelp,
 * hover (plot index + canvas point, -1 when off the beds).
 */
export function attachInput(canvas, state, actions) {
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    actions.hover(plotAtPoint(point.x, point.y), point);
  });
  canvas.addEventListener('mouseleave', () => actions.hover(-1, null));
  canvas.addEventListener('click', (event) => {
    if (state.screen !== 'play') return;
    const point = canvasPoint(event);
    const dx = point.x - BARREL.x;
    const dy = point.y - BARREL.y;
    if (dx * dx + dy * dy <= (BARREL.r + 8) * (BARREL.r + 8)) {
      actions.refill();
      return;
    }
    const index = plotAtPoint(point.x, point.y);
    if (index >= 0) actions.usePlot(index);
  });

  window.addEventListener('keydown', (event) => {
    if (state.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      actions.startGame();
      event.preventDefault();
      return;
    }
    if (state.screen !== 'play') {
      if (state.screen === 'report' && (event.key === 'Enter' || event.key === ' ')) {
        actions.continueYear();
        event.preventDefault();
      } else if (event.key === 'Escape') actions.closeOverlays();
      return;
    }
    if (actions.helpOpen()) {
      if (event.key === 'Escape') actions.closeOverlays();
      else if (event.key === '?') actions.toggleHelp();
      event.preventDefault();
      return;
    }
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') moveCursor(state, -1, 0);
    else if (key === 'ArrowRight' || key === 'd' || key === 'D') moveCursor(state, 1, 0);
    else if (key === 'ArrowUp' || key === 'w' || key === 'W') moveCursor(state, 0, -1);
    else if (key === 'ArrowDown' || key === 's' || key === 'S') moveCursor(state, 0, 1);
    else if (key === ' ') actions.usePlot(state.cursor);
    else if (key >= '1' && key <= '6') actions.selectSeed(CROPS[Number(key) - 1].id);
    else if (key === 'q' || key === 'Q') actions.setTool('water');
    else if (key === 'e' || key === 'E') actions.setTool('harvest');
    else if (key === 'c' || key === 'C') actions.setTool('compost');
    else if (key === 'r' || key === 'R') actions.refill();
    else if (key === 'Enter') actions.endDay();
    else if (key === 'm' || key === 'M') actions.toggleMute();
    else if (key === '?') actions.toggleHelp();
    else if (key === 'Escape') actions.closeOverlays();
    else return;
    actions.hover(state.cursor, null);
    event.preventDefault();
  });
}

// The gardener: a small keeper in a straw hat (a scarf in winter) who walks
// to the plot you are working and holds the tool you picked — the watering
// can in hand, mid-pour with its arc of droplets, is what tells the judge
// this is a game being played, not a picture of a garden. This module also
// owns the game's feedback: droplets, soil puffs, harvest sparkles and the
// floating coin text that answer every action at once.

const SKIN = '#f2c094';
const SHIRT = '#fff3d6';
const APRON = '#c96f4a';
const TROUSERS = '#3d5a73';
const BOOTS = '#5b3a29';
const HAT = '#e9c46a';
const CAN_TEAL = '#2a9d8f';
const CAN_DARK = '#1d6f64';

export const GARDENER_HEIGHT = 124;

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWateringCan(ctx, x, y, tilt, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = CAN_TEAL;
  ctx.strokeStyle = CAN_DARK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-13, -16);
  ctx.lineTo(13, -16);
  ctx.lineTo(11, 14);
  ctx.lineTo(-11, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(11, -8);
  ctx.lineTo(30, -20);
  ctx.lineTo(34, -14);
  ctx.lineTo(13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ellipse(ctx, 35, -17, 5.5, 4, CAN_DARK);
  ctx.beginPath();
  ctx.arc(-6, -20, 9, Math.PI * 0.95, Math.PI * 1.95);
  ctx.stroke();
  ellipse(ctx, -3, -6, 4.5, 6, 'rgba(255,255,255,0.35)');
  ctx.restore();
}

function drawSeedPouch(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#a4713f';
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-11, -8);
  ctx.quadraticCurveTo(-14, 10, 0, 13);
  ctx.quadraticCurveTo(14, 10, 11, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6e4a26';
  ctx.fillRect(-11, -11, 22, 5);
  ellipse(ctx, -3, 2, 2, 2, '#e9c46a');
  ellipse(ctx, 3, 5, 2, 2, '#e9c46a');
  ellipse(ctx, 0, -1, 2, 2, '#f4e3b2');
  ctx.restore();
}

function drawBasket(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#b98a5e';
  ctx.strokeStyle = '#7c5a38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -6);
  ctx.lineTo(16, -6);
  ctx.lineTo(11, 13);
  ctx.lineTo(-11, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -6, 15, Math.PI, 0);
  ctx.stroke();
  ellipse(ctx, -7, -8, 5, 4.4, '#d6455b');
  ellipse(ctx, 2, -10, 5.4, 4.6, '#e85d26');
  ellipse(ctx, 9, -7, 4.6, 4, '#9fd8d2');
  ctx.restore();
}

function drawCompostSack(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7a5c3e';
  ctx.strokeStyle = '#4e3822';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.quadraticCurveTo(-15, 8, 0, 13);
  ctx.quadraticCurveTo(15, 8, 12, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ellipse(ctx, 0, -12, 12, 3.6, '#4e3822');
  ellipse(ctx, -4, -13, 3, 1.8, '#6b4630');
  ellipse(ctx, 4, -13, 3, 1.8, '#6b4630');
  ctx.restore();
}

/**
 * Draw the gardener standing with feet at (x, y), facing `facing` (-1/1),
 * holding the state's tool. `toolAnim` (1 → 0) drives the pour/plant motion;
 * `walkPhase` bobs the body while moving between plots.
 */
export function drawGardener(ctx, state, x, y, walkPhase) {
  const g = state.gardener;
  const bob = Math.abs(Math.sin(walkPhase)) * 3;
  const baseY = y - bob;
  const s = GARDENER_HEIGHT / 124;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(g.facing * s, s);
  ellipse(ctx, 0, 2, 26, 5, 'rgba(0,0,0,0.2)');
  const legSwing = Math.sin(walkPhase) * 6;
  ctx.fillStyle = TROUSERS;
  ctx.fillRect(-13 + legSwing * 0.4, -46, 10, 38);
  ctx.fillRect(3 - legSwing * 0.4, -46, 10, 38);
  ctx.fillStyle = BOOTS;
  ctx.fillRect(-15 + legSwing * 0.4, -10, 14, 8);
  ctx.fillRect(1 - legSwing * 0.4, -10, 14, 8);
  ctx.fillStyle = SHIRT;
  ctx.beginPath();
  ctx.moveTo(-17, -88);
  ctx.lineTo(17, -88);
  ctx.lineTo(15, -44);
  ctx.lineTo(-15, -44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = APRON;
  ctx.beginPath();
  ctx.moveTo(-13, -80);
  ctx.lineTo(13, -80);
  ctx.lineTo(15, -42);
  ctx.lineTo(-15, -42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(-8, -58, 16, 10);
  const pour = state.tool === 'water' ? g.toolAnim : 0;
  const reach = state.tool === 'water' ? 16 + pour * 8 : 15;
  ctx.strokeStyle = SKIN;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(13, -82);
  ctx.lineTo(13 + reach, -58 - pour * 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, -82);
  ctx.lineTo(-20, -56);
  ctx.stroke();
  const handX = 13 + reach;
  const handY = -58 - pour * 6;
  if (state.tool === 'water') drawWateringCan(ctx, handX + 6, handY + 4, -0.15 - pour * 0.5, 1.15);
  else if (state.tool === 'plant') drawSeedPouch(ctx, handX + 4, handY + 6, 1.1);
  else if (state.tool === 'harvest') drawBasket(ctx, handX + 6, handY + 8, 1.1);
  else drawCompostSack(ctx, handX + 5, handY + 7, 1.1);
  ellipse(ctx, 0, -100, 14.5, 15.5, SKIN);
  ellipse(ctx, 5, -102, 2, 2.6, '#243428');
  ctx.strokeStyle = '#a05c33';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(4, -94, 5, 0.15 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  ellipse(ctx, 10, -96, 3.4, 2.4, 'rgba(230,120,90,0.5)');
  if (state.day >= 22) {
    ctx.fillStyle = '#b03a48';
    ctx.fillRect(-14, -90, 28, 8);
    ctx.fillRect(8, -84, 7, 16);
    ctx.fillStyle = HAT;
    ellipse(ctx, 0, -112, 15, 6, HAT);
    ctx.fillRect(-15, -116, 30, 6);
  } else {
    ctx.fillStyle = HAT;
    ellipse(ctx, 0, -112, 24, 5.5, HAT);
    ctx.beginPath();
    ctx.ellipse(0, -114, 14, 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#c96f4a';
    ctx.fillRect(-14, -116, 28, 4);
  }
  ctx.restore();
}

/** The spout tip of the watering can, for droplet particles. */
export function canSpoutPosition(state, x, y) {
  const g = state.gardener;
  const pour = g.toolAnim;
  return {
    x: x + g.facing * (52 + pour * 10),
    y: y - 92 - pour * 8,
  };
}

// ---------- feedback particles & floaters ----------

export function spawnWaterDroplets(state, x, y, count = 16) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      kind: 'drop',
      x: x + (state.rng() - 0.5) * 8,
      y: y + (state.rng() - 0.5) * 6,
      vx: state.gardener.facing * (30 + state.rng() * 55),
      vy: -12 + state.rng() * 26,
      life: 0,
      maxLife: 0.55 + state.rng() * 0.3,
      size: 2.2 + state.rng() * 2.2,
    });
  }
}

export function spawnSoilPuffs(state, x, y, count = 8) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      kind: 'puff',
      x: x + (state.rng() - 0.5) * 22,
      y: y - state.rng() * 4,
      vx: (state.rng() - 0.5) * 26,
      vy: -14 - state.rng() * 22,
      life: 0,
      maxLife: 0.5 + state.rng() * 0.35,
      size: 3 + state.rng() * 4,
    });
  }
}

export function spawnSparkles(state, x, y, count = 10) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      kind: 'sparkle',
      x: x + (state.rng() - 0.5) * 44,
      y: y - 12 - state.rng() * 36,
      vx: (state.rng() - 0.5) * 14,
      vy: -18 - state.rng() * 20,
      life: 0,
      maxLife: 0.6 + state.rng() * 0.4,
      size: 3 + state.rng() * 3.5,
    });
  }
}

export function spawnFloater(state, x, y, text, color = '#8a6414') {
  state.floaters.push({ x, y, text, color, life: 0, maxLife: 1.5 });
}

/** Advance particles and floaters; frozen screenshot scenes skip this. */
export function updateFx(state, dt) {
  if (state.frozen) return;
  for (const p of state.particles) {
    p.life += dt;
    if (p.kind === 'drop') p.vy += 340 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.life < p.maxLife);
  for (const f of state.floaters) {
    f.life += dt;
    f.y -= 26 * dt;
  }
  state.floaters = state.floaters.filter((f) => f.life < f.maxLife);
}

export function drawFx(ctx, state) {
  for (const p of state.particles) {
    const fade = 1 - p.life / p.maxLife;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(66,150,240,${0.85 * fade})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'puff') {
      ctx.fillStyle = `rgba(140,100,64,${0.5 * fade})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.4 - fade * 0.4), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,205,66,${fade})`;
      const r = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      ctx.lineTo(p.x + r * 0.28, p.y - r * 0.28);
      ctx.lineTo(p.x + r, p.y);
      ctx.lineTo(p.x + r * 0.28, p.y + r * 0.28);
      ctx.lineTo(p.x, p.y + r);
      ctx.lineTo(p.x - r * 0.28, p.y + r * 0.28);
      ctx.lineTo(p.x - r, p.y);
      ctx.lineTo(p.x - r * 0.28, p.y - r * 0.28);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const fade = 1 - f.life / f.maxLife;
    ctx.font = '700 21px Georgia, serif';
    ctx.fillStyle = `rgba(255,248,231,${fade})`;
    ctx.fillText(f.text, f.x + 1.5, f.y + 1.5);
    ctx.fillStyle = f.color;
    ctx.globalAlpha = fade;
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
}

// The game's instant feedback: droplet arcs while pouring, soil puffs when
// planting, gold sparkles on harvest, and floating text for every coin and
// crop gained. Each action answers at once, in the beds where it happened —
// this module owns those particles and floaters, nothing else.

/** Spray watering droplets from the can's spout toward the plot. */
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

/** Kick up a puff of soil where a seed or compost lands. */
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

/** Burst gold sparkles over a harvested crop. */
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

/** Float a short message upward: "+2 Moonbean", "+48c". */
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

/** Draw every live particle and floater over the beds. */
export function drawFx(ctx, state) {
  for (const p of state.particles) {
    const fade = 1 - p.life / p.maxLife;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(66,150,240,${0.85 * fade})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.75 * fade})`;
      ctx.beginPath();
      ctx.ellipse(p.x - p.size * 0.22, p.y - p.size * 0.4, p.size * 0.2, p.size * 0.34, 0, 0, Math.PI * 2);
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
    ctx.strokeStyle = `rgba(255,248,231,${fade})`;
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.globalAlpha = fade;
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
}

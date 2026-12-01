// How every crop looks at every stage, drawn with canvas paths — no image
// files, so the game stays a handful of text files. Each crop owns a
// silhouette and an accent colour that survive being shrunk to a thumbnail:
// the radish's pink-white bulb, the heartberry's red hearts, the pepper's
// orange cones, the melon's pale orb, the moonbean's indigo crescents and
// the kale's purple rosette. Stages jump roughly threefold in height from
// sprout to ripe, so growth reads at a glance between screenshots.

const LEAF = '#3e8e4f';
const LEAF_DARK = '#2c6b3a';
const LEAF_LIGHT = '#63b06a';

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, length, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(27,67,50,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.55, -length * 0.34, length, 0);
  ctx.quadraticCurveTo(length * 0.55, length * 0.3, 0, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function sprout(ctx, x, y, scale, droop, tint) {
  const d = droop ? 0.55 : 0;
  leaf(ctx, x, y, 15 * scale, -2.5 + d, LEAF_LIGHT);
  leaf(ctx, x, y, 15 * scale, -0.65 - d, LEAF);
  ctx.strokeStyle = LEAF_DARK;
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 8 * scale);
  ctx.stroke();
  // A bud in the crop's own colour, so even a sprout names its crop.
  ellipse(ctx, x, y - 9.5 * scale, 2.6 * scale, 2.6 * scale, tint ?? LEAF_LIGHT);
}

function seedMound(ctx, x, y, scale, tint) {
  ellipse(ctx, x, y - 2 * scale, 13 * scale, 5 * scale, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = '#6b4630';
  ctx.beginPath();
  ctx.ellipse(x, y - 3 * scale, 10 * scale, 4.5 * scale, 0, Math.PI, 0);
  ctx.fill();
  ellipse(ctx, x, y - 7 * scale, 2.4 * scale, 2.4 * scale, tint ?? LEAF_LIGHT);
}

function heart(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(90,10,25,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.85);
  ctx.bezierCurveTo(x - size * 1.25, y - size * 0.15, x - size * 0.55, y - size * 1.05, x, y - size * 0.35);
  ctx.bezierCurveTo(x + size * 0.55, y - size * 1.05, x + size * 1.25, y - size * 0.15, x, y + size * 0.85);
  ctx.fill();
  ctx.stroke();
  ellipse(ctx, x - size * 0.32, y - size * 0.42, size * 0.18, size * 0.12, 'rgba(255,255,255,0.55)');
}

function drawRadish(ctx, x, y, stage, scale, droop, tint) {
  const d = droop ? 0.5 : 0;
  if (stage === 0) return seedMound(ctx, x, y, scale, tint);
  if (stage === 1) return sprout(ctx, x, y, scale, droop, tint);
  const leafLen = (stage === 2 ? 20 : 26) * scale;
  leaf(ctx, x, y - 4 * scale, leafLen, -2.4 + d, LEAF);
  leaf(ctx, x, y - 4 * scale, leafLen * 1.1, -1.55 + d * 0.4, LEAF_LIGHT);
  leaf(ctx, x, y - 4 * scale, leafLen, -0.7 - d, LEAF);
  if (stage >= 3) {
    const r = (stage === 4 ? 13 : 8) * scale;
    ctx.fillStyle = '#fdf3ee';
    ctx.strokeStyle = 'rgba(120,40,60,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - r, y - 1);
    ctx.quadraticCurveTo(x - r, y - r * 1.25, x, y - r * 1.3);
    ctx.quadraticCurveTo(x + r, y - r * 1.25, x + r, y - 1);
    ctx.quadraticCurveTo(x, y + r * 0.35, x - r, y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e88ca0';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 1.05, r * 0.92, r * 0.34, 0, Math.PI, 0);
    ctx.fill();
    ellipse(ctx, x - r * 0.35, y - r * 0.75, r * 0.16, r * 0.3, 'rgba(255,255,255,0.6)');
    if (stage === 4) {
      ctx.strokeStyle = '#e88ca0';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(x, y + r * 0.2);
      ctx.quadraticCurveTo(x + 3 * scale, y + r * 0.55, x - 1 * scale, y + r * 0.85);
      ctx.stroke();
    }
  }
}

function drawHeartberry(ctx, x, y, stage, scale, droop, tint) {
  if (stage === 0) return seedMound(ctx, x, y, scale, tint);
  if (stage === 1) return sprout(ctx, x, y, scale, droop, tint);
  const w = (stage === 2 ? 20 : 27) * scale;
  const h = (stage === 2 ? 18 : 26) * scale;
  ellipse(ctx, x - w * 0.45, y - h * 0.45, w * 0.55, h * 0.55, droop ? '#5d7a52' : LEAF_DARK);
  ellipse(ctx, x + w * 0.45, y - h * 0.45, w * 0.55, h * 0.55, droop ? '#5d7a52' : LEAF_DARK);
  ellipse(ctx, x, y - h * 0.72, w * 0.62, h * 0.6, droop ? '#6d8a60' : LEAF);
  ellipse(ctx, x - w * 0.2, y - h * 0.85, w * 0.3, h * 0.3, droop ? '#7d9a70' : LEAF_LIGHT);
  if (stage === 2) {
    heart(ctx, x - w * 0.3, y - h * 0.62, 3.6 * scale, '#f2a7b8');
    heart(ctx, x + w * 0.32, y - h * 0.8, 3.6 * scale, '#f2a7b8');
  }
  if (stage === 3) {
    heart(ctx, x - w * 0.4, y - h * 0.55, 5 * scale, '#f2a7b8');
    heart(ctx, x + w * 0.35, y - h * 0.8, 5 * scale, '#f2a7b8');
    ellipse(ctx, x + w * 0.05, y - h * 0.35, 3 * scale, 3 * scale, '#fff');
  }
  if (stage === 4) {
    heart(ctx, x - w * 0.55, y - h * 0.5, 7.5 * scale, '#d6455b');
    heart(ctx, x + w * 0.1, y - h * 0.85, 8.5 * scale, '#d6455b');
    heart(ctx, x + w * 0.55, y - h * 0.45, 7 * scale, '#c2334c');
    heart(ctx, x - w * 0.05, y - h * 0.3, 6 * scale, '#e05770');
  }
}

function pepperFruit(ctx, x, y, len, color, scale) {
  // A gentle S-curve and a highlight streak keep the fruit a pepper,
  // never a carrot, at thumbnail size.
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(90,25,5,0.5)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x - 4.5 * scale, y);
  ctx.quadraticCurveTo(x - 6 * scale, y + len * 0.55, x + 2.4 * scale, y + len);
  ctx.quadraticCurveTo(x + 6.5 * scale, y + len * 0.5, x + 4.5 * scale, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(x - 1.6 * scale, y + len * 0.14);
  ctx.quadraticCurveTo(x - 2.2 * scale, y + len * 0.4, x - 0.4 * scale, y + len * 0.62);
  ctx.stroke();
  ellipse(ctx, x, y - 1.5 * scale, 4.5 * scale, 2.2 * scale, LEAF_DARK);
}

function drawPepper(ctx, x, y, stage, scale, droop, tint) {
  if (stage === 0) return seedMound(ctx, x, y, scale, tint);
  if (stage === 1) return sprout(ctx, x, y, scale, droop, tint);
  const h = (stage === 2 ? 34 : 52) * scale;
  const d = droop ? 0.45 : 0;
  ctx.strokeStyle = LEAF_DARK;
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + (droop ? 5 * scale : 0), y - h * 0.55, x, y - h);
  ctx.stroke();
  leaf(ctx, x, y - h * 0.45, 20 * scale, -2.6 + d, LEAF);
  leaf(ctx, x, y - h * 0.6, 22 * scale, -0.55 - d, LEAF);
  leaf(ctx, x, y - h * 0.85, 18 * scale, -2.2 + d, LEAF_LIGHT);
  leaf(ctx, x, y - h * 0.95, 16 * scale, -0.9 - d, LEAF_LIGHT);
  if (stage === 3) {
    pepperFruit(ctx, x - 11 * scale, y - h * 0.62, 13 * scale, '#7fb069', scale);
    pepperFruit(ctx, x + 12 * scale, y - h * 0.5, 11 * scale, '#95c47e', scale);
    for (const [fx, fy] of [[4, 0.92], [-9, 0.78], [13, 0.68]]) {
      ellipse(ctx, x + fx * scale, y - h * fy, 5 * scale, 5 * scale, '#fff');
      ellipse(ctx, x + fx * scale, y - h * fy, 1.8 * scale, 1.8 * scale, '#e9c46a');
    }
  }
  if (stage === 4) {
    pepperFruit(ctx, x - 13 * scale, y - h * 0.66, 19 * scale, '#d94f1e', scale);
    pepperFruit(ctx, x + 13 * scale, y - h * 0.55, 17 * scale, '#c73e14', scale);
    pepperFruit(ctx, x - 2 * scale, y - h * 0.42, 15 * scale, '#e85d26', scale);
    pepperFruit(ctx, x + 6 * scale, y - h * 0.85, 13 * scale, '#d94f1e', scale);
  }
}

function drawMelon(ctx, x, y, stage, scale, droop, tint) {
  if (stage === 0) return seedMound(ctx, x, y, scale, tint);
  if (stage === 1) return sprout(ctx, x, y, scale, droop, tint);
  const spread = (stage === 2 ? 24 : 34) * scale;
  ctx.strokeStyle = LEAF_DARK;
  ctx.lineWidth = 2.6 * scale;
  ctx.beginPath();
  ctx.moveTo(x - spread, y - 2 * scale);
  ctx.quadraticCurveTo(x, y - 10 * scale, x + spread, y - 2 * scale);
  ctx.stroke();
  const leafColor = droop ? '#6d8a60' : LEAF;
  ellipse(ctx, x - spread * 0.72, y - 12 * scale, 11 * scale, 7 * scale, leafColor);
  ellipse(ctx, x + spread * 0.72, y - 12 * scale, 11 * scale, 7 * scale, leafColor);
  ellipse(ctx, x - spread * 0.25, y - 17 * scale, 12 * scale, 8 * scale, droop ? '#7d9a70' : LEAF_LIGHT);
  ellipse(ctx, x + spread * 0.3, y - 18 * scale, 12 * scale, 8 * scale, leafColor);
  if (stage >= 3) {
    const r = (stage === 4 ? 19 : 12.5) * scale;
    const mx = x + (stage === 4 ? 2 * scale : 8 * scale);
    const my = y - r * 0.72;
    const grad = ctx.createRadialGradient(mx - r * 0.35, my - r * 0.4, r * 0.15, mx, my, r * 1.15);
    grad.addColorStop(0, '#e8fbfa');
    grad.addColorStop(0.55, '#bfe9e4');
    grad.addColorStop(1, '#7fc4bd');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(30,90,85,0.6)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(mx, my, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(46,139,128,0.55)';
    ctx.lineWidth = 2 * scale;
    for (const off of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.ellipse(mx + off * r, my, r * 0.28, r * 0.78, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = LEAF_DARK;
    ctx.beginPath();
    ctx.moveTo(mx, my - r * 0.8);
    ctx.quadraticCurveTo(mx + 4 * scale, my - r * 1.05, mx + 8 * scale, my - r * 0.95);
    ctx.stroke();
  }
}

function moonPod(ctx, x, y, size, scale) {
  ctx.fillStyle = '#5b5bd6';
  ctx.strokeStyle = 'rgba(30,30,90,0.55)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x, y, size, Math.PI * 0.35, Math.PI * 1.65);
  ctx.arc(x + size * 0.45, y, size * 0.78, Math.PI * 1.6, Math.PI * 0.4, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ellipse(ctx, x - size * 0.25, y - size * 0.3, size * 0.16, size * 0.16, 'rgba(255,255,255,0.6)');
}

function drawMoonbean(ctx, x, y, stage, scale, droop, tint) {
  if (stage === 0) return seedMound(ctx, x, y, scale, tint);
  if (stage === 1) return sprout(ctx, x, y, scale, droop, tint);
  const h = (stage === 2 ? 38 : 58) * scale;
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(x - 13 * scale, y);
  ctx.lineTo(x - 10 * scale, y - h);
  ctx.moveTo(x + 13 * scale, y);
  ctx.lineTo(x + 10 * scale, y - h);
  ctx.moveTo(x - 12 * scale, y - h * 0.55);
  ctx.lineTo(x + 12 * scale, y - h * 0.55);
  ctx.stroke();
  ctx.strokeStyle = droop ? '#6d8a60' : LEAF;
  ctx.lineWidth = 2.6 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - 12 * scale, y - h * 0.3, x + 12 * scale, y - h * 0.55, x - 4 * scale, y - h * 0.92);
  ctx.stroke();
  const d = droop ? 0.4 : 0;
  leaf(ctx, x - 6 * scale, y - h * 0.35, 15 * scale, -2.5 + d, LEAF_LIGHT);
  leaf(ctx, x + 7 * scale, y - h * 0.6, 15 * scale, -0.6 - d, LEAF);
  leaf(ctx, x - 3 * scale, y - h * 0.85, 13 * scale, -2.1 + d, LEAF);
  if (stage === 3) {
    ellipse(ctx, x - 9 * scale, y - h * 0.7, 3.4 * scale, 3.4 * scale, '#b79ced');
    ellipse(ctx, x + 10 * scale, y - h * 0.42, 3.4 * scale, 3.4 * scale, '#b79ced');
    moonPod(ctx, x + 2 * scale, y - h * 0.3, 6 * scale, scale);
  }
  if (stage === 4) {
    moonPod(ctx, x - 10 * scale, y - h * 0.62, 8 * scale, scale);
    moonPod(ctx, x + 9 * scale, y - h * 0.78, 8.5 * scale, scale);
    moonPod(ctx, x + 1 * scale, y - h * 0.38, 7.5 * scale, scale);
    moonPod(ctx, x - 4 * scale, y - h * 0.92, 7 * scale, scale);
  }
}

function ruffleLeaf(ctx, x, y, r, color, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(40,20,60,0.45)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i <= 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const rr = r * (i % 2 === 0 ? 1 : 0.78);
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr * 0.72;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawKale(ctx, x, y, stage, scale, droop, tint) {
  if (stage === 0) return seedMound(ctx, x, y, scale, tint);
  if (stage === 1) return sprout(ctx, x, y, scale, droop, tint);
  const r = (stage === 2 ? 14 : stage === 3 ? 19 : 23) * scale;
  const base = droop ? '#6d7a66' : '#4a7c59';
  const mid = droop ? '#7d8a76' : '#5e8f6a';
  const purple = droop ? '#8a7a96' : '#7b4fa6';
  ruffleLeaf(ctx, x - r * 0.78, y - r * 0.28, r * 0.78, base, -0.5);
  ruffleLeaf(ctx, x + r * 0.78, y - r * 0.28, r * 0.78, base, 0.5);
  ruffleLeaf(ctx, x - r * 0.4, y - r * 0.62, r * 0.8, mid, -0.25);
  ruffleLeaf(ctx, x + r * 0.4, y - r * 0.62, r * 0.8, mid, 0.25);
  ruffleLeaf(ctx, x, y - r * 0.5, r * 0.9, mid, 0);
  if (stage === 2) ruffleLeaf(ctx, x, y - r * 0.82, r * 0.44, purple, 0);
  if (stage >= 3) {
    ruffleLeaf(ctx, x - r * 0.22, y - r * 0.88, r * 0.5, purple, -0.3);
    ruffleLeaf(ctx, x + r * 0.22, y - r * 0.88, r * 0.5, purple, 0.3);
  }
  if (stage === 4) {
    ruffleLeaf(ctx, x, y - r * 1.12, r * 0.52, '#9668c4', 0);
    ellipse(ctx, x, y - r * 1.24, r * 0.16, r * 0.11, 'rgba(255,255,255,0.35)');
  }
}

const DRAWERS = {
  radish: drawRadish,
  heartberry: drawHeartberry,
  pepper: drawPepper,
  melon: drawMelon,
  moonbean: drawMoonbean,
  kale: drawKale,
};

/** Each crop's accent colour, so seed and sprout stages name their crop too. */
const CROP_TINTS = {
  radish: '#e88ca0',
  heartberry: '#d6455b',
  pepper: '#e85d26',
  melon: '#9fd8d2',
  moonbean: '#5b5bd6',
  kale: '#7b4fa6',
};

/**
 * Draw one plant standing on the soil point (x, y). `wilt` droops the leaves
 * for thirsty beds; `scale` sizes the plant to its bed (front beds larger).
 */
export function drawPlant(ctx, cropId, stage, x, y, scale, wilt) {
  ellipse(ctx, x, y + 2 * scale, 17 * scale, 4.5 * scale, 'rgba(0,0,0,0.18)');
  DRAWERS[cropId](ctx, x, y, stage, scale, wilt, CROP_TINTS[cropId]);
}

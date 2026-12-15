// Stromeček složený z hotových úloh – náhled vpravo i obrázek na konci.
import { LEVELS } from './levels.js?v=2';
import { bboxOf, drawOps } from './turtle.js?v=2';

// Svět stromečku: x -100..100, y -10..262 (y nahoru, 0 = zem)
const WORLD = { x0: -104, x1: 104, y0: -14, y1: 262 };

export function sceneTransform(x, y, w, h) {
  const k = Math.min(w / (WORLD.x1 - WORLD.x0), h / (WORLD.y1 - WORLD.y0));
  return { ox: x + w / 2 - ((WORLD.x0 + WORLD.x1) / 2) * k, oy: y + h / 2 + ((WORLD.y0 + WORLD.y1) / 2) * k, k };
}

// Převod souřadnic kresby z úlohy do souřadnic stromečku
export function placeOf(level, ops) {
  const bb = bboxOf(ops);
  const m = Math.max(bb.w, bb.h) || 1;
  const k = level.place.size / m;
  return { k, tx: level.place.cx - bb.cx * k, ty: level.place.cy - bb.cy * k, bb };
}
export function itemTf(tf, pl) { return { ox: tf.ox + pl.tx * tf.k, oy: tf.oy - pl.ty * tf.k, k: pl.k * tf.k }; }

// deterministický „sníh“
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function drawScene(ctx, x, y, w, h, done, o = {}) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#1b3270'; ctx.fillRect(x, y, w, h);
  const r = rnd(o.seed || 7);
  for (let i = 0; i < (o.flakes || 70); i++) {
    const fx = x + r() * w, fy = y + r() * h * 0.86, fr = 0.6 + r() * (o.flakeSize || 1.6);
    ctx.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.fill();
  }
  const tf = sceneTransform(x, y, w, h);
  // zem
  ctx.fillStyle = '#f4f6fb';
  ctx.beginPath(); ctx.ellipse(tf.ox, tf.oy + 6 * tf.k, 150 * tf.k, 22 * tf.k, 0, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
  ctx.fillRect(x, tf.oy + 6 * tf.k, w, h);

  const order = LEVELS.filter((l) => done[l.id] || (o.ghost && o.ghost.level === l))
    .sort((a, b) => zOf(a) - zOf(b));
  for (const lv of order) {
    const item = done[lv.id];
    if (item && !(o.hide === lv.id)) drawItem(ctx, tf, lv, item.ops, o);
    if (o.ghost && o.ghost.level === lv && o.ghost.ops) drawGhost(ctx, tf, lv, o.ghost.ops, o.ghost.alpha);
  }
  ctx.restore();
  return tf;
}
function zOf(l) { if (l.role === 'tree') return l.z; if (l.role === 'gift') return 10; if (l.role === 'star') return 30; return 20; }

function drawItem(ctx, tf, lv, ops, o) {
  const pl = placeOf(lv, ops);
  const t = itemTf(tf, pl);
  if (lv.role === 'star') {
    const cx = tf.ox + lv.place.cx * tf.k, cy = tf.oy - lv.place.cy * tf.k, rr = lv.place.size * 0.9 * tf.k;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
    g.addColorStop(0, 'rgba(255,214,90,.55)'); g.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fill();
  }
  if (lv.decor === 'bauble') {
    const topY = tf.oy - (pl.ty + pl.bb.y1 * pl.k) * tf.k, cx = tf.ox + (pl.tx + pl.bb.cx * pl.k) * tf.k, s = tf.k;
    ctx.strokeStyle = '#e9edf6'; ctx.lineWidth = Math.max(1, 0.8 * s);
    ctx.beginPath(); ctx.arc(cx, topY - 4.2 * s, 1.6 * s, 0, 7); ctx.stroke();
    ctx.fillStyle = '#d9b44a'; ctx.fillRect(cx - 3 * s, topY - 2.8 * s, 6 * s, 3.4 * s);
  }
  const isOrn = lv.role === 'orn';
  drawOps(ctx, ops, t, { widthScale: isOrn ? 0.32 * tf.k : pl.k * tf.k, minWidth: isOrn ? 1 : 0.8, halo: isOrn ? 1.4 * (o.haloScale || 1) : 0 });
  if (lv.decor === 'gift') {
    const X = (wx) => tf.ox + (pl.tx + wx * pl.k) * tf.k, Y = (wy) => tf.oy - (pl.ty + wy * pl.k) * tf.k;
    const bb = pl.bb, rw = Math.max(1.5, 5 * pl.k * tf.k);
    ctx.strokeStyle = lv.ribbon; ctx.lineWidth = rw; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(X(bb.cx), Y(bb.y0)); ctx.lineTo(X(bb.cx), Y(bb.y1));
    ctx.moveTo(X(bb.x0), Y(bb.cy)); ctx.lineTo(X(bb.x1), Y(bb.cy)); ctx.stroke();
    const bx = X(bb.cx), by = Y(bb.y1), bs = rw * 1.6;
    ctx.lineWidth = rw * 0.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(bx - bs, by - bs * 0.55, bs, bs * 0.6, -0.4, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bx + bs, by - bs * 0.55, bs, bs * 0.6, 0.4, 0, 7); ctx.stroke();
  }
}

function drawGhost(ctx, tf, lv, ops, alpha = 0.7) {
  const pl = placeOf(lv, ops);
  const t = itemTf(tf, pl);
  ctx.save(); ctx.globalAlpha = alpha; ctx.setLineDash([4, 4]); ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
  for (const op of ops) if (op.t === 'l') {
    ctx.beginPath(); ctx.moveTo(t.ox + op.a[0] * t.k, t.oy - op.a[1] * t.k); ctx.lineTo(t.ox + op.b[0] * t.k, t.oy - op.b[1] * t.k); ctx.stroke();
  }
  ctx.restore();
}

// Kde na stránce bude kresba úlohy po přistání (pro animaci letu)
export function landingRect(canvasRect, cssW, cssH, lv, ops) {
  const tf = sceneTransform(0, 0, cssW, cssH);
  const pl = placeOf(lv, ops); const t = itemTf(tf, pl);
  return { x: canvasRect.left + t.ox + pl.bb.x0 * t.k, y: canvasRect.top + t.oy - pl.bb.y1 * t.k, w: pl.bb.w * t.k, h: pl.bb.h * t.k };
}

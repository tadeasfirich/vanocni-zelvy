// Želva: rozbalení programu na jednotlivé příkazy, kreslení a porovnání se vzorem.
import { COLORS, F, B, L, R } from './levels.js?v=2';

export const MAX_STEPS = 6000;

// Rozbalí program na primitivní příkazy. Každý nese id bloku, ze kterého vznikl.
export function* expand(prog) {
  for (const b of prog) {
    const id = b.id;
    switch (b.k) {
      case 'move': yield { op: 'move', d: num(b.d) * (b.dir === B ? -1 : 1), id }; break;
      case 'turn': yield { op: 'turn', a: num(b.a) * (b.dir === R ? -1 : 1), id }; break;
      case 'repeat': {
        const n = Math.max(0, Math.min(1000, Math.floor(num(b.n))));
        for (let i = 0; i < n; i++) yield* expand(b.body || []);
        break;
      }
      case 'call': {
        const s = num(b.s);
        const sides = b.shape === 'trojúhelník' ? 3 : 4;
        const ang = 360 / sides;
        for (let i = 0; i < sides; i++) { yield { op: 'move', d: s, id }; yield { op: 'turn', a: ang, id }; }
        break;
      }
      case 'color': yield { op: 'color', c: COLORS[b.c] || b.c, id }; break;
      case 'up': yield { op: 'pen', down: false, id }; break;
      case 'down': yield { op: 'pen', down: true, id }; break;
    }
  }
}
function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }

export class Turtle {
  constructor(opts) { this.opts = opts; this.reset(); }
  reset() {
    const o = this.opts;
    this.x = o.x || 0; this.y = o.y || 0; this.h = o.h || 0;
    this.pen = true; this.color = o.pen || o.stroke || '#2A4B9B';
    this.ops = []; this.poly = [];
  }
  strokeColor() { return this.color === 'duha' ? `hsl(${((this.h % 360) + 360) % 360},78%,48%)` : this.color; }
  // Provede příkaz okamžitě; vrátí nově vzniklé operace kreslení.
  apply(cmd) {
    const out = [];
    if (cmd.op === 'move') {
      const rad = this.h * Math.PI / 180;
      const nx = this.x + cmd.d * Math.cos(rad), ny = this.y + cmd.d * Math.sin(rad);
      if (this.pen && Math.abs(cmd.d) > 1e-9) {
        const line = { t: 'l', a: [this.x, this.y], b: [nx, ny], c: this.strokeColor(), w: this.opts.width || 3 };
        this.ops.push(line); out.push(line);
        if (!this.poly.length) this.poly.push([this.x, this.y]);
        this.poly.push([nx, ny]);
        const p0 = this.poly[0];
        if (this.opts.fill && this.poly.length >= 4 && Math.hypot(nx - p0[0], ny - p0[1]) < 0.6 && Math.abs(area(this.poly)) > 20) {
          const fill = { t: 'f', pts: this.poly.slice(0, -1), c: this.opts.fill, s: this.opts.stroke, born: performance.now() };
          this.ops.push(fill); out.push(fill);
          this.poly = [];
        }
      } else if (!this.pen) { this.poly = []; }
      this.x = nx; this.y = ny;
    } else if (cmd.op === 'turn') {
      this.h += cmd.a;
    } else if (cmd.op === 'color') {
      this.color = cmd.c;
    } else if (cmd.op === 'pen') {
      this.pen = cmd.down; this.poly = [];
    }
    return out;
  }
}

function area(pts) { let s = 0; for (let i = 0; i < pts.length - 1; i++) s += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1]; return s / 2; }

export function runHeadless(prog, opts) {
  const t = new Turtle(opts); let n = 0;
  for (const c of expand(prog)) { t.apply(c); if (++n > MAX_STEPS) break; }
  return t;
}

export function bboxOf(ops) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (p) => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); };
  for (const o of ops) { if (o.t === 'l') { add(o.a); add(o.b); } else if (o.t === 'f') o.pts.forEach(add); }
  if (x0 === Infinity) return { x0: 0, y0: 0, x1: 0, y1: 0, w: 0, h: 0, cx: 0, cy: 0 };
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

// Kreslí operace. tf = {ox, oy, k} převádí svět (y nahoru) na plátno.
export function drawOps(ctx, ops, tf, o = {}) {
  const X = (p) => tf.ox + p[0] * tf.k, Y = (p) => tf.oy - p[1] * tf.k;
  const lw = (w) => Math.max(o.minWidth || 1, (w || 3) * (o.widthScale || tf.k));
  const now = performance.now();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.halo) {
    ctx.strokeStyle = 'rgba(255,255,255,.92)';
    for (const op of ops) if (op.t === 'l') { ctx.lineWidth = lw(op.w) + o.halo; seg(ctx, X(op.a), Y(op.a), X(op.b), Y(op.b)); }
  }
  for (const op of ops) {
    if (op.t === 'l') {
      ctx.strokeStyle = op.c; ctx.lineWidth = lw(op.w);
      seg(ctx, X(op.a), Y(op.a), X(op.b), Y(op.b));
    } else if (op.t === 'f') {
      const age = op.born ? Math.min(1, (now - op.born) / 450) : 1;
      ctx.save(); ctx.globalAlpha = age;
      ctx.beginPath(); op.pts.forEach((p, i) => i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))); ctx.closePath();
      ctx.fillStyle = op.c; ctx.fill('nonzero');
      ctx.strokeStyle = op.s || op.c; ctx.lineWidth = lw(3); ctx.stroke();
      ctx.restore();
    }
  }
}
function seg(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
export function fillsAnimating(ops) { const now = performance.now(); return ops.some((o) => o.t === 'f' && o.born && now - o.born < 460); }

// Porovnání kresby se vzorem přes masky pixelů. Vrací přesnost (co nakreslil, je ve vzoru)
// a úplnost (co je ve vzoru, nakreslil).
const MS = 400;
let maskCanvas;
function mask(ops, width) {
  if (!maskCanvas) { maskCanvas = document.createElement('canvas'); maskCanvas.width = MS; maskCanvas.height = MS; }
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, MS, MS);
  ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = width;
  for (const op of ops) if (op.t === 'l') seg(ctx, MS / 2 + op.a[0], MS / 2 - op.a[1], MS / 2 + op.b[0], MS / 2 - op.b[1]);
  const d = ctx.getImageData(0, 0, MS, MS).data; const m = new Uint8Array(MS * MS);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  return m;
}
export function compare(target, attempt) {
  const lines = attempt.filter((o) => o.t === 'l');
  if (!lines.length) return { precision: 0, recall: 0, empty: true };
  const outside = lines.some((o) => [o.a, o.b].some((p) => Math.abs(p[0]) > 199 || Math.abs(p[1]) > 199));
  const T = mask(target, 2), Tw = mask(target, 6), A = mask(attempt, 2), Aw = mask(attempt, 6);
  let a = 0, aIn = 0, t = 0, tIn = 0;
  for (let i = 0; i < T.length; i++) {
    if (A[i]) { a++; if (Tw[i]) aIn++; }
    if (T[i]) { t++; if (Aw[i]) tIn++; }
  }
  return { precision: outside ? 0 : (a ? aIn / a : 0), recall: t ? tIn / t : 0 };
}

// Želva shora: krunýř, hlava, čtyři nohy.
export function drawTurtle(ctx, x, y, headingDeg, size, color = '#1f9d55') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-headingDeg * Math.PI / 180);
  const s = size / 20;
  ctx.fillStyle = '#7cc68f'; ctx.strokeStyle = '#14171f'; ctx.lineWidth = 1.2 * s;
  for (const [lx, ly] of [[5, 6.5], [5, -6.5], [-5, 6.5], [-5, -6.5]]) { ctx.beginPath(); ctx.ellipse(lx * s, ly * s, 2.6 * s, 2 * s, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(10 * s, 0, 3.2 * s, 2.7 * s, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-8.6 * s, 0, 1.8 * s, 1 * s, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(0, 0, 7.6 * s, 6.4 * s, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1 * s;
  ctx.beginPath(); ctx.moveTo(-3 * s, -4 * s); ctx.lineTo(3 * s, -4 * s); ctx.lineTo(4.5 * s, 0); ctx.lineTo(3 * s, 4 * s); ctx.lineTo(-3 * s, 4 * s); ctx.lineTo(-4.5 * s, 0); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#14171f';
  for (const ey of [-1.2, 1.2]) { ctx.beginPath(); ctx.arc(11.4 * s, ey * s, .6 * s, 0, 7); ctx.fill(); }
  ctx.restore();
}

export { F, B, L, R };

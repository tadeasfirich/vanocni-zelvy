// Vánoční obrázek ke stažení: stromeček, vlevo dole jméno a kam žák došel, vpravo přáníčko.
import { LEVELS, CHAPTERS } from './levels.js?v=2';
import { drawScene } from './tree.js?v=2';
import { drawTurtle } from './turtle.js?v=2';
import { CONFIG } from './config.js?v=2';

export const CARD_W = 1600, CARD_H = 1000;

export function progressInfo(p) {
  const doneIds = LEVELS.filter((l) => p.done[l.id]);
  const last = doneIds[doneIds.length - 1];
  const ch = last ? CHAPTERS.find((c) => c.id === last.ch) : null;
  return { count: doneIds.length, total: LEVELS.length, last, ch,
    label: last ? (ch.name === last.title ? last.title : `${ch.name} – ${last.title}`) : 'Teprve začínám' };
}

function wish(p) {
  const n = progressInfo(p).count;
  const a = n >= 18 ? 'Zvládnutý je i bonus se správnými úhly: devítihvězda i duhová hvězda z kosočtverců. Úhly nehádáš, ale počítáš – tak pracují opravdoví programátoři.'
    : n >= 14 ? 'Dnes to došlo až k mistrovským ozdobám: opakování uvnitř opakování. Na takovou úroveň jsou pyšní i starší spolužáci.'
    : n >= 11 ? 'Stromeček je ozdobený a pod ním leží dárky. Opakování s posunem ti jde – z obyčejného čtverce umíš vykouzlit ozdobu.'
      : n >= 5 ? 'Tvoje želva dnes nakreslila stromeček, posadila na něj hvězdu a naučila se opakovat. Kdo umí opakování, ušetří spoustu práce.'
        : 'Tvoje želva dnes udělala první kroky a stromeček už roste. Přesně takhle začínal každý programátor.';
  return [a, 'Přeju ti klidné Vánoce, hodně sněhu a v novém roce spoustu chuti zkoušet nové věci.', 'A až budeš balit dárky, vzpomeň si: co se opakuje, to se dá naprogramovat.'];
}

function wrap(ctx, text, maxW) {
  text = text.replace(/(?<=^|\s)([aikosuvzAIKOSUVZ]) /g, '$1\u00a0');
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function spaced(ctx, text, x, y, spacing) {
  let cx = x; for (const ch of text) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + spacing; }
}

export async function renderCard(p) {
  try { await Promise.all([document.fonts.load('700 40px Carlito'), document.fonts.load('400 20px Carlito')]); } catch (e) { /* offline */ }
  const c = document.createElement('canvas'); c.width = CARD_W; c.height = CARD_H;
  const ctx = c.getContext('2d');
  const FONT = 'Carlito, "Segoe UI", Arial, sans-serif', MONO = '"DejaVu Sans Mono", Consolas, monospace';
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, CARD_W, CARD_H);
  // levá část: stromeček
  const LW = 980;
  drawScene(ctx, 0, 0, LW, CARD_H - 150, p.done, { flakes: 230, flakeSize: 2.6, seed: 11, haloScale: 2.2 });
  ctx.fillStyle = '#f4f6fb'; ctx.fillRect(0, CARD_H - 150, LW, 150);
  // vlevo dole: jméno a postup
  const info = progressInfo(p);
  ctx.fillStyle = '#2A4B9B'; ctx.font = `400 17px ${MONO}`;
  spaced(ctx, `VÁNOČNÍ ŽELVY${p.cls ? ' – ' + p.cls.toUpperCase() : ''}`, 56, CARD_H - 104, 3);
  ctx.fillStyle = '#14171f'; ctx.font = `700 50px ${FONT}`; ctx.fillText(p.name, 54, CARD_H - 56);
  ctx.fillStyle = '#5a6172'; ctx.font = `400 22px ${FONT}`;
  ctx.fillText(`Vyřešeno ${info.count} z ${info.total} úloh – nejdál: ${info.label}`, 56, CARD_H - 22);
  // progress tečky
  let dx = LW - 56 - LEVELS.length * 22;
  for (const l of LEVELS) {
    ctx.beginPath(); ctx.arc(dx + 8, CARD_H - 70, 7, 0, 7);
    if (p.done[l.id]) { ctx.fillStyle = '#2A4B9B'; ctx.fill(); } else { ctx.strokeStyle = '#b9c0ce'; ctx.lineWidth = 2; ctx.stroke(); }
    dx += 22;
  }
  // čára oddělení
  ctx.fillStyle = '#14171f'; ctx.fillRect(LW, 0, 5, CARD_H);
  // pravá část: přáníčko
  const X = LW + 70, W = CARD_W - X - 64;
  ctx.fillStyle = '#2A4B9B'; ctx.font = `400 17px ${MONO}`; spaced(ctx, 'PŘÁNÍČKO PRO TEBE', X, 118, 4);
  ctx.fillStyle = '#14171f'; ctx.font = `700 64px ${FONT}`;
  ctx.fillText('Veselé', X, 196); ctx.fillText('Vánoce!', X, 262);
  ctx.fillRect(X, 296, W, 4);
  ctx.font = `400 27px ${FONT}`; ctx.fillStyle = '#23304f';
  let y = 352;
  for (const para of wish(p)) { for (const line of wrap(ctx, para, W)) { ctx.fillText(line, X, y); y += 37; } y += 18; }
  // podpis
  y = Math.max(y + 10, 800);
  ctx.fillStyle = '#14171f'; ctx.font = `700 30px ${FONT}`; ctx.fillText(CONFIG.teacherName, X, y);
  ctx.fillStyle = '#5a6172'; ctx.font = `400 23px ${FONT}`; ctx.fillText(CONFIG.teacherRole, X, y + 32);
  drawTurtle(ctx, CARD_W - 120, CARD_H - 96, 20, 78);
  ctx.fillStyle = '#8a91a1'; ctx.font = `400 13px ${MONO}`; spaced(ctx, 'INFORMATIKA – PROSINEC', X, CARD_H - 40, 2);
  return c;
}

export function fileName(p) {
  const base = p.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/\s+/g, '-');
  return `Vanocni-zelvy-${base || 'obrazek'}.png`;
}

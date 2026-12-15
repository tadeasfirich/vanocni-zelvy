/* global Blockly */
import { LEVELS, CHAPTERS, hasRepeat } from './levels.js?v=2';
import { defineBlocks, toolboxJson, programToWorkspaceJson, readProgram, countBlocks } from './blocks.js?v=2';
import { expand, Turtle, runHeadless, bboxOf, drawOps, compare, drawTurtle, MAX_STEPS, fillsAnimating } from './turtle.js?v=2';
import { drawScene, landingRect } from './tree.js?v=2';
import { renderCard, fileName, progressInfo } from './card.js?v=2';
import { loadAll, saveAll, newProfile, normKey, compactOps, storageWorks } from './store.js?v=2';
import { CONFIG } from './config.js?v=2';

const $ = (id) => document.getElementById(id);
export const APP_VERSION = '2';
const TEACHER = new URLSearchParams(location.search).has('ucitel');

const app = {
  data: loadAll(), key: null, p: null, idx: 0, lv: null, ws: null,
  start: { x: 0, y: 0, h: 0 }, target: [], view: 125, turtle: null, run: null,
  showTarget: true, ticking: false, flying: null, workCss: 400, lastHl: null
};
window.zelvy = app; // pro testy a pro učitele v konzoli

const theme = Blockly.Theme.defineTheme('zelvy', {
  base: Blockly.Themes.Classic,
  fontStyle: { family: 'Carlito, "Segoe UI", Arial, sans-serif', weight: '700', size: 13 },
  componentStyles: { workspaceBackgroundColour: '#ffffff', toolboxBackgroundColour: '#eef1f7', flyoutBackgroundColour: '#eef1f7', flyoutOpacity: 1,
    scrollbarColour: '#b9c0ce', insertionMarkerColour: '#14171f', insertionMarkerOpacity: 0.25 }
});

/* ---------------- uložení ---------------- */
function save() {
  const ok = saveAll(app.data);
  const pill = $('savePill');
  pill.classList.toggle('warn', !ok);
  pill.innerHTML = ok ? '<i class="mark ok"></i>Uloženo' : '<i class="mark bad"></i>Neukládá se';
  pill.title = ok ? 'Práce se ukládá do tohoto prohlížeče' : 'Prohlížeč nedovolil uložit. Neotvírej aplikaci v anonymním okně.';
}
function saving() { $('savePill').innerHTML = '<i class="mark wait"></i>Ukládám…'; }

/* ---------------- uvítání a profily ---------------- */
function showWelcome() {
  stopRun();
  $('shell').hidden = true; $('welcome').hidden = false;
  const list = Object.entries(app.data.profiles).sort((a, b) => (b[1].used || 0) - (a[1].used || 0));
  const box = $('profiles'); box.innerHTML = '';
  if (list.length) {
    const h = document.createElement('h2'); h.className = 'h2'; h.textContent = 'Pokračuj ve své práci'; box.append(h);
    for (const [key, p] of list.slice(0, 8)) {
      const info = progressInfo(p);
      const b = document.createElement('button'); b.className = 'row';
      b.innerHTML = `<span class="mark ${info.count ? 'ok' : 'opt'}"></span><span class="grow"><b></b><small></small></span><span class="chev"></span>`;
      b.querySelector('b').textContent = p.name;
      b.querySelector('small').textContent = `${p.cls ? p.cls + ' – ' : ''}vyřešeno ${info.count} z ${info.total}`;
      b.onclick = () => activate(key);
      box.append(b);
    }
    $('newTitle').textContent = 'Jsem tu poprvé (nebo nejsem v seznamu)';
  } else $('newTitle').textContent = 'Jsem tu poprvé';
  if (!storageWorks()) { const n = $('storageNote'); n.textContent = 'Pozor: tenhle prohlížeč neukládá. Zavři anonymní okno a otevři stránku normálně.'; n.classList.remove('muted'); }
  setTimeout(() => $('nameIn').focus(), 50);
}

$('newForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('nameIn').value.trim().replace(/\s+/g, ' ');
  if (name.length < 2) { $('nameIn').focus(); return; }
  const key = normKey(name);
  if (app.data.profiles[key]) { toast('Našel se tvůj rozdělaný stromeček – pokračuješ.'); }
  else app.data.profiles[key] = newProfile(name, $('clsIn').value);
  $('nameIn').value = ''; $('clsIn').value = '';
  activate(key);
});

function activate(key) {
  app.key = key; app.p = app.data.profiles[key]; app.data.active = key; app.p.used = Date.now();
  const before = app.p.reached || 0;
  migrate(app.p); save();
  if (app.p.reached > before && before > 0) setTimeout(() => toast('Přibyly nové bonusové úlohy. Najdeš je v mapě vpravo dole – kapitola Bonus.'), 900);
  $('welcome').hidden = true; $('shell').hidden = false;
  $('whoName').textContent = app.p.name;
  $('speed').value = app.p.speed || 3;
  requestAnimationFrame(() => { layout(); goto(Math.min(app.p.current || 0, LEVELS.length - 1), true); });
}

// Když přibudou nové úlohy, odemkne se další úloha za tou nejdál hotovou/přeskočenou.
function migrate(p) {
  p.skipped = p.skipped || {}; p.done = p.done || {}; p.ws = p.ws || {};
  let far = -1;
  LEVELS.forEach((l, i) => { if (p.done[l.id] || p.skipped[l.id]) far = i; });
  p.reached = Math.max(p.reached || 0, Math.min(far + 1, LEVELS.length - 1));
}

/* ---------------- úlohy ---------------- */
function unlocked(i) { return TEACHER || i <= (app.p.reached || 0); }

function levelSetup(lv) {
  const h = lv.startHeading || 0;
  if (!lv.solution) return { start: { x: 0, y: 0, h }, target: [] };
  const bb = bboxOf(runHeadless(lv.solution, { x: 0, y: 0, h }).ops);
  const start = { x: -bb.cx, y: -bb.cy, h };
  return { start, target: runHeadless(lv.solution, tOpts(lv, start)).ops };
}
function tOpts(lv, s) { return { x: s.x, y: s.y, h: s.h, fill: lv.fill, stroke: lv.stroke || '#2A4B9B', pen: lv.pen, width: lv.width }; }

function goto(i, fromStart = false) {
  if (!unlocked(i)) return;
  stopRun(); hideBanner();
  app.idx = i; app.lv = LEVELS[i]; app.p.current = i; save();
  const lv = app.lv, ch = CHAPTERS.find((c) => c.id === lv.ch), chIdx = CHAPTERS.indexOf(ch);
  const inCh = LEVELS.filter((l) => l.ch === lv.ch);
  $('lvlEyebrow').textContent = `${ch.name} – úloha ${inCh.indexOf(lv) + 1} z ${inCh.length}`;
  $('lvlTitle').textContent = lv.title;
  $('lvlText').textContent = lv.text;
  $('lvlGoal').textContent = lv.goal;
  $('stepPill').textContent = `úloha ${i + 1} z ${LEVELS.length}`;
  $('showTarget').parentElement.hidden = !!lv.free;
  $('solveBtn').hidden = !TEACHER || !lv.solution;
  const s = levelSetup(lv); app.start = s.start; app.target = s.target;
  // zvětšení plátna podle velikosti vzoru, ať je obrázek vždycky pořádně vidět
  const tb = bboxOf(s.target);
  app.view = lv.free ? 150 : Math.max(85, Math.min(150, Math.max(tb.w, tb.h) / 2 + 34));
  app.turtle = new Turtle(tOpts(lv, app.start));
  makeWorkspace(lv);
  renderHints();
  renderMap(); drawTree(); drawWork();
  if (!app.p.seenCh[lv.ch]) showChapter(ch, chIdx);
  else if (fromStart && app.p.done[lv.id]) toast('Tuhle úlohu už máš hotovou. Další najdeš v mapě vpravo dole.');
}

function makeWorkspace(lv) {
  if (app.ws) { app.ws.dispose(); app.ws = null; }
  defineBlocks(lv);
  app.ws = Blockly.inject($('blockly'), {
    toolbox: toolboxJson(lv.toolbox), renderer: 'zelos', theme, media: 'vendor/blockly/media/',
    trashcan: true, sounds: false, maxTrashcanContents: 0,
    zoom: { controls: true, wheel: false, startScale: window.innerWidth >= 1600 ? 1.05 : 0.85, maxScale: 1.6, minScale: 0.4 },
    move: { scrollbars: true, drag: true, wheel: true },
    grid: { spacing: 24, length: 2, colour: '#dfe3ec', snap: false }
  });
  loadWs(app.p.ws[lv.id] || programToWorkspaceJson(lv.start));
  app.ws.addChangeListener(onWsChange);
}
function loadWs(json) {
  Blockly.Events.disable();
  try { app.ws.clear(); Blockly.serialization.workspaces.load(json, app.ws); }
  catch (e) { app.ws.clear(); Blockly.serialization.workspaces.load(programToWorkspaceJson(app.lv.start), app.ws); }
  finally { Blockly.Events.enable(); }
}
function onWsChange(e) {
  if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING) return;
  clearTimeout(app.saveT); saving();
  app.saveT = setTimeout(() => { app.p.ws[app.lv.id] = Blockly.serialization.workspaces.save(app.ws); save(); }, 300);
  if (app.run) stopRun();
  const b = $('banner'); if (!b.hidden && !b.classList.contains('ok')) hideBanner();
}

/* ---------------- plátno se želvou ---------------- */
function layout() {
  const st = $('stage').getBoundingClientRect();
  const s = Math.floor(Math.max(220, Math.min(st.width, st.height)));
  const dpr = window.devicePixelRatio || 1, c = $('work');
  c.style.width = s + 'px'; c.style.height = s + 'px'; c.width = Math.round(s * dpr); c.height = Math.round(s * dpr);
  app.workCss = s;
  const tc = $('tree'), tw = tc.clientWidth || 260;
  const stacked = window.innerWidth <= 1100, avail = tc.parentElement.clientHeight;
  const th = stacked ? tw * 1.2 : Math.max(170, Math.min(tw * 1.2, avail * 0.5));
  tc.style.height = th + 'px'; tc.width = Math.round(tw * dpr); tc.height = Math.round(th * dpr);
  if (app.ws) Blockly.svgResize(app.ws);
  drawWork(); drawTree();
}
window.addEventListener('resize', () => { clearTimeout(app.rz); app.rz = setTimeout(layout, 80); });

function drawWork() {
  const c = $('work'); if (!c.width || !app.turtle) return;
  const ctx = c.getContext('2d'), W = c.width, dpr = W / app.workCss, k = W / (2 * app.view);
  const tf = { ox: W / 2, oy: W / 2, k };
  ctx.clearRect(0, 0, W, W);
  ctx.fillStyle = '#d3d8e3';
  const g = Math.floor(app.view / 20) * 20;
  for (let gx = -g; gx <= g; gx += 20) for (let gy = -g; gy <= g; gy += 20) ctx.fillRect(tf.ox + gx * k - dpr, tf.oy - gy * k - dpr, 2 * dpr, 2 * dpr);
  if (app.showTarget && app.target.length) {
    ctx.save(); ctx.setLineDash([7 * dpr, 6 * dpr]); ctx.strokeStyle = '#b9c0ce'; ctx.lineWidth = 3.2 * dpr; ctx.lineCap = 'round';
    for (const o of app.target) if (o.t === 'l') { ctx.beginPath(); ctx.moveTo(tf.ox + o.a[0] * k, tf.oy - o.a[1] * k); ctx.lineTo(tf.ox + o.b[0] * k, tf.oy - o.b[1] * k); ctx.stroke(); }
    ctx.restore();
  }
  // start
  ctx.strokeStyle = '#2A4B9B'; ctx.lineWidth = 1.5 * dpr; ctx.setLineDash([3 * dpr, 3 * dpr]);
  ctx.beginPath(); ctx.arc(tf.ox + app.start.x * k, tf.oy - app.start.y * k, 9 * dpr, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  const t = app.turtle;
  drawOps(ctx, t.ops, tf, { widthScale: k * 0.75 });
  // rozpracovaný příkaz
  let x = t.x, y = t.y, h = t.h;
  const r = app.run;
  if (r && r.cmd && r.dur > 0) {
    const p = Math.min(1, (performance.now() - r.t0) / r.dur), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    if (r.cmd.op === 'move') {
      const rad = h * Math.PI / 180; x = t.x + r.cmd.d * e * Math.cos(rad); y = t.y + r.cmd.d * e * Math.sin(rad);
      if (t.pen) { ctx.strokeStyle = t.strokeColor(); ctx.lineWidth = (t.opts.width || 3) * k * 0.75; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tf.ox + t.x * k, tf.oy - t.y * k); ctx.lineTo(tf.ox + x * k, tf.oy - y * k); ctx.stroke(); }
    } else if (r.cmd.op === 'turn') h = t.h + r.cmd.a * e;
  }
  ctx.globalAlpha = t.pen ? 1 : 0.55;
  drawTurtle(ctx, tf.ox + x * k, tf.oy - y * k, h, 24 * k * app.view / 125);
  ctx.globalAlpha = 1;
}

/* ---------------- běh programu ---------------- */
function speedDur() { return [700, 320, 130, 40, 0][(app.p.speed || 3) - 1]; }
function take(r) {
  if ('pending' in r) { const v = r.pending; delete r.pending; return v; }
  const n = r.gen.next(); if (n.done) return null;
  if (++r.steps > MAX_STEPS) { r.overflow = true; return null; }
  return n.value;
}
function peek(r) { if (!('pending' in r)) r.pending = take(r); return r.pending; }

function startRun(mode) {
  stopRun();
  hideBanner();
  const { prog, loose, hasStart } = readProgram(app.ws);
  app.turtle = new Turtle(tOpts(app.lv, app.start));
  app.run = { gen: expand(prog), prog, loose, hasStart, mode, cmd: null, steps: 0 };
  setRunUi();
}
function stopRun() {
  if (!app.run) return;
  app.run = null; highlight(null); setRunUi(); drawWork();
}
function setRunUi() {
  const running = app.run && app.run.mode === 'run';
  const b = $('runBtn'); b.textContent = running ? 'Zastavit' : 'Spustit'; b.classList.toggle('stop', !!running);
  $('stepBtn').disabled = !!running;
}
function highlight(id) {
  if (!app.ws || app.lastHl === id) return;
  app.lastHl = id;
  try { app.ws.highlightBlock(id || null); } catch (e) { /* blok už neexistuje */ }
}
function beginCmd(r, cmd, dur) {
  r.cmd = cmd; r.t0 = performance.now();
  r.dur = cmd.op === 'move' ? dur : cmd.op === 'turn' ? dur * 0.55 : 0;
  highlight(cmd.id);
}
function ensureTick() { if (!app.ticking) { app.ticking = true; requestAnimationFrame(tick); } }

function tick(now) {
  const r = app.run;
  if (r && r.mode === 'run') {
    const dur = speedDur();
    if (dur === 0) {
      let c, last = null;
      for (let i = 0; i < 30; i++) { c = take(r); if (!c) break; app.turtle.apply(c); last = c; }
      if (last) highlight(last.id);
      if (!c) finishRun();
    } else {
      for (let guard = 0; guard < 50; guard++) {
        if (!r.cmd) { const c = take(r); if (!c) { finishRun(); break; } beginCmd(r, c, dur); }
        if (r.cmd && (r.dur <= 0 || now - r.t0 >= r.dur)) { app.turtle.apply(r.cmd); r.cmd = null; continue; }
        break;
      }
    }
  } else if (r && r.mode === 'step' && r.cmd) {
    if (now - r.t0 >= r.dur) {
      app.turtle.apply(r.cmd); r.cmd = null;
      if (peek(r) === null) finishRun();
    }
  }
  drawWork();
  if (app.run || fillsAnimating(app.turtle.ops)) requestAnimationFrame(tick); else app.ticking = false;
}

function stepOnce() {
  if (!app.run || app.run.mode !== 'step') startRun('step');
  const r = app.run;
  if (r.cmd) { app.turtle.apply(r.cmd); r.cmd = null; }
  let c = take(r);
  while (c && c.op !== 'move' && c.op !== 'turn') { app.turtle.apply(c); highlight(c.id); c = take(r); }
  if (!c) { finishRun(); drawWork(); return; }
  beginCmd(r, c, 380);
  ensureTick();
}

function finishRun() {
  const r = app.run; if (!r) return;
  app.run = null; setRunUi();
  setTimeout(() => highlight(null), 350);
  evaluate(r);
}

/* ---------------- vyhodnocení ---------------- */
const CHEERS = ['Povedlo se!', 'Paráda!', 'Přesně podle vzoru!', 'Výborně!', 'Sedí to!'];
function evaluate(r) {
  const lv = app.lv, ops = app.turtle.ops, p = app.p;
  const looseNote = r.loose ? ' Pozor: některé bloky nejsou přicvaknuté pod start, želva je přeskočila.' : '';
  if (r.overflow) return banner('fail', 'Želva se zamotala', `Program má přes ${MAX_STEPS} kroků. Zkus menší čísla v opakování.`);
  if (lv.free) {
    const lines = ops.filter((o) => o.t === 'l').length;
    if (!lines) return banner('fail', 'Plátno je prázdné', 'Želva nic nenakreslila. Je pero dole a jsou bloky pod startem?' + looseNote);
    if (!hasRepeat(r.prog)) return banner('info', 'Hezké!', 'Jediná podmínka je opakování. Přidej do programu blok opakuj.');
    return banner('info', 'Tvoje ozdoba', `Želva udělala ${r.steps} kroků, tvůj program má ${countBlocks(r.prog)} bloků. Pověsíš ji na stromek? Můžeš ji i dál vylepšovat.`,
      [{ label: 'Pověsit na stromek', cls: 'primary', fn: () => complete(r) }, { label: 'Ještě upravím', cls: 'ghost', fn: hideBanner }]);
  }
  const cmp = compare(app.target, ops);
  const pass = cmp.precision >= 0.98 && cmp.recall >= 0.98;
  if (pass && lv.requireRepeat && !hasRepeat(r.prog)) return banner('info', 'Obrázek sedí!', 'Ještě to zkus s blokem opakuj – program bude kratší a přehlednější.');
  if (pass) return complete(r);
  p.fails[lv.id] = (p.fails[lv.id] || 0) + 1; save();
  let msg;
  if (cmp.empty && emptyRepeat(r.prog)) msg = 'Blok opakuj je prázdný. Vlož do něj bloky, které se mají opakovat – musí zacvaknout dovnitř.';
  else if (cmp.empty) msg = r.hasStart && !r.prog.length ? 'Pod blokem start nic není. Přetáhni bloky zleva a přicvakni je pod start.' : 'Želva nic nenakreslila. Jsou bloky přicvaknuté pod startem?';
  else msg = (lv.diagnose && lv.diagnose(r.prog)) ||
    (cmp.precision >= 0.98 ? 'Všechno, co želva nakreslila, sedí na vzor. Jen ještě kus chybí – dokresli zbytek.'
      : 'Želva vyjela mimo šedý vzor. Podívej se, kde se odchýlila – tam je chybná délka nebo úhel. Pomůže i tlačítko Další krok.');
  const fails = p.fails[lv.id];
  const btns = [{ label: 'Zkusit znovu', cls: 'ghost', fn: hideBanner }];
  if (fails >= 2 && (p.hints[lv.id] || 0) < lv.hints.length) btns.unshift({ label: 'Ukaž nápovědu', cls: 'primary', fn: () => { nextHint(); hideBanner(); } });
  if (fails >= 3 && app.idx < LEVELS.length - 1 && !p.done[lv.id]) btns.push({ label: 'Přeskočit úlohu', cls: 'ghost', fn: skip });
  banner('fail', 'Ještě ne', msg + looseNote, btns);
}

function emptyRepeat(prog) { return prog.some((b) => b.k === 'repeat' && (!b.body.length || emptyRepeat(b.body))); }

function complete(r) {
  const lv = app.lv, p = app.p;
  const ops = app.turtle.ops;
  p.done[lv.id] = { ops: compactOps(ops), at: Date.now() };
  delete p.skipped[lv.id];
  p.reached = Math.max(p.reached || 0, Math.min(app.idx + 1, LEVELS.length - 1));
  save(); renderMap();
  const where = lv.where || { tree: 'Patro letí na stromek.', star: 'Hvězda svítí na špičce.', orn: 'Ozdoba visí na stromku.', gift: 'Dárek je pod stromkem.' }[lv.role];
  const blocks = countBlocks(r.prog);
  const stat = hasRepeat(r.prog) ? ` Želva udělala ${r.steps} kroků, a tvůj program přitom má jen ${blocks} ${blocks < 5 ? 'bloky' : 'bloků'}.` : '';
  const last = app.idx >= LEVELS.length - 1;
  const btns = last ? [{ label: 'Odevzdat práci', cls: 'primary', fn: openFinish }]
    : [{ label: 'Další úloha', cls: 'primary', fn: () => goto(app.idx + 1) }, { label: 'Zůstat a zkoušet', cls: 'ghost', fn: hideBanner }];
  banner('ok', lv.free ? 'Krásná ozdoba!' : CHEERS[Math.floor(Math.random() * CHEERS.length)], where + stat, btns);
  flyToTree(lv, ops).then(drawTree);
}

function skip() {
  const p = app.p; p.skipped[app.lv.id] = true;
  p.reached = Math.max(p.reached || 0, app.idx + 1); save();
  goto(app.idx + 1);
  toast('Úloha je přeskočená. Kdykoli se k ní vrátíš přes mapu vpravo.');
}

/* ---------------- zpráva přes plátno ---------------- */
function banner(kind, title, msg, buttons = []) {
  const b = $('banner'); b.className = 'banner ' + kind; b.hidden = false; b.innerHTML = '';
  const e = document.createElement('div'); e.className = 'eyebrow'; e.textContent = kind === 'ok' ? 'Hotovo' : kind === 'fail' ? 'Zkus to znovu' : 'Poznámka';
  const h = document.createElement('h3'); h.textContent = title;
  const m = document.createElement('div'); m.className = 'msg'; m.textContent = msg;
  b.append(e, h, m);
  if (!buttons.length) buttons = [{ label: 'Rozumím', cls: 'ghost', fn: hideBanner }];
  const row = document.createElement('div'); row.className = 'btn-row';
  for (const bt of buttons) { const x = document.createElement('button'); x.className = 'btn small ' + (bt.cls || ''); x.textContent = bt.label; x.onclick = bt.fn; row.append(x); }
  b.append(row);
  const first = row.querySelector('.primary'); if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
}
function hideBanner() { $('banner').hidden = true; }

/* ---------------- let na stromek ---------------- */
function flyToTree(lv, ops) {
  return new Promise((res) => {
    const bb = bboxOf(ops);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || (!bb.w && !bb.h)) return res();
    const c = $('work'), cr = c.getBoundingClientRect(), css = app.workCss, k = css / (2 * app.view), pad = 8;
    const dpr = window.devicePixelRatio || 1;
    const sx = cr.left + css / 2 + bb.x0 * k - pad, sy = cr.top + css / 2 - bb.y1 * k - pad;
    const sw = bb.w * k + 2 * pad, sh = bb.h * k + 2 * pad;
    const fc = document.createElement('canvas'); fc.className = 'flyer';
    fc.width = Math.ceil(sw * dpr); fc.height = Math.ceil(sh * dpr); fc.style.width = sw + 'px'; fc.style.height = sh + 'px';
    fc.style.left = sx + 'px'; fc.style.top = sy + 'px';
    drawOps(fc.getContext('2d'), ops.map((o) => ({ ...o, born: 0 })), { ox: (pad - bb.x0 * k) * dpr, oy: (pad + bb.y1 * k) * dpr, k: k * dpr }, { widthScale: k * dpr * 0.75 });
    document.body.append(fc);
    const tr = $('tree').getBoundingClientRect();
    const dest = landingRect(tr, tr.width, tr.height, lv, ops);
    const s = bb.w >= bb.h ? dest.w / (bb.w * k) : dest.h / (bb.h * k);
    const dx = dest.x - sx - pad * s, dy = dest.y - sy - pad * s;
    app.flying = lv.id; drawTree();
    const anim = fc.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(${(1 + s) / 2 * 1.08})`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 1 }
    ], { duration: 1150, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    anim.onfinish = () => {
      fc.remove(); app.flying = null; drawTree();
      const sp = document.createElement('div'); sp.className = 'spark';
      const d = Math.max(24, Math.max(dest.w, dest.h) * 1.2);
      Object.assign(sp.style, { left: dest.x + dest.w / 2 - d / 2 + 'px', top: dest.y + dest.h / 2 - d / 2 + 'px', width: d + 'px', height: d + 'px' });
      document.body.append(sp); setTimeout(() => sp.remove(), 800);
      res();
    };
  });
}

/* ---------------- stromeček a mapa ---------------- */
function drawTree() {
  const c = $('tree'); if (!c.width || !app.p) return;
  const ctx = c.getContext('2d');
  const ghost = app.lv && !app.p.done[app.lv.id] && app.target.length ? { level: app.lv, ops: app.target, alpha: 0.8 } : null;
  drawScene(ctx, 0, 0, c.width, c.height, app.p.done, { ghost, hide: app.flying, flakes: 60, seed: 3 });
}

function renderMap() {
  const m = $('map'); m.innerHTML = '';
  for (const ch of CHAPTERS) {
    const lvls = LEVELS.filter((l) => l.ch === ch.id);
    const done = lvls.filter((l) => app.p.done[l.id]).length;
    const box = document.createElement('div'); box.className = 'map-ch';
    box.innerHTML = `<h3><span></span><span class="num">${done}/${lvls.length}</span></h3><div class="map-dots"></div>`;
    box.querySelector('h3 span').textContent = ch.name;
    const dots = box.querySelector('.map-dots');
    lvls.forEach((l, j) => {
      const i = LEVELS.indexOf(l);
      const d = document.createElement('button'); d.className = 'dot'; d.textContent = j + 1;
      d.title = l.title + (app.p.done[l.id] ? ' – hotovo' : app.p.skipped[l.id] ? ' – přeskočeno' : '');
      if (app.p.done[l.id]) d.classList.add('done'); else if (app.p.skipped[l.id]) d.classList.add('skip'); else if (unlocked(i)) d.classList.add('open');
      if (i === app.idx) d.classList.add('cur');
      d.disabled = !unlocked(i);
      d.onclick = () => goto(i);
      dots.append(d);
    });
    m.append(box);
  }
}

/* ---------------- nápovědy ---------------- */
function renderHints() {
  const n = app.p.hints[app.lv.id] || 0, hs = app.lv.hints || [];
  const box = $('hintBox'); box.innerHTML = '';
  hs.slice(0, n).forEach((h, i) => { const p = document.createElement('p'); p.innerHTML = `<b>${i + 1}/${hs.length}</b>`; p.append(document.createTextNode(h)); box.append(p); });
  box.hidden = n === 0;
  const b = $('hintBtn'); b.disabled = n >= hs.length;
  b.textContent = n >= hs.length ? 'Nápovědy jsou venku' : `Nápověda ${n + 1}/${hs.length}`;
  if (app.ws) setTimeout(() => Blockly.svgResize(app.ws), 0);
}
function nextHint() { app.p.hints[app.lv.id] = Math.min((app.p.hints[app.lv.id] || 0) + 1, app.lv.hints.length); save(); renderHints(); }

/* ---------------- okna ---------------- */
function openDialog(build, wide = false) {
  const d = $('dialog'); d.className = 'dialog' + (wide ? ' wide' : ''); d.innerHTML = '';
  build(d); $('overlay').hidden = false;
  const f = d.querySelector('.btn.primary'); if (f) setTimeout(() => f.focus(), 30);
}
function closeDialog() { $('overlay').hidden = true; }
$('overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay' && !$('dialog').dataset.sticky) closeDialog(); });

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

function showChapter(ch, chIdx) {
  openDialog((d) => {
    d.append(el('div', 'eyebrow', `Kapitola ${chIdx + 1} z ${CHAPTERS.length}`), el('h2', 'dlg-title', ch.name), el('p', '', ch.story));
    const box = el('div', 'box fill'); box.append(el('h4', '', 'Co se naučíš'), el('div', '', ch.learn)); d.append(box);
    if (ch.id === 'A') {
      const how = el('div', 'box'); how.style.marginTop = '10px';
      how.append(el('h4', '', 'Jak na to'));
      const ul = el('ul'); ul.style.margin = '0'; ul.style.paddingLeft = '18px';
      ['Bloky přetahuj myší z levého pruhu a přicvakni je pod blok start.', 'Spustit – želva projde celý program. Další krok – jen jeden příkaz.', 'Želva je pomalá, zajíc rychlý. Rychlost měníš posuvníkem.', 'Šedá čárkovaná čára je vzor. Když na něj želva přesně dojede, úloha je hotová.']
        .forEach((t) => ul.append(el('li', '', t)));
      how.append(ul); d.append(how);
    }
    const b = el('button', 'btn primary wide xl', 'Jdu na to'); b.style.marginTop = '16px';
    b.onclick = () => { app.p.seenCh[ch.id] = true; save(); closeDialog(); };
    d.append(b);
  });
}

$('whoBtn').onclick = () => openDialog((d) => {
  d.append(el('div', 'eyebrow', 'Přepnout žáka'), el('h2', 'dlg-title', 'Nejsi ' + app.p.name + '?'),
    el('p', 'dlg-text', 'Práce zůstane uložená v tomhle prohlížeči. Kdo tu sedí, vybere se na úvodní obrazovce nebo napíše svoje jméno.'));
  const col = el('div', 'btn-col');
  const a = el('button', 'btn primary', 'Přepnout žáka'); a.onclick = () => { closeDialog(); showWelcome(); };
  const z = el('button', 'btn ghost', 'Zpět'); z.onclick = closeDialog;
  col.append(a, z); d.append(col);
});

/* ---------------- odevzdání ---------------- */
const REFL = [
  { v: 'Rozumím', d: 'Zvládnu to sám a umím to vysvětlit spolužákovi.', dots: '●' },
  { v: 'Skoro', d: 'Zvládnu to, když se podívám na tabuli nebo se zeptám.', dots: '●●' },
  { v: 'Ještě ne', d: 'Potřebuju, abychom si to ukázali ještě jednou.', dots: '?' }
];
function mailText() {
  const p = app.p, info = progressInfo(p), rf = p.reflection || {};
  const r = REFL.find((x) => x.v === rf.level);
  return [`Jméno: ${p.name}${p.cls ? ' (' + p.cls + ')' : ''}`,
    `Vyřešeno: ${info.count} z ${info.total} úloh, nejdál: ${info.label}`,
    `Opakování: ${r ? r.v + ' – ' + r.d : '…'}`,
    `Nejjednodušší pro mě bylo: ${rf.easy || '…'}`,
    `Nejtěžší pro mě bylo: ${rf.hard || '…'}`].join('\n');
}
async function openFinish() {
  stopRun(); hideBanner();
  const p = app.p; p.reflection = p.reflection || {};
  let canvas = null;
  openDialog((d) => {
    d.append(el('div', 'eyebrow', 'Konec hodiny'), el('h2', 'dlg-title', 'Odevzdat práci'));
    const grid = el('div', 'finish-grid'); const L = el('div'), R = el('div');
    // 1 reflexe
    const s1 = step(1, 'Jak mi to šlo');
    s1.b.append(el('p', 'small muted', 'Umím pomocí opakování nakreslit obrazec, ve kterém se něco opakuje?'));
    const seg = el('div', 'seg');
    for (const r of REFL) {
      const bt = el('button'); bt.type = 'button'; bt.setAttribute('aria-pressed', p.reflection.level === r.v ? 'true' : 'false');
      bt.append(el('span', 'dots', r.dots), document.createTextNode(r.v)); bt.title = r.d;
      bt.onclick = () => { p.reflection.level = r.v; save(); seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === bt ? 'true' : 'false')); upd(); };
      seg.append(bt);
    }
    s1.b.append(seg);
    const ta = (lab, key) => { const l = el('label', 'field'); l.style.marginTop = '10px'; l.append(el('span', '', lab)); const t = el('textarea'); t.value = p.reflection[key] || ''; t.rows = 2;
      t.oninput = () => { p.reflection[key] = t.value; save(); upd(); }; l.append(t); return l; };
    s1.b.append(ta('Nejjednodušší pro mě bylo…', 'easy'), ta('Nejtěžší pro mě bylo…', 'hard'));
    // 2 obrázek
    const s2 = step(2, 'Stáhni si obrázek');
    const dl = el('button', 'btn primary', 'Stáhnout obrázek'); dl.disabled = true;
    dl.onclick = () => canvas && canvas.toBlob((blob) => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName(p); document.body.append(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast(`Obrázek je ve složce Stažené soubory: ${fileName(p)}`);
    }, 'image/png');
    s2.b.append(dl);
    // 3 e-mail
    const s3 = step(3, 'Pošli ho e-mailem');
    const ol = el('ol'); ol.style.margin = '0 0 6px'; ol.style.paddingLeft = '18px';
    [CONFIG.teacherEmail ? `Adresa: ${CONFIG.teacherEmail}` : 'Adresu opiš z tabule – zkontroluj zavináč a tečky po kouscích.', `Předmět: ${CONFIG.emailSubject}`, 'Připoj stažený obrázek (sponka – Připojit soubor).', 'Do zprávy vlož text níže a doplň, co chybí.']
      .forEach((t) => ol.append(el('li', 'small', t)));
    const box = el('div', 'mailtext'); box.textContent = mailText();
    const row = el('div', 'btn-row');
    const cp = el('button', 'btn small', 'Zkopírovat text');
    cp.onclick = async () => {
      try { await navigator.clipboard.writeText(mailText()); toast('Text je zkopírovaný. Do e-mailu ho vložíš klávesami Ctrl + V.'); }
      catch (e) { const r = document.createRange(); r.selectNodeContents(box); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Text je označený – zkopíruj ho klávesami Ctrl + C.'); }
    };
    const mail = el('a', 'btn small ghost', 'Otevřít e-mail');
    const upd = () => { box.textContent = mailText(); mail.href = `mailto:${CONFIG.teacherEmail}?subject=${encodeURIComponent(CONFIG.emailSubject)}&body=${encodeURIComponent(mailText())}`; };
    upd();
    row.append(cp, mail);
    s3.b.append(ol, box, row);
    L.append(s1.el, s2.el, s3.el);
    // náhled
    R.append(el('div', 'eyebrow', 'Tvůj obrázek'));
    const img = el('img', 'card-preview'); img.alt = 'Vánoční obrázek se stromečkem a přáníčkem'; R.append(img);
    R.append(el('p', 'small muted', 'Vlevo dole je tvoje jméno a kam se tvoje želva dostala. Vpravo je přáníčko.'));
    const back = el('button', 'btn ghost wide', 'Zpět ke kreslení'); back.style.marginTop = '10px'; back.onclick = closeDialog; R.append(back);
    grid.append(L, R); d.append(grid);
    renderCard(p).then((c) => { canvas = c; img.src = c.toDataURL('image/png'); dl.disabled = false; });
  }, true);
  function step(n, title) {
    const e = el('div', 'stepnum'), num = el('div', 'n', String(n)), b = el('div', 'b');
    b.append(el('h3', '', title)); e.append(num, b); return { el: e, b };
  }
}
$('finishBtn').onclick = openFinish;

/* ---------------- ovládání ---------------- */
$('runBtn').onclick = () => {
  if (app.run && app.run.mode === 'run') { stopRun(); return; }
  startRun('run'); ensureTick();
};
$('stepBtn').onclick = stepOnce;
$('clearBtn').onclick = () => { stopRun(); hideBanner(); app.turtle = new Turtle(tOpts(app.lv, app.start)); drawWork(); };
$('speed').oninput = (e) => { app.p.speed = Number(e.target.value); save(); };
$('showTarget').onchange = (e) => { app.showTarget = e.target.checked; drawWork(); };
$('hintBtn').onclick = nextHint;
$('resetBtn').onclick = () => {
  const prev = Blockly.serialization.workspaces.save(app.ws);
  loadWs(programToWorkspaceJson(app.lv.start));
  app.p.ws[app.lv.id] = Blockly.serialization.workspaces.save(app.ws); save();
  stopRun(); hideBanner();
  toast('Úloha je zase na začátku.', 'Vrátit', () => { loadWs(prev); app.p.ws[app.lv.id] = prev; save(); });
};
$('solveBtn').onclick = () => { loadWs(programToWorkspaceJson(app.lv.solution)); app.p.ws[app.lv.id] = Blockly.serialization.workspaces.save(app.ws); save(); };
$('brandLink').onclick = (e) => { e.preventDefault(); };

function toast(text, action, fn) {
  const t = el('div', 'toast'); t.append(el('span', '', text));
  if (action) { const b = el('button', '', action); b.onclick = () => { fn(); t.remove(); }; t.append(b); }
  $('toasts').append(t); setTimeout(() => t.remove(), action ? 7000 : 4500);
}

/* ---------------- nová verze ---------------- */
// Každou minutu se podívá, jestli na GitHubu není novější verze. Když ano, nabídne obnovení.
// Práce se před obnovením uloží a po obnovení se pokračuje tam, kde žák skončil.
let updateShown = false;
async function checkUpdate() {
  if (updateShown) return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const v = await r.json();
    if (v.version && String(v.version) !== APP_VERSION) showUpdate(v.note);
  } catch (e) { /* bez sítě nevadí */ }
}
function showUpdate(note) {
  updateShown = true;
  const t = el('div', 'toast update');
  t.append(el('span', '', (note || 'Je tu nová verze aplikace.') + ' Tvoje práce zůstane uložená.'));
  const b = el('button', '', 'Obnovit stránku');
  b.onclick = () => { saveNow(); location.reload(); };
  const later = el('button', 'later', 'Později');
  later.onclick = () => { t.remove(); setTimeout(() => { updateShown = false; }, 5 * 60 * 1000); };
  t.append(b, later); $('toasts').append(t);
}
function saveNow() {
  if (app.key) sessionStorage.setItem('zelvy-session', app.key);
  if (app.ws && app.lv && app.p) app.p.ws[app.lv.id] = Blockly.serialization.workspaces.save(app.ws);
  saveAll(app.data);
}
setInterval(checkUpdate, 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
setTimeout(checkUpdate, 5000);

/* ---------------- start ---------------- */
app.api = { goto, loadSolution: () => $('solveBtn').onclick(), LEVELS, openFinish, renderCard };
document.fonts && document.fonts.ready.then(() => { if (app.p) { drawTree(); } });
if (app.data.active && app.data.profiles[app.data.active] && sessionStorage.getItem('zelvy-session') === app.data.active) activate(app.data.active);
else showWelcome();
// Po obnovení stránky ve stejné kartě pokračuje rovnou; nová karta se zeptá, kdo kreslí.
window.addEventListener('beforeunload', saveNow);

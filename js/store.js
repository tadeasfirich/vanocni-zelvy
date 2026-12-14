// Ukládání do prohlížeče (localStorage). Každý žák na počítači má vlastní profil,
// takže se práce nesmaže, ani když se u stejného počítače vystřídá víc dětí.
const KEY = 'vanocni-zelvy-v1';

export function normKey(name) {
  return name.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
}

export function loadAll() {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.profiles) return d; } catch (e) { /* poškozená data */ }
  return { active: null, profiles: {} };
}

let lastOk = true;
export function saveAll(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); lastOk = true; } catch (e) { lastOk = false; }
  return lastOk;
}
export function storageWorks() {
  try { localStorage.setItem(KEY + '-t', '1'); localStorage.removeItem(KEY + '-t'); return true; } catch (e) { return false; }
}

export function newProfile(name, cls) {
  return { name: name.trim(), cls: (cls || '').trim(), created: Date.now(), current: 0, reached: 0,
    done: {}, ws: {}, fails: {}, hints: {}, seenCh: {}, speed: 3, skipped: {}, reflection: {} };
}

// Zaokrouhlí souřadnice, ať se kresby vejdou do úložiště.
export function compactOps(ops) {
  const r = (v) => Math.round(v * 10) / 10;
  return ops.map((o) => o.t === 'l'
    ? { t: 'l', a: [r(o.a[0]), r(o.a[1])], b: [r(o.b[0]), r(o.b[1])], c: o.c, w: o.w }
    : { t: 'f', pts: o.pts.map((p) => [r(p[0]), r(p[1])]), c: o.c, s: o.s });
}

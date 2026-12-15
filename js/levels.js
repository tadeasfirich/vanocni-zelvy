// Kapitoly a úlohy aplikace Vánoční želvy.
// Program (řešení, startovní bloky i nabídka bloků) se zapisuje stejnými „specy“:
//   {k:'move', d:80, dir:'vpřed'|'vzad'}   {k:'turn', a:120, dir:'vlevo ↺'|'vpravo ↻'}
//   {k:'repeat', n:5, body:[...]}          {k:'call', shape:'čtverec'|'trojúhelník', s:40}
//   {k:'color', c:'červená'}  {k:'up'}  {k:'down'}

export const F = 'vpřed', B = 'vzad', L = 'vlevo ↺', R = 'vpravo ↻';
const M = (d) => ({ k: 'move', d, dir: F });
const BK = (d) => ({ k: 'move', d, dir: B });
const TL = (a) => ({ k: 'turn', a, dir: L });
const TR = (a) => ({ k: 'turn', a, dir: R });
const REP = (n, body = []) => ({ k: 'repeat', n, body });
const SQ = (s) => ({ k: 'call', shape: 'čtverec', s });
const TRI = (s) => ({ k: 'call', shape: 'trojúhelník', s });

export const COLORS = {
  'kobaltová': '#2A4B9B', 'červená': '#d7263d', 'zlatá': '#e0a100', 'zelená': '#1f9d55',
  'fialová': '#8a3ffc', 'oranžová': '#f0761a', 'růžová': '#e0479e', 'tyrkysová': '#0fa3b1',
  'černá': '#14171f', 'duha': 'duha'
};

export const CHAPTERS = [
  { id: 'A', name: 'Stromeček', learn: 'Úhel otočky – o kolik želva uhne z cesty',
    story: 'Želva Žofka dostala důležitý úkol: do Vánoc nakreslit stromeček na náměstí. Na krunýři nosí pero a rozumí jen pár povelům. Stromeček složíš ze tří trojúhelníků a kmene. Jakmile želva tvar uzavře, sám se vybarví.' },
  { id: 'B', name: 'Hvězda na špičku', learn: 'Opakování – místo deseti bloků stačí tři',
    story: 'Tradice říká, že hvězda patří na stromek až úplně nakonec. Kdo ale zdobí opravdový stromek, posadí ji nahoru hned – aby ji pak nemusel usazovat mezi ozdobami a nic neshodil. Uděláme to jako zkušení zdobiči: hvězda jde nahoru první.' },
  { id: 'C', name: 'Ozdoby', learn: 'Opakování s posunem – kousek otočit a znovu',
    story: 'Teď přijde kouzlo. Stačí jednoduchý tvar, malá otočka a opakování – a z obyčejného čtverce vyroste ozdoba, na kterou se nebudeš moct vynadívat.' },
  { id: 'D', name: 'Dárečky', learn: 'Opakování, kde se opakují dva různé kroky',
    story: 'Stromek je ozdobený, ale pod ním je prázdno. Každý dárek začíná krabicí – a krabici už nakreslíš úplně sám, všechna čísla píšeš ty.' },
  { id: 'E', name: 'Mistrovské ozdoby', learn: 'Opakování uvnitř opakování',
    story: 'Tahle kapitola je pro mistry. Žádné hotové bloky: tvar postavíš z opakování a celý ho dáš do dalšího opakování. Tak vznikají nejsložitější ozdoby – úroveň šesťáků a výš.' },
  { id: 'F', name: 'Moje ozdoba', learn: 'Vlastní nápad – volné plátno',
    story: 'Volné plátno. Vymysli vlastní ozdobu: můžeš měnit barvy, zvedat pero, kombinovat čtverce a trojúhelníky. Jediná podmínka – použij opakování.' },
  { id: 'G', name: 'Bonus: Správné úhly', learn: 'Úhel nehádej, ale vypočítej',
    story: 'Bonus pro ty nejlepší, inspirovaný sadou Správné úhly z Umíme to. Na nebe nad stromkem vyvěsíš dvě nejúžasnější ozdoby. Čísla tu nikdo nedá – úhel si musíš spočítat. Hádání by trvalo do Velikonoc.' }
];

const GREEN = { fill: '#2e9e4f', stroke: '#1d6e35' };

export const LEVELS = [
  // ---------- A: STROMEČEK ----------
  {
    id: 'A1', ch: 'A', title: 'Špička stromu', role: 'tree',
    text: 'Program už má první stranu a první otočku. Přidej zbytek: ještě dvakrát dopředu a mezi tím jednou otočit.',
    goal: 'Dokresli trojúhelník podle šedého vzoru.',
    modes: { d: 'fixed', a: 'fixed', dir: 'fixed' },
    solution: [M(80), TL(120), M(80), TL(120), M(80)],
    start: [M(80), TL(120)],
    toolbox: [M(80), TL(120)],
    ...GREEN, place: { cx: 0, cy: 178.9, size: 80 }, z: 3,
    hints: ['Bloky přetáhni zleva a přicvakni je pod poslední blok programu.', 'Pořadí: běž – otoč – běž.']
  },
  {
    id: 'A2', ch: 'A', title: 'Prostřední patro', role: 'tree',
    text: 'Větší trojúhelník a program celý od začátku. Otočku si tentokrát vybíráš: o kolik se má želva v rohu otočit?',
    goal: 'Postav program a vyber správnou otočku.',
    modes: { d: 'fixed', a: 'select', dir: 'fixed' }, options: { a: [60, 90, 120] },
    solution: [M(110), TL(120), M(110), TL(120), M(110)],
    start: [], toolbox: [M(110), TL(60)],
    ...GREEN, place: { cx: 0, cy: 144.2, size: 110 }, z: 2,
    hints: [
      'Želva se neotáčí o úhel uvnitř trojúhelníku, ale o to, o kolik musí uhnout ze své cesty.',
      'Zkus to s tělem: jdi rovně a otoč se do směru další strany. Je to málo, nebo hodně?',
      'Tři otočky dohromady dají celé kolo, tedy 360°. Kolik je 360 : 3?'
    ],
    diagnose: (p) => turnsHave(p, 60) ? '60° je úhel uvnitř trojúhelníku. Želva ale musí ze své cesty uhnout víc – podívej se, kam dojela.'
      : turnsHave(p, 90) ? 'S otočkou 90° by vznikal čtverec. Trojúhelník má ostřejší rohy.' : null
  },
  {
    id: 'A3', ch: 'A', title: 'Spodní patro', role: 'tree',
    text: 'Největší patro. Úhel teď napíšeš číslem – klikni do bílého okénka v bloku otoč a napiš ho.',
    goal: 'Napiš do otočky správný úhel.',
    modes: { d: 'fixed', a: 'number', dir: 'fixed' },
    solution: [M(140), TL(120), M(140), TL(120), M(140)],
    start: [], toolbox: [M(140), TL(0)],
    ...GREEN, place: { cx: 0, cy: 96.6, size: 140 }, z: 1,
    hints: ['Je to pořád trojúhelník, jen větší. Změnila se délka, nebo úhel?', 'Úhel se nemění, když se mění velikost. Stejné číslo jako u prostředního patra.'],
    diagnose: (p) => turnsHave(p, 60) ? '60° je úhel uvnitř trojúhelníku. Želva musí uhnout víc.' : null
  },
  {
    id: 'A4', ch: 'A', title: 'Kmen', role: 'tree',
    text: 'Kmen je obdélník: 30 široký a 40 vysoký. Délky vybíráš, úhel píšeš.',
    goal: 'Nakresli hnědý obdélník 30 × 40.',
    modes: { d: 'select', a: 'number', dir: 'fixed' }, options: { d: [20, 30, 40] },
    solution: [M(30), TL(90), M(40), TL(90), M(30), TL(90), M(40)],
    start: [], toolbox: [M(20), TL(0)],
    fill: '#8a5a2e', stroke: '#5e3c1c', place: { cx: 0, cy: 20, size: 40 }, z: 0,
    hints: ['V obdélníku jsou všechny rohy pravé. Kolik stupňů má pravý úhel?', 'Obdélník má čtyři strany: široká, vysoká, široká, vysoká.'],
    diagnose: (p) => turnsHave(p, 120) ? '120° byla otočka do trojúhelníku. Kmen má pravé úhly.' : null
  },
  // ---------- B: HVĚZDA ----------
  {
    id: 'B1', ch: 'B', title: 'Hvězda na špičku', role: 'star',
    text: 'Hvězda má pět stejných kroků: dopředu a otočit. Místo deseti bloků dej jeden krok do bloku opakuj – stačí dva bloky.',
    goal: 'Vlož do opakování jeden krok hvězdy.',
    modes: { d: 'fixed', a: 'fixed', dir: 'fixed', n: 'fixed' },
    solution: [REP(5, [M(100), TR(144)])],
    start: [REP(5)], toolbox: [M(100), TR(144), REP(5)],
    fill: '#f6c21c', stroke: '#c79200', place: { cx: 0, cy: 229, size: 46 }, z: 5, requireRepeat: true,
    hints: ['Do bloku opakuj patří: běž vpřed o 100 a otoč se vpravo o 144°.', 'Bloky se musí přicvaknout dovnitř, do „zubu“ opakování – ne pod něj.']
  },
  // ---------- C: OZDOBY ----------
  {
    id: 'C1', ch: 'C', title: 'Červená baňka', role: 'orn', decor: 'bauble',
    text: 'Kolečko je vlastně mnohoúhelník s malinkými stranami. Želva udělá malý krok, kousek se otočí – a tak 36krát.',
    goal: 'Vlož krok a otočku do opakování.',
    modes: { d: 'fixed', a: 'fixed', dir: 'fixed', n: 'fixed' },
    solution: [REP(36, [M(8), TL(10)])],
    start: [REP(36)], toolbox: [M(8), TL(10), REP(36)],
    fill: '#d7263d', stroke: '#9b1528', place: { cx: -30, cy: 62, size: 28 }, requireRepeat: true,
    hints: ['Do opakování patří dva bloky: běž a otoč.', 'Zkus zajíce – 36 kroků je hodně.']
  },
  {
    id: 'C2', ch: 'C', title: 'Sněhová vločka', role: 'orn', startHeading: 90,
    text: 'Paprsek je cesta tam a zpátky. Po každém paprsku se želva otočí o 45°. Kolik paprsků je potřeba, aby obešla celé kolo?',
    goal: 'Sestav paprsek a vyber, kolikrát ho opakovat.',
    modes: { d: 'fixed', a: 'fixed', dir: 'fixed', n: 'select' }, options: { n: [4, 6, 8, 12] },
    solution: [REP(8, [M(40), BK(40), TL(45)])],
    start: [REP(4)], toolbox: [M(40), BK(40), TL(45), REP(4)],
    stroke: '#3170d8', width: 3.2, place: { cx: 32, cy: 66, size: 30 }, requireRepeat: true,
    hints: ['Celé kolo má 360°.', 'Kolikrát se vejde 45 do 360? Zkus 45 + 45 + 45 + …'],
    diagnose: (p) => { const n = firstRepeat(p); return n && n * 45 !== 360 ? `Želva se celkem otočila o ${n} × 45° = ${n * 45}°. Celé kolo má 360°.` : null; }
  },
  {
    id: 'C3', ch: 'C', title: 'Modrá šestka', role: 'orn',
    text: 'Šestiúhelník má šest stejných stran. Tentokrát napíšeš obě čísla – kolikrát opakovat a o kolik se otočit.',
    goal: 'Nakresli šestiúhelník pomocí opakování.',
    modes: { d: 'fixed', a: 'number', dir: 'fixed', n: 'number' },
    solution: [REP(6, [M(30), TL(60)])],
    start: [], toolbox: [REP(2), M(30), TL(0)],
    fill: '#2f6fd6', stroke: '#1d4a9a', place: { cx: 0, cy: 95, size: 24 }, requireRepeat: true,
    hints: ['Šest stran = šest opakování.', 'Šest otoček dá dohromady celé kolo: 360 : 6 = ?'],
    diagnose: (p) => { const n = firstRepeat(p), a = firstTurn(p); return n && a && n * a !== 360 ? `Želva se otočila celkem o ${n} × ${a}° = ${n * a}°. Aby se tvar uzavřel, musí to dát 360°.` : null; }
  },
  {
    id: 'C4', ch: 'C', title: 'Hvězda z čtverců', role: 'orn', pen: 'duha',
    text: 'Nový růžový blok „nakresli čtverec“ je vlastní blok: nakreslí celý čtverec a vrátí želvu na začátek. Když se po každém čtverci kousek otočí, vznikne hvězda.',
    goal: 'Vlož čtverec a otočku do opakování.',
    modes: { s: 'fixed', a: 'fixed', dir: 'fixed', n: 'fixed' },
    solution: [REP(12, [SQ(40), TL(30)])],
    start: [REP(12)], toolbox: [SQ(40), TL(30), REP(12)],
    place: { cx: -24, cy: 120, size: 30 }, requireRepeat: true,
    hints: ['Do opakování patří: nakresli čtverec a otoč se o 30°.', 'Želva má kouzelné pero – mění barvu podle toho, kam se dívá.']
  },
  {
    id: 'C5', ch: 'C', title: 'Rozeta z trojúhelníků', role: 'orn', pen: 'duha',
    text: 'Totéž s trojúhelníkem. Po každém trojúhelníku se želva otočí o 10°. Kolikrát musí opakovat, aby se kruh uzavřel?',
    goal: 'Vyber počet opakování, aby rozeta obešla celé kolo.',
    modes: { s: 'fixed', a: 'fixed', dir: 'fixed', n: 'select' }, options: { n: [12, 18, 24, 36] },
    solution: [REP(36, [TRI(50), TL(10)])],
    start: [REP(12)], toolbox: [TRI(50), TL(10), REP(12)],
    place: { cx: 26, cy: 128, size: 30 }, requireRepeat: true,
    hints: ['12 × 10° je jen 120° – třetina kruhu.', '360 : 10 = ?'],
    diagnose: (p) => { const n = firstRepeat(p); return n && n * 10 !== 360 ? `Rozeta se otočila jen o ${n} × 10° = ${n * 10}° z 360°.` : null; }
  },
  {
    id: 'C6', ch: 'C', title: 'Mandala po 5°', role: 'orn', pen: 'duha',
    text: 'To nejkrásnější na konec: posun jen o 5°. Napiš, o kolik se otočit a kolikrát opakovat. A pak se dívej – nejlépe se zajícem.',
    goal: 'Opakuj čtverec s otočkou 5°, dokud se kruh neuzavře.',
    modes: { s: 'fixed', a: 'number', dir: 'fixed', n: 'number' },
    solution: [REP(72, [SQ(40), TL(5)])],
    start: [], toolbox: [REP(2), SQ(40), TL(0)],
    place: { cx: 0, cy: 160, size: 30 }, requireRepeat: true,
    hints: ['Otočka je 5°.', '360 : 10 = 36. Pětka je polovina desítky, takže opakování bude dvakrát víc.'],
    diagnose: (p) => { const n = firstRepeat(p), a = firstTurn(p);
      if (a && a !== 5) return `Otočka je ${a}°. V této ozdobě se želva otáčí jen o 5°.`;
      return n && a && n * a !== 360 ? `${n} × ${a}° = ${n * a}°. Kruh se uzavře, až to dá 360°.` : null; }
  },
  // ---------- D: DÁREČKY ----------
  {
    id: 'D1', ch: 'D', title: 'Krabice', role: 'gift', decor: 'gift', ribbon: '#f6c21c',
    text: 'Dárek začíná krabicí: čtverec se stranou 50. Všechna čísla píšeš ty.',
    goal: 'Nakresli čtverec 50 pomocí opakování.',
    modes: { d: 'number', a: 'number', dir: 'fixed', n: 'number' },
    solution: [REP(4, [M(50), TL(90)])],
    start: [], toolbox: [REP(2), M(0), TL(0)],
    fill: '#2f55b5', stroke: '#1f3a80', place: { cx: -58, cy: 17, size: 34 }, requireRepeat: true,
    hints: ['Čtverec: 4 stejné strany a 4 pravé úhly.', 'Do opakování patří běž 50 a otoč 90.']
  },
  {
    id: 'D2', ch: 'D', title: 'Dlouhý dárek', role: 'gift', decor: 'gift', ribbon: '#d7263d',
    text: 'Obdélník 70 × 35. Strany nejsou stejné, proto v opakování budou dvě strany a dvě otočky. Kolikrát to zopakuješ?',
    goal: 'Nakresli obdélník 70 × 35 pomocí opakování.',
    modes: { d: 'number', a: 'number', dir: 'fixed', n: 'number' },
    solution: [REP(2, [M(70), TL(90), M(35), TL(90)])],
    start: [], toolbox: [REP(3), M(0), TL(0)],
    fill: '#e9a90b', stroke: '#a87700', place: { cx: 58, cy: 12, size: 48 }, requireRepeat: true,
    hints: ['V opakování: běž 70, otoč 90, běž 35, otoč 90.', 'Tahle čtveřice bloků nakreslí půlku obdélníku.']
  },
  // ---------- E: MISTROVSKÉ ----------
  {
    id: 'E1', ch: 'E', title: 'Kruh z čtverců', role: 'orn', pen: 'duha',
    text: 'Žádný hotový blok čtverec. Postav čtverec z opakování a celý ho dej do dalšího opakování: 8 čtverců (strana 35), mezi nimi otočka.',
    goal: 'Opakování uvnitř opakování: 8 čtverců dokola.',
    modes: { d: 'number', a: 'number', dir: 'fixed', n: 'number' },
    solution: [REP(8, [REP(4, [M(35), TL(90)]), TL(45)])],
    start: [], toolbox: [REP(2), M(0), TL(0)],
    place: { cx: -40, cy: 50, size: 26 }, requireRepeat: true,
    hints: ['Vnitřní opakování nakreslí čtverec: 4 × běž 35, otoč 90.', 'Vnější opakování: 8 ×, po každém čtverci otočka 360 : 8.']
  },
  {
    id: 'E2', ch: 'E', title: 'Hvězda z hvězd', role: 'orn', pen: 'duha',
    text: 'Šest hvězd dokola. Jedna hvězda je opakuj 5 × [běž 50, otoč vpravo 144]. Pozor na směr otočky.',
    goal: 'Nakresli 6 hvězd v kruhu.',
    modes: { d: 'number', a: 'number', dir: 'select', n: 'number' },
    solution: [REP(6, [REP(5, [M(50), TR(144)]), TR(60)])],
    start: [], toolbox: [REP(2), M(0), TL(0)],
    place: { cx: 44, cy: 46, size: 28 }, requireRepeat: true,
    hints: ['Po každé hvězdě se otoč vpravo o 360 : 6.', 'Směr otočky změníš kliknutím na šipku v bloku otoč.']
  },
  {
    id: 'E3', ch: 'E', title: 'Oprava vločky', role: 'orn', startHeading: 90,
    text: 'Program na vločku je skoro hotový, ale vločka vypadá divně. Spusť ho, porovnej se vzorem a najdi dvě chybná čísla.',
    goal: 'Oprav dvě čísla, aby vločka seděla na vzor.',
    modes: { d: 'number', a: 'number', dir: 'select', n: 'number' },
    solution: [REP(6, [REP(3, [M(15), TL(45), M(12), BK(12), TR(90), M(12), BK(12), TL(45)]), BK(45), TR(60)])],
    start: [REP(5, [REP(3, [M(15), TL(45), M(12), BK(12), TR(60), M(12), BK(12), TL(45)]), BK(45), TR(60)])],
    toolbox: [REP(2), M(0), TL(0)],
    stroke: '#3170d8', width: 2.6, place: { cx: -8, cy: 190, size: 24 }, requireRepeat: true,
    hints: ['Vločka má 6 ramen.', 'Větvičky jsou souměrné: želva se otočí doleva o 45°, takže doprava se musí otočit dvakrát tolik.']
  },
  // ---------- F: VOLNÉ PLÁTNO ----------
  {
    id: 'F1', ch: 'F', title: 'Moje ozdoba', role: 'orn', free: true, pen: '#2A4B9B',
    text: 'Vymysli vlastní ozdobu. Měň barvy, zvedej pero, kombinuj čtverce a trojúhelníky. Jediná podmínka: použij opakování.',
    goal: 'Nakresli vlastní ozdobu s opakováním a pověs ji na stromek.',
    modes: { d: 'number', a: 'number', dir: 'select', n: 'number', s: 'number', c: 'select' },
    solution: null,
    start: [], toolbox: [REP(10), M(30), TL(36), SQ(30), TRI(30), { k: 'color', c: 'duha' }, { k: 'up' }, { k: 'down' }],
    place: { cx: 2, cy: 54, size: 26 }, requireRepeat: true,
    hints: ['Zkus: opakuj 10 × [nakresli trojúhelník, otoč 36].', 'Barvu pera změníš zeleným blokem „barva pera“. Duha mění barvu podle směru želvy.']
  },
  // ---------- G: BONUS – SPRÁVNÉ ÚHLY (podle Umíme to) ----------
  {
    id: 'G1', ch: 'G', title: 'Devítihvězda', role: 'star', where: 'Devítihvězda září na nebi vlevo od stromku.',
    text: 'Zlatá hvězda s devíti ostrými cípy. Želva jde vždycky 100 kroků a otočí se vpravo. Kolikrát a o kolik? Úhel spočítej.',
    goal: 'Nakresli devítihvězdu podle vzoru.',
    modes: { d: 'fixed', a: 'number', dir: 'fixed', n: 'number' },
    solution: [REP(9, [M(100), TR(160)])],
    start: [], toolbox: [REP(2), M(100), TR(0)],
    fill: '#f6c21c', stroke: '#c79200', width: 2.4, place: { cx: -66, cy: 214, size: 50 }, requireRepeat: true,
    hints: [
      'U pěticípé hvězdy se želva otočila o 144°. Celkem 5 × 144° = 720°, tedy dvakrát dokola.',
      'Devítihvězda ze vzoru oběhne dokola čtyřikrát: 4 × 360° = 1440°. Cípů je 9.',
      '1440 : 9 = ? (Pomůže: 9 × 100 = 900, 9 × 60 = 540.)'
    ],
    diagnose: (p) => { const n = firstRepeat(p), a = firstTurn(p);
      if (n && n !== 9) return `Hvězda má 9 cípů, takže opakuj 9krát. Teď je tam ${n}.`;
      if (a === 40) return '40° nakreslí devítiúhelník, ne hvězdu. Cípy jsou ostré – želva se musí otáčet mnohem víc.';
      if (a === 120) return 'Se 120° želva kreslí pořád dokola stejný trojúhelník.';
      if (a === 80) return 'Hvězda se zavřela, jen má tlusté cípy – želva oběhla dokola jen dvakrát. Ve vzoru oběhne čtyřikrát.';
      if (a && (9 * a) % 360 !== 0) return `9 × ${a}° = ${9 * a}°. To není celý počet otoček dokola (360, 720, 1080, 1440…), takže se hvězda neuzavře.`;
      return null; }
  },
  {
    id: 'G2', ch: 'G', title: 'Nejúžasnější ozdoba', role: 'orn', pen: 'duha', width: 2.6, where: 'Duhová hvězda svítí na nebi vpravo od stromku.',
    text: 'Osm kosočtverců kolem středu – podle Osmičetné kytky z Umíme to. Kosočtverec má dva ostré a dva tupé rohy. Spočítej obě otočky i otočku mezi kosočtverci.',
    goal: 'Opakování v opakování: 8 kosočtverců se stranou 45.',
    modes: { d: 'fixed', a: 'number', dir: 'fixed', n: 'number' },
    solution: [REP(8, [REP(2, [M(45), TL(45), M(45), TL(135)]), TL(45)])],
    start: [], toolbox: [REP(2), M(45), TL(0)],
    place: { cx: 66, cy: 214, size: 52 }, requireRepeat: true,
    hints: [
      'Kosočtverec: opakuj 2 × [běž 45, otoč ostrý roh, běž 45, otoč tupý roh].',
      'Osm kosočtverců dokola: mezi nimi otočka 360 : 8. Stejně velký je i ostrý roh.',
      'Dvě sousední otočky v kosočtverci dají dohromady 180°. 180 − 45 = ?'
    ],
    diagnose: (p) => { const bad = pairNot180(p); return bad ? `Otočky ${bad[0]}° a ${bad[1]}° dávají ${bad[0] + bad[1]}°. Aby se kosočtverec uzavřel, musí dvě sousední otočky dát dohromady 180°.` : null; }
  }
];

// --- pomocníci pro diagnostiku ---
function walk(p, fn) { for (const b of p) { fn(b); if (b.body) walk(b.body, fn); } }
function turnsHave(p, a) { let f = false; walk(p, (b) => { if (b.k === 'turn' && Number(b.a) === a) f = true; }); return f; }
function firstRepeat(p) { let n = null; walk(p, (b) => { if (n === null && b.k === 'repeat') n = Number(b.n); }); return n; }
function firstTurn(p) { let a = null; walk(p, (b) => { if (a === null && b.k === 'turn') a = Number(b.a); }); return a; }
function pairNot180(p) {
  let found = null;
  walk(p, (b) => { if (found || b.k !== 'repeat') return; const t = (b.body || []).filter((x) => x.k === 'turn').map((x) => Number(x.a));
    if (t.length === 2 && b.body.every((x) => x.k !== 'repeat') && t[0] + t[1] !== 180) found = t; });
  return found;
}
export function hasRepeat(p) { let f = false; walk(p, (b) => { if (b.k === 'repeat') f = true; }); return f; }

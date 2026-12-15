// Bloky pro Blockly. Každá úloha určuje, jestli je hodnota v bloku daná (popisek),
// volitelná (rozbalovací nabídka), nebo psaná (číslo do okénka).
/* global Blockly */
import { COLORS, F, B, L, R } from './levels.js?v=2';

export const COL = { motion: '#4C6FD1', loop: '#E39A12', custom: '#D4508F', pen: '#1f9d6a', start: '#2A4B9B' };

let LV = null; // aktuální úloha – podle ní se staví pole v blocích

function field(kind, def) {
  const mode = (LV.modes && LV.modes[kind]) || 'number';
  if (mode === 'fixed') return new Blockly.FieldLabelSerializable(String(def));
  if (mode === 'select') {
    let opts;
    if (kind === 'dir_m') opts = [F, B];
    else if (kind === 'dir_t') opts = [L, R];
    else if (kind === 'c') opts = Object.keys(COLORS);
    else opts = (LV.options && LV.options[kind]) || [def];
    return new Blockly.FieldDropdown(opts.map((o) => [String(o), String(o)]));
  }
  const max = kind === 'n' ? 400 : kind === 'a' ? 360 : 400;
  return new Blockly.FieldNumber(def, 0, max, 1);
}

export function defineBlocks(level) {
  LV = level;
  const dirMode = (level.modes && level.modes.dir) || 'fixed';
  Blockly.Blocks.z_start = {
    init() {
      this.appendDummyInput().appendField('start – želva kreslí');
      this.setNextStatement(true); this.setColour(COL.start); this.hat = 'cap';
      this.setTooltip('Program začíná tady. Bloky přicvakni pod start.');
      this.setDeletable(false);
    }
  };
  Blockly.Blocks.z_move = {
    init() {
      const dm = LV.modes.dirMove || (dirMode === 'select' ? 'select' : 'fixed');
      this.appendDummyInput().appendField('běž')
        .appendField(dm === 'select' ? new Blockly.FieldDropdown([[F, F], [B, B]]) : new Blockly.FieldLabelSerializable(F), 'DIR')
        .appendField('o').appendField(field('d', 30), 'D').appendField('kroků');
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(COL.motion);
      this.setTooltip('Želva popojde o tolik kroků. Když má pero dole, kreslí.');
    }
  };
  Blockly.Blocks.z_turn = {
    init() {
      this.appendDummyInput().appendField('otoč se')
        .appendField(dirMode === 'select' ? new Blockly.FieldDropdown([[L, L], [R, R]]) : new Blockly.FieldLabelSerializable(L), 'DIR')
        .appendField('o').appendField(field('a', 90), 'A').appendField('°');
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(COL.motion);
      this.setTooltip('Želva se otočí na místě. Nic nenakreslí.');
    }
  };
  Blockly.Blocks.z_repeat = {
    init() {
      this.appendDummyInput().appendField('opakuj').appendField(field('n', 4), 'N').appendField('krát');
      this.appendStatementInput('DO');
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(COL.loop);
      this.setTooltip('Bloky uvnitř se zopakují tolikrát, kolik říká číslo.');
    }
  };
  Blockly.Blocks.z_call = {
    init() {
      this.appendDummyInput().appendField('nakresli').appendField(new Blockly.FieldLabelSerializable('čtverec'), 'SHAPE')
        .appendField(field('s', 40), 'S');
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(COL.custom);
      this.setTooltip('Vlastní blok: nakreslí celý tvar a vrátí želvu tam, kde začala.');
    }
  };
  Blockly.Blocks.z_color = {
    init() {
      this.appendDummyInput().appendField('barva pera').appendField(new Blockly.FieldDropdown(Object.keys(COLORS).map((c) => [c, c])), 'C');
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(COL.pen);
    }
  };
  Blockly.Blocks.z_up = {
    init() { this.appendDummyInput().appendField('zvedni pero'); this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(COL.pen);
      this.setTooltip('Želva chodí, ale nekreslí.'); }
  };
  Blockly.Blocks.z_down = {
    init() { this.appendDummyInput().appendField('polož pero'); this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(COL.pen);
      this.setTooltip('Želva zase kreslí.'); }
  };
}

// spec -> JSON bloku (pro nabídku i pracovní plochu)
export function specToJson(b) {
  switch (b.k) {
    case 'move': return { type: 'z_move', fields: { DIR: b.dir, D: String(b.d) } };
    case 'turn': return { type: 'z_turn', fields: { DIR: b.dir, A: String(b.a) } };
    case 'repeat': {
      const j = { type: 'z_repeat', fields: { N: String(b.n) } };
      const chain = chainJson(b.body || []);
      if (chain) j.inputs = { DO: { block: chain } };
      return j;
    }
    case 'call': return { type: 'z_call', fields: { SHAPE: b.shape, S: String(b.s) } };
    case 'color': return { type: 'z_color', fields: { C: b.c } };
    case 'up': return { type: 'z_up' };
    case 'down': return { type: 'z_down' };
  }
}
function chainJson(list) {
  let head = null, cur = null;
  for (const b of list) { const j = specToJson(b); if (!head) head = j; else cur.next = { block: j }; cur = j; }
  return head;
}
export function programToWorkspaceJson(list) {
  const start = { type: 'z_start', x: 24, y: 24, deletable: false };
  const chain = chainJson(list);
  if (chain) start.next = { block: chain };
  return { blocks: { languageVersion: 0, blocks: [start] } };
}
export function toolboxJson(list) {
  return { kind: 'flyoutToolbox', contents: list.map((b) => ({ kind: 'block', ...specToJson(b) })) };
}

// pracovní plocha -> program (spec s id bloků)
export function readProgram(ws) {
  const start = ws.getTopBlocks(false).find((b) => b.type === 'z_start');
  const loose = ws.getTopBlocks(false).filter((b) => b.type !== 'z_start').length;
  const prog = [];
  let b = start ? start.getNextBlock() : null;
  while (b) { prog.push(blockToSpec(b)); b = b.getNextBlock(); }
  return { prog, loose, hasStart: !!start };
}
function blockToSpec(b) {
  const v = (n) => b.getFieldValue(n);
  switch (b.type) {
    case 'z_move': return { k: 'move', d: Number(v('D')), dir: v('DIR'), id: b.id };
    case 'z_turn': return { k: 'turn', a: Number(v('A')), dir: v('DIR'), id: b.id };
    case 'z_repeat': {
      const body = []; let c = b.getInputTargetBlock('DO');
      while (c) { body.push(blockToSpec(c)); c = c.getNextBlock(); }
      return { k: 'repeat', n: Number(v('N')), body, id: b.id };
    }
    case 'z_call': return { k: 'call', shape: v('SHAPE'), s: Number(v('S')), id: b.id };
    case 'z_color': return { k: 'color', c: v('C'), id: b.id };
    case 'z_up': return { k: 'up', id: b.id };
    case 'z_down': return { k: 'down', id: b.id };
    default: return { k: 'none', id: b.id };
  }
}
export function countBlocks(prog) { let n = 0; for (const b of prog) { n++; if (b.body) n += countBlocks(b.body); } return n; }
export { R };

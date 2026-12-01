import Phaser from 'phaser';
import { Night } from './model.js';
import { buildNight, STORY, NIGHT_COUNT } from './levels.js';
import { countSolutions } from './solver.js';
import { DepotAudio } from './audio.js';

const CELL = 44, PAL = {
  bg: 0x0b0e1a, grid: 0x1c2340, gridLine: 0x2c3a66, star: 0xf5d67b,
  piece: 0x7fd4c9, piece2: 0x9db8f0, anchor: 0xffb347, nebula: 0x3a2450,
  ok: 0x8ff0a4, bad: 0xf06a6a, text: 0xe8e6d3,
};

export class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }
  init(data) { this.nightIdx = data.night || 0; }
  create() {
    if (!window.__depotAudio) window.__depotAudio = new DepotAudio();
    this.audio = window.__depotAudio;
    this.audioStarted = false;
    const data = buildNight(this.nightIdx);
    this.level = { w: data.level.w, h: data.level.h, nebula: new Set(data.nebula), fixedStars: new Map(data.fixedStars) };
    this.night = new Night(this.level, data.level.pieceList ? data.level.pieceList : data.pieceList);
    this.storyText = data.story;
    this.gw = this.level.w * CELL; this.gh = this.level.h * CELL;
    this.gx = 40; this.gy = Math.round((540 - this.gh) / 2) + 10;
    this.drag = null; this.sel = 0; this.ghost = { px: 0, py: 0 };
    this.g = this.add.graphics();
    this.ui = this.add.graphics();
    this.tags = [];
    this.msg = this.add.text(this.gx + 180, 8, '', { fontFamily: 'monospace', fontSize: '16px', color: '#e8e6d3' });
    this.add.text(this.gx, 8, 'NIGHT ' + (this.nightIdx + 1) + '/12 — STAR DEPOT', { fontFamily: 'monospace', fontSize: '14px', color: '#f5d67b' });
    this.add.text(this.gx + this.gw + 40, 40, 'CRATE', { fontFamily: 'monospace', fontSize: '12px', color: '#8a6f4d' });
    this.hintTxt = this.add.text(this.gx, 520, 'R rotate  F flip  Z undo  H hint  Tab/Arrows+Enter keyboard  M mute', { fontFamily: 'monospace', fontSize: '11px', color: '#7a86ad' });
    this.input.on('pointermove', p => this.onMove(p));
    this.input.once('pointerdown', () => this.startAudio());
    this.input.keyboard.once('keydown', () => this.startAudio());
    this.input.on('pointerdown', p => this.onDown(p));
    this.input.keyboard.on('keydown', e => this.onKey(e));
    this.showStory();
    this.redraw();
    window.__sd = { night: this.night, level: this.level, scene: this }; // diagnostic hook for harness
  }
  gridPos(px, py) {
    return { cx: Math.floor((px - this.gx) / CELL), cy: Math.floor((py - this.gy) / CELL) };
  }
  traySlot(i) {
    const x = this.gx + this.gw + 60, y = 90 + i * 88;
    return { x, y };
  }
  showStory() {
    const t = this.add.rectangle(480, 270, 720, 300, 0x10142a, 0.97).setStrokeStyle(2, PAL.star);
    const s = this.add.text(480, 260, this.storyText, { fontFamily: 'monospace', fontSize: '15px', color: '#e8e6d3', wordWrap: { width: 660 }, align: 'center' }).setOrigin(0.5);
    const c = this.add.text(480, 400, '[ any key ]', { fontFamily: 'monospace', fontSize: '12px', color: '#7a86ad' }).setOrigin(0.5);
    const dismiss = () => { t.destroy(); s.destroy(); c.destroy(); };
    this.input.keyboard.once('keydown', dismiss);
    this.input.once('pointerdown', dismiss);
  }
  startAudio() {
    if (this.audioStarted) return;
    this.audioStarted = true;
    this.audio.ensure();
    this.audio.startMusic(1234 + this.nightIdx * 999);
  }
  onDown(p) {
    if (this.drag) { this.tryDrop(p); return; }
    // click a tray piece?
    for (let i = 0; i < this.night.pieces.length; i++) {
      const pc = this.night.pieces[i];
      if (pc.placed) continue;
      const s = this.traySlot(i);
      if (p.x >= s.x - 10 && p.x <= s.x + 130 && p.y >= s.y - 10 && p.y <= s.y + 70) {
        this.drag = pc; this.sel = i; this.ghost = { px: 0, py: 0 }; this.audio.pick(); this.redraw(); return;
      }
    }
    // click a placed piece to lift
    const { cx, cy } = this.gridPos(p.x, p.y);
    const occ = this.night.occupied.get(cx + ',' + cy);
    if (occ) { const pc = this.night.piece(occ); this.night.lift(pc); this.drag = pc; this.ghost = { px: cx, py: cy }; this.audio.pick(); this.redraw(); }
  }
  onMove(p) { if (this.drag) { this.ghost = this.gridPos(p.x, p.y); this.redraw(); } }
  tryDrop(p) {
    const { cx, cy } = this.gridPos(p.x, p.y);
    if (this.night.place(this.drag, cx, cy)) { this.drag = null; this.audio.place(); this.flash(cx, cy); this.afterMove(); }
    else this.audio.bad();
    this.redraw();
  }
  flash(cx, cy) {
    const r = this.add.rectangle(this.gx + cx * CELL + CELL / 2, this.gy + cy * CELL + CELL / 2, CELL, CELL, 0xf5d67b, 0.35);
    this.tweens.add({ targets: r, alpha: 0, scaleX: 1.6, scaleY: 1.6, duration: 320, onComplete: () => r.destroy() });
  }
  onKey(e) {
    const k = e.key.toLowerCase();
    if (k === 'z') { this.night.undo(); this.redraw(); return; }
    if (k === 'tab') {
      e.preventDefault();
      const un = this.night.pieces.filter(pc => !pc.placed);
      if (un.length) { this.sel = (this.night.pieces.indexOf(un[0])); this.drag = un[0]; }
      this.redraw(); return;
    }
    if (this.drag) {
      const d = this.drag;
      if (k === 'r') { this.night.rotate(d); this.audio.rotate(); }
      if (k === 'f') { this.night.mirror(d); this.audio.flip(); }
      if (k === 'arrowleft') this.ghost.px--;
      if (k === 'arrowright') this.ghost.px++;
      if (k === 'arrowup') this.ghost.py--;
      if (k === 'arrowdown') this.ghost.py++;
      if (k === 'enter' || k === ' ') { if (this.night.place(d, this.ghost.px, this.ghost.py)) { this.drag = null; this.audio.place(); this.flash(this.ghost.px, this.ghost.py); this.afterMove(); } else this.audio.bad(); }
      if (k === 'escape') this.drag = null;
      this.redraw(); return;
    }
    if (k === 'h') this.hint();
    if (k === 'm') { const m = this.audio.toggleMute(); this.msg.setText(m ? 'Muted (M)' : 'Sound on'); this.time.delayedCall(1200, () => this.msg.setText('')); }
  }
  hint() {
    // diagnostic: solve remaining pieces with backtracking, flash first placement
    const rem = this.night.pieces.filter(p => !p.placed);
    if (!rem.length) return;
    const snapshot = rem.map(p => ({ p, oi: p.orientIdx }));
    let found = null;
    const self = this;
    function bt(k) {
      if (found) return;
      if (k === rem.length) { found = true; return; }
      const p = rem[k];
      for (let oi = 0; oi < p.orientations.length && !found; oi++) {
        p.orientIdx = oi;
        const cs = self.night.cells(p);
        const bw = Math.max(...cs.map(c => c[0])) + 1, bh = Math.max(...cs.map(c => c[1])) + 1;
        for (let px = 0; px + bw <= self.level.w && !found; px++) for (let py = 0; py + bh <= self.level.h && !found; py++) {
          if (self.night.canPlace(p, px, py)) {
            if (k === 0 && !found) found = { p, oi, px, py };
            // tentatively place
            self.night.history.push({ pieceId: p.id, prev: { orientIdx: oi, placed: null } });
            cs.forEach(([x, y]) => self.night.occupied.set((x + px) + ',' + (y + py), p.id));
            p.placed = { px, py };
            bt(k + 1);
            self.night.occupied.forEach((v, key) => { if (v === p.id) self.night.occupied.delete(key); });
            p.placed = null; self.night.history.pop();
            if (found) return;
          }
        }
      }
    }
    bt(0);
    snapshot.forEach(s => { s.p.orientIdx = s.oi; });
    if (found && found.p) {
      this.msg.setText('Hint: ' + found.p.id + ' can dock at column ' + (found.px + 1) + ', row ' + (found.py + 1) + (found.oi ? ' (rotate/flip it)' : ''));
      this.time.delayedCall(2500, () => this.msg.setText(''));
    } else this.msg.setText('No fit from here — undo (Z) something.');
  }
  afterMove() {
    if (this.night.won()) {
      this.audio.win();
      // starburst celebration
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const st = this.add.rectangle(this.gx + this.gw / 2, this.gy + this.gh / 2, 4, 4, 0xf5d67b);
        st.setRotation(a);
        this.tweens.add({
          targets: st,
          x: this.gx + this.gw / 2 + Math.cos(a) * (120 + (i % 5) * 30),
          y: this.gy + this.gh / 2 + Math.sin(a) * (120 + (i % 5) * 30),
          alpha: 0, duration: 900 + (i % 4) * 150, ease: 'Cubic.easeOut',
          onComplete: () => st.destroy()
        });
      }
      const done = this.nightIdx + 1 >= NIGHT_COUNT;
      const t = this.add.rectangle(480, 270, 560, 200, 0x10142a, 0.97).setStrokeStyle(2, PAL.star);
      const s = this.add.text(480, 250, done ? 'THE SKY IS WHOLE. SEASON COMPLETE.' : 'DELIVERY COMPLETE — NIGHT ' + (this.nightIdx + 1), { fontFamily: 'monospace', fontSize: '18px', color: '#f5d67b' }).setOrigin(0.5);
      const c = this.add.text(480, 310, done ? '[ press any key ]' : '[ any key: next night ]', { fontFamily: 'monospace', fontSize: '12px', color: '#7a86ad' }).setOrigin(0.5);
      const next = () => { this.scene.restart({ night: done ? 0 : this.nightIdx + 1 }); };
      // delay listener registration: the keypress that won must not also trigger "next"
      this.time.delayedCall(400, () => {
        this.input.keyboard.once('keydown', next);
        this.input.once('pointerdown', next);
      });
    }
  }
  redraw() {
    this.tags.forEach(t => t.destroy()); this.tags = [];
    const g = this.g; g.clear();
    g.fillStyle(PAL.bg, 1).fillRect(0, 0, 960, 540);
    // star field (deterministic per night)
    let sd = 77 + this.nightIdx * 131;
    const srnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    for (let i = 0; i < 90; i++) {
      const x = srnd() * 960, y = srnd() * 540;
      g.fillStyle(PAL.star, 0.15 + srnd() * 0.5).fillRect(x, y, 2, 2);
    }
    // header panel
    g.fillStyle(0x10142a, 1).fillRect(0, 0, 960, 34);
    g.fillStyle(PAL.star, 1).fillRect(0, 34, 960, 2);
    // crate (tray) panel
    const cx0 = this.gx + this.gw + 34, cw = 960 - cx0 - 24;
    g.fillStyle(0x141021, 1).fillRect(cx0, 60, cw, 440);
    g.lineStyle(2, 0x6b4f2a, 1).strokeRect(cx0, 60, cw, 440);
    g.lineStyle(1, 0x6b4f2a, 0.5);
    for (let i = 0; i < 4; i++) g.lineBetween(cx0, 60 + 22 + i * 100, cx0 + cw, 60 + 22 + i * 100);
    // grid
    g.fillStyle(PAL.grid, 1).fillRect(this.gx, this.gy, this.gw, this.gh);
    g.lineStyle(1, PAL.gridLine, 1);
    for (let x = 0; x <= this.level.w; x++) g.lineBetween(this.gx + x * CELL, this.gy, this.gx + x * CELL, this.gy + this.gh);
    for (let y = 0; y <= this.level.h; y++) g.lineBetween(this.gx, this.gy + y * CELL, this.gx + this.gw, this.gy + y * CELL);
    // nebulas
    for (const k of this.level.nebula) {
      const [x, y] = k.split(',').map(Number);
      const nx = this.gx + x * CELL + CELL / 2, ny = this.gy + y * CELL + CELL / 2;
      g.fillStyle(PAL.nebula, 1).fillCircle(nx, ny, CELL / 2.4);
      g.lineStyle(2, 0x5a3a7a, 0.8);
      g.beginPath(); g.arc(nx, ny, CELL / 3.4, 0.4, 2.6); g.strokePath();
      g.beginPath(); g.arc(nx, ny, CELL / 5, 2.2, 4.8); g.strokePath();
      g.fillStyle(0x7a5a9a, 0.9).fillCircle(nx + 3, ny - 3, 2);
    }
    // fixed stars
    for (const [k, tag] of this.level.fixedStars) {
      const [x, y] = k.split(',').map(Number);
      const cx = this.gx + x * CELL + CELL / 2, cy = this.gy + y * CELL + CELL / 2;
      g.fillStyle(PAL.anchor, 1).fillCircle(cx, cy, 8);
      g.lineStyle(2, PAL.anchor, 0.7).strokeCircle(cx, cy, 15);
      g.fillStyle(0x10142a, 1);
      this.drawTag(cx, cy, tag);
    }
    // pieces
    this.night.pieces.forEach((pc, i) => {
      const color = i % 2 ? PAL.piece2 : PAL.piece;
      if (pc.placed) this.drawPiece(pc, this.gx + pc.placed.px * CELL, this.gy + pc.placed.py * CELL, color, 1);
      else if (pc !== this.drag) {
        const s = this.traySlot(i);
        this.drawPiece(pc, s.x, s.y, color, 0.55, 20);
      }
    });
    // drag ghost
    if (this.drag) {
      const ok = this.night.canPlace(this.drag, this.ghost.px, this.ghost.py);
      this.drawPiece(this.drag, this.gx + this.ghost.px * CELL, this.gy + this.ghost.py * CELL, ok ? PAL.ok : PAL.bad, 0.85);
    }
  }
  drawTag(cx, cy, tag) {
    this.tags.push(this.add.text(cx, cy, tag, { fontFamily: 'monospace', fontSize: '11px', color: '#10142a' }).setOrigin(0.5));
  }
  star(g, cx, cy, r, color, alpha) {
    // 4-point pixel-ish star
    g.fillStyle(color, alpha);
    const k = r * 0.38;
    g.beginPath();
    g.moveTo(cx, cy - r); g.lineTo(cx + k, cy - k); g.lineTo(cx + r, cy);
    g.lineTo(cx + k, cy + k); g.lineTo(cx, cy + r); g.lineTo(cx - k, cy + k);
    g.lineTo(cx - r, cy); g.lineTo(cx - k, cy - k);
    g.closePath(); g.fillPath();
  }
  drawPiece(pc, ox, oy, color, alpha, cellSize = CELL) {
    const g = this.g;
    const cells = this.night.cells(pc);
    const scale = cellSize / CELL;
    const set = new Set(cells.map(c => c.join(',')));
    // edges between adjacent cells
    g.lineStyle(3, color, alpha * 0.8);
    for (const [x, y] of cells) {
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (set.has((x + dx) + ',' + (y + dy))) {
          g.lineBetween(ox + x * cellSize + cellSize / 2, oy + y * cellSize + cellSize / 2, ox + (x + dx) * cellSize + cellSize / 2, oy + (y + dy) * cellSize + cellSize / 2);
        }
      }
    }
    cells.forEach(([x, y], idx) => {
      const cx = ox + x * cellSize + cellSize / 2, cy = oy + y * cellSize + cellSize / 2;
      const isAnchor = pc.def.anchorTag && idx === this.night.anchorIdx(pc);
      const r = (isAnchor ? 11 : 9) * scale;
      g.fillStyle(color, alpha * 0.16).fillCircle(cx, cy, r * 2.2);
      this.star(g, cx, cy, r, color, alpha);
      g.fillStyle(0xffffff, alpha * 0.9);
      g.fillCircle(cx, cy, r * 0.22);
      if (isAnchor) g.lineStyle(2, PAL.anchor, alpha).strokeCircle(cx, cy, 15 * scale);
    });
  }
}

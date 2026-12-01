// Game model: pure JS, headless-testable. A Night = level + placement state + undo stack.
import { orientations } from './pieces.js';

export class Night {
  constructor(level, pieceDefs) {
    // level: {w,h,nebula:Set, fixedStars:Map('x,y'->tag)}
    // pieceDefs: [{id, cells, anchorTag, anchor}]
    this.level = level;
    this.pieces = pieceDefs.map(d => ({
      id: d.id, def: d, orientations: orientations(d),
      orientIdx: 0, placed: null, // placed: {px, py}
    }));
    this.occupied = new Map(); // 'x,y' -> pieceId
    this.history = []; // {pieceId, prev:{orientIdx,placed}}
  }
  piece(id) { return this.pieces.find(p => p.id === id); }
  cells(p) { return p.orientations[p.orientIdx].cells; }
  anchorIdx(p) { return p.orientations[p.orientIdx].anchorIdx; }
  canPlace(p, px, py) {
    const abs = this.cells(p).map(([x, y]) => [x + px, y + py]);
    for (const [x, y] of abs) {
      if (x < 0 || y < 0 || x >= this.level.w || y >= this.level.h) return false;
      const k = x + ',' + y;
      if (this.level.nebula.has(k)) return false;
      const occ = this.occupied.get(k);
      if (occ && occ !== p.id) return false;
    }
    if (p.def.anchorTag) {
      const a = abs[this.anchorIdx(p)];
      if (this.level.fixedStars.get(a[0] + ',' + a[1]) !== p.def.anchorTag) return false;
    }
    return true;
  }
  place(p, px, py) {
    if (!this.canPlace(p, px, py)) return false;
    this.history.push({ pieceId: p.id, prev: { orientIdx: p.orientIdx, placed: p.placed } });
    this.lift(p, false);
    this.cells(p).forEach(([x, y]) => this.occupied.set((x + px) + ',' + (y + py), p.id));
    p.placed = { px, py };
    return true;
  }
  lift(p, record = true) {
    if (!p.placed) return;
    if (record) this.history.push({ pieceId: p.id, prev: { orientIdx: p.orientIdx, placed: p.placed } });
    this.cells(p).forEach(([x, y]) => {
      const k = (x + p.placed.px) + ',' + (y + p.placed.py);
      if (this.occupied.get(k) === p.id) this.occupied.delete(k);
    });
    p.placed = null;
  }
  rotate(p) {
    this.history.push({ pieceId: p.id, prev: { orientIdx: p.orientIdx, placed: p.placed } });
    const was = p.placed; if (was) this.lift(p, false);
    p.orientIdx = (p.orientIdx + 1) % p.orientations.length;
    if (was && this.canPlace(p, was.px, was.py)) this.place(p, was.px, was.py);
  }
  mirror(p) {
    // jump to the mirrored twin orientation: recompute via orientations list pairing is complex;
    // simpler: mirror is orientation index + len/2 when we built them in m-major order. We built
    // m outer, r inner, dedup'd, so pairing is unreliable. Instead: search for orientation whose
    // cell set equals mirrored current. Fallback: no-op.
    const cur = this.cells(p);
    const mx = Math.max(...cur.map(c => c[0]));
    const want = cur.map(([x, y]) => [mx - x, y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const wantKey = want.map(c => c.join(',')).join(';');
    const idx = p.orientations.findIndex(o => o.cells.map(c => c.join(',')).join(';') === wantKey);
    if (idx < 0 || idx === p.orientIdx) return;
    this.history.push({ pieceId: p.id, prev: { orientIdx: p.orientIdx, placed: p.placed } });
    const was = p.placed; if (was) this.lift(p, false);
    p.orientIdx = idx;
    if (was && this.canPlace(p, was.px, was.py)) this.place(p, was.px, was.py);
  }
  undo() {
    const h = this.history.pop();
    if (!h) return false;
    const p = this.piece(h.pieceId);
    this.lift(p, false);
    p.orientIdx = h.prev.orientIdx;
    if (h.prev.placed) {
      this.cells(p).forEach(([x, y]) => this.occupied.set((x + h.prev.placed.px) + ',' + (y + h.prev.placed.py), p.id));
      p.placed = h.prev.placed;
    }
    return true;
  }
  won() { return this.pieces.every(p => p.placed); }
}

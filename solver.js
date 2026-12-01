// Solver + level generator. Pure JS, headless-testable.
import { orientations } from './pieces.js';

// Level: { w, h, nebula: Set('x,y'), fixedStars: Map('x,y' -> anchorTag), pieces: [{id, cells, anchorTag?}] }
// A piece with anchorTag must place its marked cell exactly on the fixed star with that tag.

export function placements(piece, level) {
  const out = [];
  for (const o of orientations(piece)) {
    const bw = Math.max(...o.cells.map(c => c[0])) + 1;
    const bh = Math.max(...o.cells.map(c => c[1])) + 1;
    for (let px = 0; px + bw <= level.w; px++) {
      for (let py = 0; py + bh <= level.h; py++) {
        const abs = o.cells.map(([x, y]) => [x + px, y + py]);
        if (abs.some(([x, y]) => level.nebula.has(x + ',' + y))) continue;
        if (piece.anchorTag) {
          const a = abs[o.anchorIdx];
          const tag = level.fixedStars.get(a[0] + ',' + a[1]);
          if (tag !== piece.anchorTag) continue;
        }
        out.push(abs);
      }
    }
  }
  return out;
}

// Count solutions up to `limit`. pieces placed in given order with MRV.
export function countSolutions(level, pieceList, limit = 2) {
  const pl = pieceList.map(p => placements(p, level));
  if (pl.some(l => l.length === 0)) return 0;
  const order = pieceList.map((_, i) => i).sort((a, b) => pl[a].length - pl[b].length);
  let count = 0;
  const used = new Set();
  function bt(k) {
    if (count >= limit) return;
    if (k === order.length) { count++; return; }
    const i = order[k];
    for (const cells of pl[i]) {
      const keys = cells.map(([x, y]) => x + ',' + y);
      if (keys.some(key => used.has(key))) continue;
      keys.forEach(key => used.add(key));
      bt(k + 1);
      keys.forEach(key => used.delete(key));
      if (count >= limit) return;
    }
  }
  bt(0);
  return count;
}

// Generator: scatter a hidden solution, then strip. Returns {level, pieceList} or null.
export function generate(rng, { w, h, shapes, anchorTags = [], nebulaCount = 0, decoy = null }) {
  const level = { w, h, nebula: new Set(), fixedStars: new Map() };
  // nebulas first (avoid edges to keep fairness)
  let guard = 0;
  while (level.nebula.size < nebulaCount && guard++ < 500) {
    const x = 1 + Math.floor(rng() * (w - 2)), y = 1 + Math.floor(rng() * (h - 2));
    level.nebula.add(x + ',' + y);
  }
  const pieceList = shapes.map((s, i) => ({
    id: 'p' + i, cells: s.cells,
    anchorTag: i < anchorTags.length ? anchorTags[i] : null,
    anchor: i < anchorTags.length ? s.anchor : null,
  }));
  // hidden solution: place pieces one by one randomly
  const used = new Set();
  const fixedUsed = [];
  for (const p of pieceList) {
    const lvl = { ...level, fixedStars: new Map() };
    // for anchored pieces, temporarily place anchor anywhere free; after success convert to fixedStar
    const opts = [];
    for (const o of orientations(p)) {
      const bw = Math.max(...o.cells.map(c => c[0])) + 1;
      const bh = Math.max(...o.cells.map(c => c[1])) + 1;
      for (let px = 0; px + bw <= w; px++) for (let py = 0; py + bh <= h; py++) {
        const abs = o.cells.map(([x, y]) => [x + px, y + py]);
        if (abs.some(([x, y]) => level.nebula.has(x + ',' + y) || used.has(x + ',' + y))) continue;
        opts.push({ abs, anchorCell: p.anchor != null ? abs[o.anchorIdx] : null });
      }
    }
    if (!opts.length) return null;
    const pick = opts[Math.floor(rng() * opts.length)];
    pick.abs.forEach(([x, y]) => used.add(x + ',' + y));
    if (p.anchorTag) { level.fixedStars.set(pick.anchorCell[0] + ',' + pick.anchorCell[1], p.anchorTag); fixedUsed.push(pick.anchorCell); }
  }
  if (decoy) pieceList.push({ id: 'decoy', cells: decoy.cells, anchorTag: null, anchor: null });
  return { level, pieceList };
}

export function makeRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Improved generator with backtracking placement + decoy-uniqueness authoring.
import { orientations } from './pieces.js';

export function generateBT(rng, { w, h, shapes, anchorTags = [], nebulaCount = 0 }) {
  const level = { w, h, nebula: new Set(), fixedStars: new Map() };
  let guard = 0;
  while (level.nebula.size < nebulaCount && guard++ < 800) {
    const x = 1 + Math.floor(rng() * (w - 2)), y = 1 + Math.floor(rng() * (h - 2));
    level.nebula.add(x + ',' + y);
  }
  const pieces = shapes.map((s, i) => ({
    id: 'p' + i, cells: s.cells,
    anchorTag: i < anchorTags.length ? anchorTags[i] : null,
    anchor: i < anchorTags.length ? s.anchor : null,
  }));
  const used = new Set();
  function options(p) {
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
    // shuffle
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return opts;
  }
  const anchors = [];
  function bt(k) {
    if (k === pieces.length) return true;
    for (const opt of options(pieces[k])) {
      opt.abs.forEach(([x, y]) => used.add(x + ',' + y));
      if (opt.anchorCell) anchors.push({ tag: pieces[k].anchorTag, cell: opt.anchorCell });
      if (bt(k + 1)) return true;
      if (opt.anchorCell) anchors.pop();
      opt.abs.forEach(([x, y]) => used.delete(x + ',' + y));
    }
    return false;
  }
  if (!bt(0)) return null;
  for (const a of anchors) level.fixedStars.set(a.cell[0] + ',' + a.cell[1], a.tag);
  return { level, pieceList: pieces };
}

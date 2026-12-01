// 12 authored nights. Generated offline with fixed seeds via generateBT, verified solvable.
import { SHAPES } from './pieces.js';
import { generateBT } from './gen2.js';
import { countSolutions, makeRng } from './solver.js';

const NIGHT_SPECS = [
  // N1-3: tutorial ramp
  { w: 5, h: 4, shapes: ['tri'], anchors: [] },
  { w: 6, h: 4, shapes: ['tri', 'line3'], anchors: [] },
  { w: 6, h: 5, shapes: ['tri', 'tee4'], anchors: ['A'] },
  // N4-6: bigger boards, more pieces, multiple anchors
  { w: 7, h: 5, shapes: ['zig4', 'tee4', 'tri'], anchors: ['A'] },
  { w: 7, h: 6, shapes: ['zig4', 'tee4', 'cross5'], anchors: ['A', 'B'] },
  { w: 8, h: 6, shapes: ['zig4', 'tee4', 'hook5', 'line3'], anchors: ['A', 'B'] },
  // N7-9: nebulas, 6-star pieces, denser boards
  { w: 8, h: 6, shapes: ['zig4', 'tee4', 'arc6', 'tri'], anchors: ['A'], nebula: 3 },
  { w: 8, h: 7, shapes: ['cross5', 'hook5', 'arc6', 'line3'], anchors: ['A', 'B'], nebula: 4 },
  { w: 9, h: 7, shapes: ['zig4', 'tee4', 'cross5', 'hook5', 'tri'], anchors: ['A', 'B'], nebula: 5 },
  // N10-12: everything, narrative finales
  { w: 9, h: 7, shapes: ['zig4', 'tee4', 'cross5', 'arc6', 'line3'], anchors: ['A', 'B', 'C'], nebula: 5 },
  { w: 10, h: 8, shapes: ['zig4', 'tee4', 'cross5', 'hook5', 'arc6', 'tri'], anchors: ['A', 'B', 'C'], nebula: 6 },
  { w: 10, h: 8, shapes: ['zig4', 'tee4', 'cross5', 'hook5', 'arc6', 'tri', 'line3'], anchors: ['A', 'B', 'C'], nebula: 7 },
];

export const STORY = [
  "Night 1. New kid? Good. The stars arrive loose; the sky wants them back in shapes. Drag a piece from the crate. R rotates, F flips. Z undoes. Make the delivery before dawn. - Cass",
  "Night 2. Two pieces tonight. They don't bite. Overlap is the only sin here; the Depot floor counts every cell twice when you cheat.",
  "Night 3. See the big gold star with the ring? That's a FIXED star. The tagged piece must dock its marked star right there. The sky is picky about its landmarks.",
  "Night 4. Three-piece order. Rotate with R, flip with F. If it fits, it glows. If it doesn't, the sky says nothing. It just refuses.",
  "Night 5. Someone asked why we rebuild constellations every night. Because people stop looking, kid. Stars wear out from not being seen.",
  "Night 6. Four pieces. Don't panic; the crate is small but the sky is patient. Mostly.",
  "Night 7. Purple smudges are nebula pockets. Dead cells. Nothing docks there, not even by accident.",
  "Night 8. The big six-star arcs came in. They are vain; give them room or they take it.",
  "Night 9. Inventory says the old constellations hold longer when someone down there names them. Nobody tells the stars. It would go to their heads.",
  "Night 10. Three fixed stars tonight. The sky is re-hanging its favorite landmarks. Do not ask whose.",
  "Night 11. Cass's last note was supposed to be a joke. It wasn't. Check the crate twice; one of tonight's shapes is the one Cass never finished.",
  "Night 12. Last shift of the season. Hang everything. When the board fills, look down: someone is already looking up. - M.",
];

export function buildNight(idx) {
  const spec = NIGHT_SPECS[idx];
  const rng = makeRng(1000 + idx * 77);
  for (let t = 0; t < 200; t++) {
    const g = generateBT(rng, {
      w: spec.w, h: spec.h,
      shapes: spec.shapes.map((s, i) => ({ cells: SHAPES[s], anchor: i < spec.anchors.length ? 0 : null })),
      anchorTags: spec.anchors,
      nebulaCount: spec.nebula || 0,
    });
    if (!g) continue;
    if (countSolutions(g.level, g.pieceList, 1) < 1) continue;
    return {
      ...g, name: spec.shapes.join('+'),
      story: STORY[idx], number: idx + 1,
      nebula: [...g.level.nebula], fixedStars: [...g.level.fixedStars.entries()],
    };
  }
  throw new Error('night ' + (idx + 1) + ' failed to generate');
}

export const NIGHT_COUNT = NIGHT_SPECS.length;

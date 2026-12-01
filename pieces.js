// Constellation pieces: cell graphs on a grid. Pure JS, no Phaser deps (headless-testable).
// A piece: { id, cells: [[x,y]...] normalized, anchor: index|null }
// Transform = 8 dihedral variants (4 rotations x optional mirror), normalized to origin.

export function normalize(cells) {
  const mx = Math.min(...cells.map(c => c[0]));
  const my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function rot90([x, y]) { return [y, -x]; }
function mirrorX([x, y]) { return [-x, y]; }

// Returns 1-8 unique orientations. Each: { cells (normalized), anchorIdx }
export function orientations(piece) {
  const seen = new Map();
  for (let m = 0; m < 2; m++) {
    for (let r = 0; r < 4; r++) {
      const cells = piece.cells.map(c => {
        let [x, y] = c;
        if (m) [x, y] = mirrorX([x, y]);
        for (let i = 0; i < r; i++) [x, y] = rot90([x, y]);
        return [x, y];
      });
      // track anchor through the same transforms
      let a = piece.anchor == null ? null : piece.cells[piece.anchor];
      if (a != null) {
        let [ax, ay] = a;
        if (m) [ax, ay] = mirrorX([ax, ay]);
        for (let i = 0; i < r; i++) [ax, ay] = rot90([ax, ay]);
        const mx = Math.min(...cells.map(c => c[0]));
        const my = Math.min(...cells.map(c => c[1]));
        a = [ax - mx, ay - my];
      }
      const norm = normalize(cells);
      const key = norm.map(c => c.join(',')).join(';');
      if (!seen.has(key)) {
        const anchorIdx = a == null ? null : norm.findIndex(c => c[0] === a[0] && c[1] === a[1]);
        seen.set(key, { cells: norm, anchorIdx });
      }
    }
  }
  return [...seen.values()];
}

export function makePiece(id, cells, anchor = null) {
  const norm = normalize(cells);
  return { id, cells: norm, anchor };
}

// canonical shapes (small star clusters)
export const SHAPES = {
  tri:    [[0,0],[1,0],[0,1]],
  line3:  [[0,0],[1,0],[2,0]],
  zig4:   [[0,0],[1,0],[1,1],[2,1]],
  tee4:   [[0,0],[1,0],[2,0],[1,1]],
  cross5: [[1,0],[0,1],[1,1],[2,1],[1,2]],
  hook5:  [[0,0],[0,1],[0,2],[1,2],[2,2]],
  arc6:   [[0,1],[1,0],[2,0],[3,1],[2,2],[1,2]],
};

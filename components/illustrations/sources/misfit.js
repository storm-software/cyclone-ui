/* eslint-disable -- plain JavaScript on the HL kernel, checked by the cyclone-ui-illustration skill's validate.mjs and look.mjs */
/**
 * Misfit: a nine-piece jigsaw on a board. The middle piece has been pushed in
 * the wrong way round: turned a quarter, its tabs meet its neighbors' tabs,
 * so it rides proud of them and sits crooked, and its outline is the bright
 * mark at rest. The piece under the pointer lifts off the board; the pieces
 * round it follow a little, staggered outwards from it. The read-out names the
 * piece. The slider is the stagger, in ms.
 *
 * Each piece is what gives a jigsaw away: a square with a round tab or a
 * matching socket on every inner edge, and a flat edge on the border. A piece
 * is a thin plate, its foot and its face. The hit test picks the cell under
 * the pointer on the rest face plane, which never moves.
 */
const {
  Cam, disposer, facing, fillet, fit, mk, pointer, poly, prism, proj, put, rad, register, rings,
  solid, tdone, tset, tval, tween, unproj,
} = HL;

const N = 3, CELL = 34, T = 4, M = 9, PB = 6, EXT = N * CELL;
const NECK = 3, KR = 5, KC = 6, ARC = 9;
const ODD = 4, TURN = 101, POP = 7, LIFT = 18, FALL = [1, 0.31, 0.09];
// which way each inner edge's tab points, +1 toward the higher index:
// EX[i][j] is the edge between (i, j) and (i + 1, j), EY[i][j] between (i, j) and (i, j + 1)
const EX = [[1, -1, 1], [-1, 1, -1]];
const EY = [[-1, 1], [1, -1], [1, -1]];

/** Piece (i, j)'s outline in its own cell, [0, CELL] square, filleted once: a tab (+1), a socket (-1) or a flat edge (0) on each side. */
function outline(i, j) {
  const sides = [
    j > 0 ? -EY[i][j - 1] : 0, i < N - 1 ? EX[i][j] : 0,
    j < N - 1 ? EY[i][j] : 0, i > 0 ? -EX[i - 1][j] : 0,
  ];
  const corners = [[0, 0], [CELL, 0], [CELL, CELL], [0, CELL]], th0 = Math.asin(NECK / KR);
  const pts = [], rs = [];
  sides.forEach((s, k) => {
    const A = corners[k], B = corners[(k + 1) % 4], d = [(B[0] - A[0]) / CELL, (B[1] - A[1]) / CELL], n = [d[1], -d[0]];
    const at = (t, h) => [A[0] + d[0] * t + n[0] * h, A[1] + d[1] * t + n[1] * h];
    pts.push(A); rs.push(2.2);
    if (!s) return;
    pts.push(at(CELL / 2 - NECK, 0)); rs.push(1.4);
    for (let q = 0; q <= ARC; q++) {
      const th = th0 + (q / ARC) * (2 * Math.PI - 2 * th0);
      pts.push(at(CELL / 2 - KR * Math.sin(th), s * (KC - KR * Math.cos(th)))); rs.push(q === 0 || q === ARC ? 1 : 0);
    }
    pts.push(at(CELL / 2 + NECK, 0)); rs.push(1.4);
  });
  return fillet(pts, rs, 3);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  // fitted to the board with a corner piece lifted and the misfit lifted over its neighbors
  const C = Cam(45, 0.5, 1.85), top = LIFT + T;
  fit(C, [[-M, -M, -PB], [EXT + M, EXT + M, -PB], [EXT + M, -M, -PB], [-M, EXT + M, -PB],
    [0, 0, top], [EXT, 0, top], [0, EXT, top], [CELL, CELL, top + POP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [bo, bi] = rings(-M, -M, EXT + M, EXT + M, 8, 2.2);
  put(solid(g), prism(P, front, bo, bi, -PB, 0));

  const pieces = [];
  for (let s = 0; s <= 2 * (N - 1); s++) for (let i = 0; i < N; i++) {
    const j = s - i;
    if (j < 0 || j >= N) continue;
    const odd = i * N + j === ODD, grp = mk("g", {}, g);
    pieces.push({
      i, j, odd, grp, shape: outline(i, j), phi: odd ? TURN : 0, pop: odd ? POP : 0,
      foot: mk("path", { class: "lo" }, grp), face: mk("path", { class: "sil" }, grp),
      z: tween(odd ? POP : 0), want: odd ? POP : 0, last: NaN,
    });
  }

  /** Piece p's foot and face at height z, turned phi degrees about its own center. */
  function draw(p, z) {
    if (z === p.last) return;
    p.last = z;
    const c = Math.cos(rad(p.phi)), s = Math.sin(rad(p.phi)), h = CELL / 2, cx = p.i * CELL + h, cy = p.j * CELL + h;
    const at = (zz) => poly(p.shape.map(([u, v]) => P(cx + (u - h) * c - (v - h) * s, cy + (u - h) * s + (v - h) * c, zz)));
    p.foot.setAttribute("d", at(z));
    p.face.setAttribute("d", at(z + T));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of pieces) { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The piece under the point on the rest face plane, which never moves; -1 off the puzzle. */
  function hit([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, T);
    const i = Math.floor(wx / CELL), j = Math.floor(wy / CELL);
    if (i < 0 || j < 0 || i >= N || j >= N) return -1;
    return i * N + j;
  }

  let act = -2;
  /** Lifts piece a (-1 settles them all), staggered out from the one picked or let go; repaints higher pieces later. */
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, ai = Math.floor(from / N), aj = from % N;
    act = a;
    for (const p of pieces) {
      const d = Math.max(Math.abs(p.i - Math.floor(a / N)), Math.abs(p.j - (a % N)));
      p.want = (a < 0 ? 0 : LIFT * FALL[Math.min(d, FALL.length - 1)]) + p.pop;
      tset(p.z, p.want, now, from < 0 ? 0 : Math.max(Math.abs(p.i - ai), Math.abs(p.j - aj)) * stag);
      p.face.classList.toggle("hi", a < 0 ? p.odd : p.i * N + p.j === a);
    }
    // a lifted piece covers the ones under it; at one height, the nearer covers the farther
    pieces.slice().sort((p, q) => p.want - q.want || p.i + p.j - q.i - q.j).forEach((p) => g.appendChild(p.grp));
    read.textContent = a < 0 ? "rest" : `piece ${Math.floor(a / N) + 1}·${(a % N) + 1}` + (a === ODD ? " · misfit" : "");
    B.wake();
  }
  setActive(-1);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { stag = v; },
    destroy: bag.dispose,
  };
}

illustration({
  name: "misfit",
  means: "A jigsaw with its middle piece forced in the wrong way round: the piece under the pointer lifts off the board, its neighbors after it.",
  rules: [1, 2, 4, 5],
  range: [0, 40, 90],
  tour: [[111, 167], [200, 166], [262, 190], null],
  mount,
});

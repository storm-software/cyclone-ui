/* eslint-disable -- plain JavaScript on the HL kernel, checked by the cyclone-ui-illustration skill's validate.mjs and look.mjs */
/**
 * Keystone: a stone arch on two piers, finished. Nine wedge-shaped voussoirs
 * run round a half circle; the keystone at the crown is taller than the rest,
 * still a little above its gap as it drops into place, and is the bright
 * mark at rest. The stone under the pointer slides a little out along its own
 * radius; the stones round it follow less, staggered outwards from it, and all settle
 * back into the ring. The read-out names the stone. The slider is the
 * stagger, in ms.
 *
 * The arch stands in the x-z plane, D deep in y. A stone is the hull of its
 * wedge outline on its back and front faces, with its front face inset as the
 * crease. The hit test picks the stone whose rest centre is nearest the
 * pointer on screen, which never moves.
 */
const {
  Cam, disposer, facing, fillet, fit, hull, mk, pointer, poly, prism, proj, put, register, rings, solid,
  tdone, tset, tval, tween,
} = HL;

const N = 9, KEY = 4, R0 = 38, R1 = 54, KR = 6, D = 18, KP = 0, PH = 26, PB = 6;
const LIFT = 12, SEAT = 4, FALL = [1, 0.31, 0.09], REACH = 34, CR = 1.3;

/** Stone k's wedge outline in the arch plane, [x, z] about the arch's centre, filleted at its four corners. */
function wedge(k) {
  const a0 = Math.PI - (k * Math.PI) / N, a1 = Math.PI - ((k + 1) * Math.PI) / N, out = R1 + (k === KEY ? KR : 0);
  const pts = [], rs = [], S = 4;
  for (let q = 0; q <= S; q++) { const a = a0 + ((a1 - a0) * q) / S; pts.push([R0 * Math.cos(a), R0 * Math.sin(a)]); rs.push(q % S ? 0 : 1.6); }
  for (let q = S; q >= 0; q--) { const a = a0 + ((a1 - a0) * q) / S; pts.push([out * Math.cos(a), out * Math.sin(a)]); rs.push(q % S ? 0 : 1.6); }
  return { shape: fillet(pts, rs, 3), mid: (a0 + a1) / 2 };
}

/** The outline pulled in toward its own centre by about b units: the front face's crease. */
function inset(shape, b) {
  const cx = shape.reduce((s, p) => s + p[0], 0) / shape.length, cz = shape.reduce((s, p) => s + p[1], 0) / shape.length;
  return shape.map(([x, z]) => { const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; return [x - (dx / l) * b, z - (dz / l) * b]; });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  // fitted to the plinth and the keystone slid out as far as it goes
  const C = Cam(45, 0.5, 2.05), Z = PH, X = R1 + 12;
  fit(C, [[-X, -10, -PB], [X, -10, -PB], [-X, D + 10, -PB], [X, D + 10, -PB], [0, -KP, Z + R1 + KR + LIFT + SEAT], [0, D + KP, Z + R1 + KR + LIFT + SEAT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the plinth, then the two piers the arch springs from
  const [po, pi] = rings(-X, -10, X, D + 10, 8, 2);
  put(solid(g), prism(P, front, po, pi, -PB, 0));
  for (const x0 of [-R1 - 2, R0 - 2]) {
    const [o, i] = rings(x0, -2, x0 + R1 - R0 + 4, D + 2, 3, 1.4);
    put(solid(g), prism(P, front, o, i, 0, Z));
  }

  const stones = [];
  for (let k = 0; k < N; k++) {
    const { shape, mid } = wedge(k), key = k === KEY, grp = mk("g", {}, g);
    stones.push({
      k, key, shape, crease: inset(shape, CR), mid, y0: key ? -KP : 0, y1: key ? D + KP : D, grp,
      sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp),
      r: tween(key ? SEAT : 0), want: key ? SEAT : 0, drawn: NaN,
    });
  }
  const at = (s, x, z, y, r) => P(x + Math.cos(s.mid) * r, y, Z + z + Math.sin(s.mid) * r);
  // each stone's rest centre on its front face, on screen: the hit targets
  const centres = stones.map((s) => at(s, Math.cos(s.mid) * (R0 + R1) / 2, Math.sin(s.mid) * (R0 + R1) / 2, s.y1, s.key ? SEAT : 0));

  /** Stone s slid r units out along its radius. */
  function draw(s, r) {
    if (r === s.drawn) return;
    s.drawn = r;
    const pts = [];
    for (const [x, z] of s.shape) pts.push(at(s, x, z, s.y0, r), at(s, x, z, s.y1, r));
    s.sil.setAttribute("d", poly(hull(pts)));
    s.cr.setAttribute("d", poly(s.crease.map(([x, z]) => at(s, x, z, s.y1, r))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of stones) { draw(s, tval(s.r, now)); if (!tdone(s.r, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The stone whose rest centre is nearest the point, within reach; -1 off the arch. */
  function hit([sx, sy]) {
    let best = -1, bd = REACH;
    centres.forEach(([cx, cy], k) => { const d = Math.hypot(sx - cx, sy - cy); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  /** Slides stone a out (-1 settles them all), staggered out from the one picked or let go. */
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const s of stones) {
      s.want = (a < 0 ? 0 : LIFT * FALL[Math.min(Math.abs(s.k - a), FALL.length - 1)]) + (s.key ? SEAT : 0);
      tset(s.r, s.want, now, from < 0 ? 0 : Math.abs(s.k - from) * stag);
      s.sil.classList.toggle("hi", a < 0 ? s.key : s.k === a);
    }
    // left to right: the nearer covers the farther, so the keystone drops in behind its right-hand neighbor
    stones.slice().sort((p, q) => Math.cos(p.mid) - Math.cos(q.mid)).forEach((s) => g.appendChild(s.grp));
    read.textContent = a < 0 ? "rest" : `stone ${a + 1}` + (a === KEY ? " · key" : "");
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
  name: "keystone",
  means: "A stone arch with its keystone just set: the stone under the pointer slides out along its radius, its neighbors after it, then settles.",
  rules: [1, 2, 4, 5],
  range: [0, 40, 90],
  tour: [[187, 87], [123, 126], [251, 190], null],
  mount,
});

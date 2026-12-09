/* eslint-disable -- plain JavaScript on the HL kernel, checked by the cyclone-ui-illustration skill's validate.mjs and look.mjs */
/**
 * Cog: a gear train on a board, three axle pins in a row. The drive gear and
 * the middle gear are meshed on the first two; the last gear has come off its
 * pin and lies flat on the board beside it, its bore empty, and the bare pin is
 * the bright mark at rest. The pointer's offset from the drive gear's hub
 * turns it, on a spring; the middle gear turns with it, the other way, and
 * nothing turns at the empty pin. The read-out gives the turn in and out. The
 * slider is how far the drive gear turns, in degrees, at the stage's edge.
 *
 * Each gear is what gives one away: a toothed wheel, a hub round its pin, and
 * on the larger ones round lightening holes. A gear is a thin plate, its foot
 * and its face; the feet are painted before the faces, so meshed teeth never
 * cover each other. The turn reads only the pointer's offset: nothing flickers.
 */
const {
  Cam, circ, disposer, facing, fillet, fit, mk, pointer, poly, prism, proj, put, rad, register,
  rings, solid, spring, stepS,
} = HL;

const MOD = 5, T = 4, ZG = 10, TOP = ZG + T + 5, PR = 2.6, CR = 5.5, E = 12, PB = 6;
const NA = 12, NB = 8, NC = 10, PHI = rad(15), PSI = rad(-75), OFF = rad(10), LIE = rad(9);
const at = (c, a, d) => [c[0] + d * Math.cos(a), c[1] + d * Math.sin(a)];
const GA = [0, 0], GB = at(GA, PHI, (MOD * (NA + NB)) / 2), PIN = at(GB, PSI, (MOD * (NB + NC)) / 2);
// the fallen gear: one edge on the board, the other propped on the bare pin's collar, just clear of its shaft
const RC = (MOD * NC) / 2 + 0.8 * MOD, TAU = Math.asin(ZG / (2 * RC)), GC = at(PIN, OFF, RC * Math.cos(TAU) + 4);
const REST = PHI + rad(8), toB = (a) => PHI + Math.PI - Math.PI / NB - ((a - PHI) * NA) / NB;

/** A gear of n teeth as [u, v] points about its center, filleted once. */
function teeth(n) {
  const r = (MOD * n) / 2, ra = r + 0.8 * MOD, rr = r - MOD, p = (2 * Math.PI) / n, pts = [];
  const pt = (d, a) => [d * Math.cos(a), d * Math.sin(a)];
  for (let k = 0; k < n; k++) {
    const a = k * p;
    pts.push(pt(rr, a - 0.3 * p), pt(ra, a - 0.13 * p), pt(ra, a + 0.13 * p), pt(rr, a + 0.3 * p), pt(rr, a + 0.5 * p));
  }
  return fillet(pts, pts.map((_, i) => (i % 5 === 4 ? 0 : 0.9)), 2);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = rad(value), over = null;

  // the board: the box round every gear's tips, and a margin
  const tips = [[GA, NA], [GB, NB], [GC, NC]].map(([c, n]) => [c, (MOD * n) / 2 + 0.8 * MOD + E]);
  const lo = (k) => Math.min(...tips.map(([c, r]) => c[k] - r)), hi = (k) => Math.max(...tips.map(([c, r]) => c[k] + r));
  const X0 = lo(0), X1 = hi(0), Y0 = lo(1), Y1 = hi(1), C = Cam(45, 0.5, 1.55);
  fit(C, [[X0, Y0, -PB], [X1, Y1, -PB], [X1, Y0, -PB], [X0, Y1, -PB], [PIN[0], PIN[1], TOP]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (cls, d) => mk("path", d ? { class: cls, d } : { class: cls }, g);
  const ring = (q, R, h) => poly(circ(R, 16).map((s) => P(...q.at(s.u, s.v, h))));
  /** A round post at c from z0 to z1. */
  const post = (c, R, z0, z1) => {
    const s = solid(g), mv = (r) => r.map((q) => ({ ...q, u: q.u + c[0], v: q.v + c[1] }));
    put(s, prism(P, front, mv(circ(R, 14)), mv(circ(R - 1, 14)), z0, z1));
    return s;
  };

  const [bo, bi] = rings(X0, Y0, X1, Y1, 10, 2.2);
  put(solid(g), prism(P, front, bo, bi, -PB, 0));

  // the bare pin, farthest back: its collar and its shaft, the bright mark at rest
  const bare = [post(PIN, CR, 0, ZG), post(PIN, PR, ZG, TOP)];

  // the meshed pair on their collars, feet before faces; then the fallen gear, nearest
  const flat = (c) => (u, v, h) => [c[0] + u, c[1] + v, ZG + h];
  const gears = [
    { c: GA, n: NA, holes: 4, pts: teeth(NA), at: flat(GA) },
    { c: GB, n: NB, holes: 0, pts: teeth(NB), at: flat(GB) },
  ];
  gears.forEach((q) => post(q.c, CR, 0, ZG));
  gears.forEach((q) => { q.foot = path("lo"); });
  gears.forEach((q) => { q.face = path("sil"); q.detail = path("nf lo"); });
  gears.forEach((q) => { path("nf lo", ring(q, 6.5, T)); post(q.c, PR, ZG + T, TOP); });
  // v runs up the fallen gear's slope toward the pin, n is its face's normal
  const ct = Math.cos(TAU), st = Math.sin(TAU), dx = Math.cos(OFF), dy = Math.sin(OFF);
  const fallen = {
    n: NC, holes: 4, pts: teeth(NC), foot: path("lo"), face: path("sil"), detail: path("nf lo"),
    at: (u, v, h) => [GC[0] - u * dy - v * dx * ct + h * dx * st, GC[1] + u * dx - v * dy * ct + h * dy * st, ZG / 2 + v * st + h * ct],
  };
  path("nf", ring(fallen, PR + 0.6, T));
  path("nf lo", ring(fallen, 6.5, T));

  /** Gear q turned th radians in its own plane: the plate, its foot and face, and its lightening holes. */
  function draw(q, th) {
    const co = Math.cos(th), si = Math.sin(th), w = (u, v, h) => P(...q.at(u * co - v * si, u * si + v * co, h));
    q.foot.setAttribute("d", poly(q.pts.map(([u, v]) => w(u, v, 0))));
    q.face.setAttribute("d", poly(q.pts.map(([u, v]) => w(u, v, T))));
    let d = "";
    for (let k = 0; k < q.holes; k++) {
      const a = (k * 2 * Math.PI) / q.holes + Math.PI / 4, hc = [Math.cos(a) * MOD * q.n * 0.27, Math.sin(a) * MOD * q.n * 0.27];
      d += poly(circ(MOD * q.n * 0.075, 12).map((s) => w(hc[0] + s.u, hc[1] + s.v, T)));
    }
    q.detail.setAttribute("d", d);
  }
  draw(fallen, LIE);

  const turn = spring(REST, { eps: 0.002 });
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(turn, dt);
    if (turn.x !== last) { last = turn.x; draw(gears[0], turn.x); draw(gears[1], toB(turn.x)); }
    return m;
  });
  bag.add(B.unregister);

  const hub = P(GA[0], GA[1], ZG + T);
  function retarget() {
    turn.t = over ? REST + reach * Math.tanh((over[0] - hub[0]) / 120) : REST;
    for (const s of bare) s.sil.classList.toggle("hi", !over);
    gears[0].face.classList.toggle("hi", !!over);
    read.textContent = over ? `in ${Math.round(((turn.t - REST) * 180) / Math.PI)}° · out 0°` : "rest";
    B.wake();
  }
  retarget();

  bag.add(pointer(stage, {
    move: (p) => { over = p; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { reach = rad(v); if (over) retarget(); },
    destroy: bag.dispose,
  };
}

illustration({
  name: "cog",
  means: "A gear train with its last gear off its axle: the pointer turns the drive gear, the middle one follows, and the bare pin stays still.",
  rules: [1, 4, 5, 8],
  range: [60, 120, 240],
  tour: [[80, 170], [260, 160], [340, 150], null],
  mount,
});

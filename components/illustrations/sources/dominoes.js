/* eslint-disable -- plain JavaScript on the HL kernel, checked by the cyclone-ui-illustration skill's validate.mjs and look.mjs */
/**
 * Dominoes: a row of seven on a plinth, a gap wider than a domino is tall
 * after the third. The chain was started and stopped there: the first two lie
 * shingled on the third, which fell flat short of the fourth, and the fourth,
 * still standing, is the bright mark at rest. The pointer starts the chain at
 * the domino under it: the ones before it stand up, and from it the dominoes
 * fall in turn, each onto the next, until one cannot reach. The read-out
 * names where it started and where it stopped. The slider is the stagger, in ms.
 *
 * Each domino is what gives one away: a slab twice as tall as it is wide, a
 * line across the middle of its face and pips either side. It pivots on its
 * front foot, and comes to rest where its face first meets the next one. The
 * hit test reads the pointer on the row's middle plane, against rest positions.
 */
const {
  Cam, disposer, fit, hull, mk, open, place, pointer, poly, prism, proj, put, register, rings,
  rrect, run, seg, solid, tdone, tset, tval, tween, unproj, facing,
} = HL;

const N = 7, GAP = 2, W = 20, H = 40, D = 6, G = 22, M = 9, PB = 6;
const X = Array.from({ length: N }, (_, i) => i * G + (i > GAP ? D + H + 8 - G : 0));
const PIPS = [[6, 2], [3, 5], [1, 4], [5, 5], [2, 6], [4, 1], [3, 3]];
const FACE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// the direction to the camera at Cam(45, 0.5): x and y share cos(30°)·sin(45°), z is sin(30°)
const VX = Math.sqrt(0.75) * Math.SQRT1_2, VZ = 0.5;

/** How far a domino pivoting on its front foot at x = o falls before its face meets the next one, pivoting at q and fallen tn: [x, z] plane. */
function lean(o, q, tn) {
  const c = Math.cos(tn), s = Math.sin(tn), a = [q - D * c, D * s], b = [a[0] + H * s, a[1] + H * c];
  const ang = (p) => Math.atan2(p[0] - o, p[1]);
  let th = Math.PI / 2;
  // the next one's back face, foot a to top b: either end within reach, or where the circle swept by the top crosses it
  for (const p of [a, b]) if (Math.hypot(p[0] - o, p[1]) <= H) th = Math.min(th, ang(p));
  const dx = b[0] - a[0], dz = b[1] - a[1], fx = a[0] - o, fz = a[1];
  const A = dx * dx + dz * dz, B2 = 2 * (fx * dx + fz * dz), disc = B2 * B2 - 4 * A * (fx * fx + fz * fz - H * H);
  if (disc >= 0) for (const sg of [-1, 1]) {
    const t = (-B2 + sg * Math.sqrt(disc)) / (2 * A);
    if (t >= 0 && t <= 1) th = Math.min(th, ang([a[0] + t * dx, a[1] + t * dz]));
  }
  return th;
}

/** Where each domino comes to rest when the chain starts at k, and the one it stops at, which lies flat. */
function landing(k) {
  const th = X.map(() => 0);
  let stop = k;
  while (stop < N - 1 && X[stop + 1] - X[stop] - D < H) stop++;
  th[stop] = Math.PI / 2;
  for (let i = stop - 1; i >= k; i--) th[i] = lean(X[i] + D, X[i + 1] + D, th[i + 1]);
  return { th, stop };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  // fitted to the plinth and the standing dominoes; the last one falls flat onto the plinth's near end
  const L = X[N - 1] + D + H, C = Cam(45, 0.5, 1.6);
  fit(C, [[-M, -M, -PB], [L + M, W + M, -PB], [L + M, -M, -PB], [-M, W + M, -PB], [0, 0, H], [0, W, H]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const [po, pi] = rings(-M, -M, L + M, W + M, 7, 2);
  put(solid(g), prism(P, facing(C), po, pi, -PB, 0));

  // each domino: its body, then its face (the line and the pips), which goes behind the body once the face turns away
  const ring = rrect(0, 0, W, H, 2.5, 4), inner = rrect(1.2, 1.2, W - 1.2, H - 1.2, 1.3, 4), rest = landing(0).th;
  const doms = X.map((x, i) => {
    const grp = mk("g", {}, g), body = solid(grp), face = mk("g", {}, grp), line = mk("path", { class: "nf lo" }, face);
    const pips = [];
    PIPS[i].forEach((n, h) => FACE[n].forEach((k) => pips.push({
      u: W / 2 + ((k % 3) - 1) * 5, v: H / 4 + (h * H) / 2 + (1 - Math.floor(k / 3)) * 5,
      el: mk("circle", { r: 1.1, class: "dot m" }, face),
    })));
    return { x, grp, body, face, line, pips, a: tween(rest[i]), last: NaN, shown: true };
  });

  /** Domino d fallen th radians about its front foot. u runs across the face, v up it, w through it from the back. */
  function draw(d, th) {
    if (th === d.last) return;
    d.last = th;
    const c = Math.cos(th), s = Math.sin(th), o = d.x + D;
    const at = (u, v, w) => P(o + (w - D) * c + v * s, u, v * c - (w - D) * s);
    const show = VX * c - VZ * s > 0;
    put(d.body, {
      sil: poly(hull(ring.map((q) => at(q.u, q.v, 0)).concat(ring.map((q) => at(q.u, q.v, D))))),
      crease: open(run(inner, (q) => q.nu * VX + q.nv * (VX * s + VZ * c) > 0).map((q) => at(q.u, q.v, show ? D : 0))),
    });
    if (show !== d.shown) { d.shown = show; if (show) d.body.g.after(d.face); else d.body.g.before(d.face); }
    d.line.setAttribute("d", seg(at(3, H / 2, D), at(W - 3, H / 2, D)));
    d.pips.forEach((p) => place(p.el, at(p.u, p.v, D)));
  }

  // a domino lying on the next one is painted after it; otherwise nearer is later
  let order = "";
  function reorder() {
    const seq = [];
    for (let i = 0; i < N;) {
      let j = i;
      while (j < N - 1 && doms[j + 1].last > 0.8) j++;
      for (let k = j; k >= i; k--) seq.push(k);
      i = j + 1;
    }
    if (seq.join() !== order) { order = seq.join(); seq.forEach((k) => g.appendChild(doms[k].grp)); }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of doms) { draw(d, tval(d.a, now)); if (!tdone(d.a, now)) moving = true; }
    reorder();
    return moving;
  });
  bag.add(B.unregister);

  /** The domino whose rest position is nearest the pointer, read on the row's middle plane y = W / 2, which never moves; -1 off the row. */
  function hit([sx, sy]) {
    const [x0, y0] = unproj(C, sx, sy, 0), [x1, y1] = unproj(C, sx, sy, H);
    const t = (W / 2 - y0) / (y1 - y0), x = x0 + t * (x1 - x0), z = t * H;
    if (z < -8 || z > H + 10) return -1;
    let best = -1, bd = G * 0.8;
    X.forEach((xi, i) => { const e = Math.abs(xi + D / 2 - x); if (e < bd) { bd = e; best = i; } });
    return best;
  }

  let act = -2;
  /** Starts the chain at domino a (-1 puts back the rest pose). The stagger spreads out from the one picked, or the one let go. */
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    const { th, stop } = landing(Math.max(a, 0));
    doms.forEach((d, i) => {
      tset(d.a, th[i], now, Math.abs(i - from) * stag);
      d.body.sil.classList.toggle("hi", i === (a < 0 ? GAP + 1 : a));
    });
    read.textContent = a < 0 ? "rest" : `domino ${a + 1} · stops at ${stop + 1}`;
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
  name: "dominoes",
  means: "A row of dominoes stopped at a gap: the pointer starts the chain at any domino, and they fall in turn until one cannot reach the next.",
  rules: [1, 2, 5, 8],
  range: [20, 50, 90],
  tour: [[109, 111], [220, 167], [134, 124], null],
  mount,
});

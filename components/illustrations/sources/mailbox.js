/* eslint-disable -- plain JavaScript on the HL kernel, checked by the cyclone-ui-illustration skill's validate.mjs and look.mjs */
/**
 * Mailbox: a round-topped mailbox on a post, a letter floating in front of
 * its door, the letter bright at rest. Bringing the pointer in carries the
 * letter to the box on a spring: the door swings down on its hinge, the letter
 * slides in through the opening, the door shuts behind it, and the flag on the
 * side swings up and takes the bright. Leaving takes the letter back out. The
 * read-out says how far in the letter is. The slider is how far the door swings.
 *
 * What gives a mailbox away: a half-round roof over straight sides, a door
 * hinged at its foot with a latch at its top, a flag on a stem pivoting on the
 * side, and a post on a round base. The hit test projects the
 * pointer onto the fixed screen line from the letter's rest to the box.
 */
const {
  Cam, circ, clamp, disposer, facing, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put, rad,
  register, rings, rrect, run, solid, spring, stepS, tdone, tset, tval, tween,
} = HL;

const R = 17, HS = 20, HT = HS + R, L = 38, PH = 48; // the box's half-width, its straight sides, its height, half its length, the post's height
const EW = 24, EL = 32, ET = 1.2, EZ = PH + 10, LIFT = 8, OUT = L + 14; // the letter: width, length, thickness, its height at the slot, how much higher it floats at rest, its near edge at rest
const XF = R + 0.4, YF = -L + 16, ZF = PH + 14, AJAR = 12, UP = 0.86; // the flag's pivot, the door's rest angle, how far in the letter is when the flag goes up

const sm = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/** The box's profile, u across and v up from its floor: straight sides to hs, a half-round roof, corners of rb at the foot. */
function arch(r, hs, rb, inset = 0) {
  const out = [], w = r - inset;
  const arc = (cu, cv, rr, a0, a1, n) => {
    for (let i = 0; i <= n; i++) {
      const t = rad(lerp(a0, a1, i / n)), nu = Math.cos(t), nv = Math.sin(t);
      out.push({ u: cu + rr * nu, v: cv + rr * nv, nu, nv });
    }
  };
  arc(-w + rb, inset + rb, rb, 180, 270, 4);
  arc(w - rb, inset + rb, rb, 270, 360, 4);
  arc(0, hs, w, 0, 180, 18);
  return out;
}

/** A plate cut from ring, at(u, v, w) placing it in the world: its faces at w = wa (the one seen) and wb. The crease is wa's edge where the plate runs on past it. */
function slab(P, ring, at, wa, wb) {
  const on = (q, w, d = 0) => P(...at(q.u + q.nu * d, q.v + q.nv * d, w));
  const keep = (q) => {
    const a = on(q, wa), o = on(q, wa, 1), b = on(q, wb);
    return (o[0] - a[0]) * (b[0] - a[0]) + (o[1] - a[1]) * (b[1] - a[1]) > 0;
  };
  return {
    sil: poly(hull(ring.map((q) => on(q, wa)).concat(ring.map((q) => on(q, wb))))),
    crease: open(run(ring, keep).map((q) => on(q, wa))),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;

  // fitted to the base, the box, the flag up, the letter at rest and the door at its widest swing
  const C = Cam(45, 0.5, 2.1), wide = rad(120);
  fit(C, [[-16, -16, -3], [16, 16, -3], [16, -16, -3], [-16, 16, -3], [-R, -L, PH + HT], [R, -L, PH + HT], [R, L, PH + HT],
    [XF + 2, YF - 10, ZF + 38], [-EW / 2, OUT + EL, EZ + LIFT], [EW / 2, OUT + EL, EZ + LIFT], [0, L + 1 + HT * Math.sin(wide), PH + HT * Math.cos(wide)]], 200, 166);
  const P = proj(C), front = facing(C);
  const ce = Math.sqrt(1 - C.k * C.k) * Math.SQRT1_2; // toward the camera, along y; C.k is the z part
  const g = mk("g", {}, svg);

  // the base, the post, the box, and the opening on its face behind the door
  put(solid(g), prism(P, front, circ(16, 32), circ(14.6, 32), -3, 0));
  const [pr, pi] = rings(-4, -4, 4, 4, 1.2, 1);
  put(solid(g), prism(P, front, pr, pi, 0, PH));
  const profile = arch(R, HS, 2);
  put(solid(g), slab(P, profile, (u, v, w) => [u, w, PH + v], L, -L));
  mk("path", { class: "nf lo", d: poly(arch(R, HS, 1, 2.2).map((q) => P(q.u, L, PH + q.v))) }, g);

  // the flag, on the side: its stem, the plate at its end, and the rivet it turns on; f 0 lies along the box, 90 stands up
  const stem = solid(g), plate = solid(g), rivet = solid(g);
  const stemR = rrect(-3, -1.6, 28, 1.6, 1.4, 3), plateR = rrect(22, -1.6, 37, 9, 1.4, 3), rivR = circ(1.8, 10);
  function drawFlag(f) {
    const c = Math.cos(rad(f)), s = Math.sin(rad(f));
    const at = (u, v, w) => [XF + w, YF + u * c - v * s, ZF + u * s + v * c];
    put(stem, slab(P, stemR, at, 1.2, 0));
    put(plate, slab(P, plateR, at, 1.2, 0));
    put(rivet, slab(P, rivR, at, 2, 1.2));
  }

  // the door, hinged at its foot, and the latch on its outer face
  const door = solid(g), latch = solid(g), latchR = rrect(-3, HT - 8, 3, HT - 4, 1, 2);
  function drawDoor(a) {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const at = (u, v, w) => [u, L + 1 + w * c + v * s, PH + v * c - w * s];
    const outer = ce * c - C.k * s > 0;
    put(door, slab(P, profile, at, outer ? 1 : -1, outer ? -1 : 1));
    put(latch, outer ? slab(P, latchR, at, 2.6, 1) : { sil: "", crease: "" });
  }

  // the letter, flat, its flap's V on top at its near end; only what is still outside the box is drawn
  const env = solid(g), flap = mk("path", { class: "nf lo" }, g);
  function drawEnv(t) {
    const y0 = lerp(OUT, L - EL - 4, sm(0.15, 0.8, t)), y1 = y0 + EL, yc = Math.max(y0, L + 0.4);
    const z = EZ + LIFT * (1 - sm(0, 0.35, t)) + ET;
    if (y1 - yc < 2) { put(env, { sil: "", crease: "" }); flap.setAttribute("d", ""); return; }
    const [er, ei] = rings(-EW / 2, yc, EW / 2, y1, 1.2, 0.7);
    put(env, prism(P, front, er, ei, z - ET, z));
    const apex = [0, y1 - 13];
    const cut = (b) => {
      if (b[1] < yc) return "";
      const a = apex[1] >= yc ? apex : [lerp(apex[0], b[0], (yc - apex[1]) / (b[1] - apex[1])), yc];
      return open([P(a[0], a[1], z), P(b[0], b[1], z)]);
    };
    flap.setAttribute("d", cut([-EW / 2 + 1, y1 - 0.8]) + cut([EW / 2 - 1, y1 - 0.8]));
  }

  /** The door's angle with the letter t of the way in: open before it reaches the slot, shut once it is inside. */
  const doorAt = (t) => (t < 0.5 ? lerp(AJAR, swing, sm(0, 0.3, t)) : swing * (1 - sm(0.8, 1, t)));

  const sp = spring(0), ft = tween(0);
  let dT = NaN, dF = NaN, up = false;
  env.sil.classList.add("hi");
  const loop = register(stage, (dt, now) => {
    const moving = stepS(sp, dt), t = clamp(sp.x, 0, 1);
    if (t > UP !== up) {
      up = !up;
      tset(ft, up ? 90 : 0, now, 0);
      env.sil.classList.toggle("hi", !up);
      for (const el of [stem, plate]) el.sil.classList.toggle("hi", up);
    }
    const f = tval(ft, now);
    if (t !== dT) { dT = t; drawDoor(doorAt(t)); drawEnv(t); }
    if (f !== dF) { dF = f; drawFlag(f); }
    return moving || !tdone(ft, now);
  });
  bag.add(loop.unregister);
  drawFlag(0); drawDoor(AJAR); drawEnv(0);

  // the fixed screen line from the letter at rest to the middle of the box: the pointer's place along it is how far in the letter goes
  const A = P(0, OUT + EL / 2, EZ + LIFT), Bx = P(0, 0, PH + HS);
  const dx = Bx[0] - A[0], dy = Bx[1] - A[1], dd = dx * dx + dy * dy;
  function aim(t, here) {
    read.textContent = !here ? "rest" : t > UP ? "flag up" : `mail ${Math.round(t * 100)}%`;
    if (t === sp.t) return;
    sp.t = t;
    loop.wake();
  }
  read.textContent = "rest";

  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(Math.round(clamp(((sx - A[0]) * dx + (sy - A[1]) * dy) / dd, 0, 1) * 100) / 100, true),
    leave: () => aim(0, false),
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { swing = v; dT = NaN; loop.wake(); },
    destroy: bag.dispose,
  };
}

illustration({
  name: "mailbox",
  means: "A mailbox: bring the pointer in and the door swings down, the letter slides inside, the door shuts and the flag goes up.",
  rules: [1, 5, 8, 9],
  range: [80, 100, 120],
  tour: [[142, 165], [185, 152], [230, 100], null],
  mount,
});

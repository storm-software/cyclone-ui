/* eslint-disable -- plain JavaScript on the HL kernel, checked by the cyclone-ui-illustration skill's validate.mjs and look.mjs */
/**
 * Flag: a flag run up to the top of its pole, a circled check on its cloth;
 * the cloth and its check are the bright mark at rest. The pointer's height sets how far up the pole the flag stands, on a
 * spring; the cloth ripples harder while it travels, and goes bright again
 * only once it is back at the top. Leaving runs it up again. The read-out
 * says how far up it is. The slider is how hard the cloth ripples in travel.
 *
 * What gives a flagpole away: a tall thin pole on a stepped round base, a
 * ball finial, a halyard down the pole to a cleat, and a cloth on the hoist
 * that waves more towards its fly. The hit test maps the pointer's screen
 * height onto the pole's rest line, which never moves.
 */
const {
  Cam, circ, clamp, disposer, facing, fit, mk, open, pointer, poly, prism, proj, put, register, rings,
  solid, spring, stepS,
} = HL;

const H = 144, TOP = H - 4, FW = 76, FH = 44, LOW = FH + 22, PR = 2.4, HX = PR + 1;
const A0 = 5, WAVE = 1.4, SAMPLES = 14, FOLDS = [0.24, 0.8];
// the circled check on the cloth: its centre along the cloth and down from the top edge, its radius, and the tick's three points about the centre
const CU = FW * 0.52, CV = FH / 2, CRAD = 11, TICK = [[-5.5, 0], [-1.5, 4.5], [6, -5]];
const BOLD = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;

  // fitted to the base and the pole's top, with the cloth at its fullest ripple at the top
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-26, -26, -10], [26, 26, -10], [26, -26, -10], [-26, 26, -10], [0, 0, H + 7], [HX + FW, 20, TOP], [HX + FW, -20, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the stepped base, the pole, its finial, and the cleat the halyard ties off on
  put(solid(g), prism(P, front, circ(26, 40), circ(24.4, 40), -10, -4));
  put(solid(g), prism(P, front, circ(17, 32), circ(15.6, 32), -4, 0));
  put(solid(g), prism(P, front, circ(PR, 12), circ(PR - 0.7, 12), 0, H));
  put(solid(g), prism(P, front, circ(3.6, 12), circ(2.8, 12), H, H + 7));
  const [co, ci] = rings(PR - 0.6, -1.6, PR + 2.6, 1.6, 1.2, 0.5);
  put(solid(g), prism(P, front, co, ci, 10, 18));

  const halyard = mk("path", { class: "nf lo" }, g);
  const cloth = mk("path", { class: "sil" }, g), folds = mk("path", { class: "nf lo" }, g);
  const ring = mk("path", { class: "nf" }, g), tick = mk("path", { class: "nf" }, g);

  /** The cloth's sideways bow at u along it: none at the hoist, growing to the fly. */
  const bow = (u, a, ph) => a * (u / FW) * Math.sin(WAVE * Math.PI * (u / FW) + ph);

  let drawn = "";
  /** The flag with its top edge at height h, rippling a with phase ph. */
  function draw(h, a, ph) {
    const key = `${h.toFixed(2)} ${a.toFixed(2)} ${ph.toFixed(2)}`;
    if (key === drawn) return;
    drawn = key;
    const top = [], bot = [];
    for (let q = 0; q <= SAMPLES; q++) {
      const u = (q / SAMPLES) * FW, y = bow(u, a, ph), sag = 1.5 * (u / FW) ** 2;
      top.push(P(HX + u, y, h - sag)); bot.push(P(HX + u, y, h - FH - sag));
    }
    cloth.setAttribute("d", poly([...top, ...bot.reverse()]));
    folds.setAttribute("d", FOLDS.map((f) => { const k = Math.round(f * SAMPLES); return open([top[k], bot[SAMPLES - k]]); }).join(""));
    // the circled check rides the cloth's ripple: u along the cloth, v down from its top edge
    const on = (u, v) => P(HX + u, bow(u, a, ph), h - 1.5 * (u / FW) ** 2 - v);
    // five rings a third of a unit apart, overlapping into one heavier stroke, as the tick is
    ring.setAttribute("d", [-0.6, -0.3, 0, 0.3, 0.6].map((dr) => {
      const circle = [];
      for (let q = 0; q < 28; q++) { const t = (q / 28) * 2 * Math.PI; circle.push(on(CU + (CRAD + dr) * Math.cos(t), CV + (CRAD + dr) * Math.sin(t))); }
      return poly(circle);
    }).join(""));
    // a few copies half a unit apart, overlapping into one heavier stroke
    tick.setAttribute("d", BOLD.map(([ou, ov]) => open(TICK.map(([du, dv]) => on(CU + du + ou, CV + dv + ov)))).join(""));
    halyard.setAttribute("d", open([P(PR + 0.8, 0, H), P(HX, 0, h), P(HX, 0, h - FH), P(PR + 2.2, 0, 15)]));
  }

  const hs = spring(TOP);
  let ph = 0, a = A0;
  const B = register(stage, (dt) => {
    const moving = stepS(hs, dt);
    const speed = clamp(Math.abs(hs.v) / 160, 0, 1);
    a += (A0 + amp * speed - a) * clamp(dt * 6, 0, 1);
    ph += dt * (0.6 + 5 * speed);
    draw(hs.x, a, ph);
    const up = hs.x >= TOP - 1;
    for (const el of [cloth, ring, tick]) el.classList.toggle("hi", up);
    return moving || Math.abs(a - A0) > 0.02;
  });
  bag.add(B.unregister);

  // the pole's rest line on screen: the pointer's height maps onto it
  const yTop = P(0, 0, TOP)[1], yLow = P(0, 0, LOW)[1];

  function aim(t) {
    const h = t < 0 ? TOP : LOW + t * (TOP - LOW);
    if (h === hs.t) return;
    hs.t = h;
    read.textContent = t < 0 ? "rest" : `mast ${Math.round(t * 100)}%`;
    B.wake();
  }
  read.textContent = "rest";

  bag.add(pointer(stage, { move: ([, sy]) => aim(clamp((yLow - sy) / (yLow - yTop), 0, 1)), leave: () => aim(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { amp = v; B.wake(); },
    destroy: bag.dispose,
  };
}

illustration({
  name: "flag",
  means: "A checked flag run up to the top of its pole: the pointer's height lowers it down the pole, and leaving runs it back up.",
  rules: [1, 3, 5, 8],
  range: [3, 9, 16],
  tour: [[173, 110], [173, 194], [173, 150], null],
  mount,
});

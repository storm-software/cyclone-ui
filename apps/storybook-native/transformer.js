// Babel transformer wrapped around Expo's (metro.config.js passes its path;
// Metro workers inherit the environment). Two rewrites, native only:
//
// 1. Cyclone UI's colours are `oklch()` (tokens and a few components), which
//    React Native rejects ("not a valid color"), so native rendered unthemed.
//    Every oklch() literal becomes sRGB; web keeps oklch.
//    ponytail: clamps out-of-gamut colours instead of gamut-mapping; fine for
//    Cyclone's palette. Drop once @razorwind/tamagui emits sRGB for native.
// 2. Storybook requires every story file at startup, so one component that
//    throws on import (a DOM API at module scope) blanks the whole Storybook.
//    The generated storybook.requires.ts gets its require.context wrapped in
//    safeContext (.rnstorybook/safe-context.tsx), which turns such a file into
//    a "Native load errors" story showing the error.
const upstream = () => require(process.env.CYCLONE_UPSTREAM_BABEL_TRANSFORMER);

const OKLCH =
  /oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+)(%?))?\s*\)/g;

const toSrgb = (L, C, H) => {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ].map(x => {
    const v = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, v)) * 255);
  });
};

const STORY_CONTEXT = /req: (require\.context\([\s\S]*?\n\s*\)),/g;
const wrapStoryContexts = src =>
  src.replace(STORY_CONTEXT, 'req: require("./safe-context").safeContext($1),');

const replaceOklch = src =>
  src.replace(OKLCH, (_, L, C, H, alpha, pct) => {
    const [r, g, b] = toSrgb(+L, +C, +H);
    if (alpha === undefined) {
      return `#${[r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")}`;
    }
    return `rgba(${r}, ${g}, ${b}, ${pct ? +alpha / 100 : +alpha})`;
  });

const rewrite = ({ filename, src }) => {
  if (filename.endsWith("storybook.requires.ts")) return wrapStoryContexts(src);
  return src.includes("oklch(") ? replaceOklch(src) : src;
};

module.exports = {
  getCacheKey: (...args) =>
    `${upstream().getCacheKey?.(...args) ?? ""}:cyclone-native-1`,
  transform: props =>
    upstream().transform(
      props.options.platform === "web"
        ? props
        : { ...props, src: rewrite(props) }
    )
};

// `node transformer.js`: oklch values expected by colorjs.io.
if (require.main === module) {
  const assert = require("node:assert");
  assert.equal(replaceOklch("oklch(0.154794 0.002103 286.152)"), "#0c0c0d");
  assert.equal(replaceOklch("oklch(0.660285 0.180766 260.62)"), "#4d8eff");
  assert.equal(replaceOklch("oklch(0.47105 0.087291 77.607)"), "#765417");
  assert.equal(replaceOklch("oklch(1 0 0 / 0.5)"), "rgba(255, 255, 255, 0.5)");
  assert.equal(
    wrapStoryContexts(
      "req: require.context(\n      '../a',\n      true,\n      /x/\n    ),"
    ),
    "req: require(\"./safe-context\").safeContext(require.context(\n      '../a',\n      true,\n      /x/\n    )),"
  );
  console.log("ok");
}

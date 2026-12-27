/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/cyclone-ui.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/cyclone-ui
 Documentation:            https://docs.stormsoftware.com/projects/cyclone-ui
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

/**
 * Generates a Tamagui icon component for every icon in the Material Line Icons (line-md) collection, plus the extra icons in `assets/` (which replace any line-md icon of the same name).
 *
 * @remarks
 * The animated SVG assets are read from the `line-md` package and from `assets/*.svg` (drawn in the same style), parsed into element data with their animations, and turned into `src/icons/*.tsx`, `src/index.ts`, and `src/all.ts` with a Power Plant generator. The logo colors in `brand-colors.json` become the `BRAND_COLORS` of `@cyclone-ui/helpers`. Only the `regular`, `loop`, `filled`, and `filled-loop` variants are included, plus a `bold` variant read from each `regular` file at the original stroke width. Run with `pnpm --filter @cyclone-ui/icons generate`.
 */

import type { GeneratedDocument } from "@power-plant/core";
import { defineGenerator, execute } from "@power-plant/core";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { findPackageJSON } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { format, resolveConfig } from "prettier";

const VARIANTS = ["regular", "bold", "loop", "filled", "filled-loop"] as const;

type IconVariant = (typeof VARIANTS)[number];

/**
 * The factor applied to every stroke width, so the 2px line-md strokes render at 1.5px, closer to the thin lines of Material Design Light.
 *
 * @remarks
 * The `bold` variant is not scaled, so it keeps the original line-md strokes.
 *
 * @see https://github.com/Templarian/MaterialDesignLight
 */
const STROKE_SCALE = 0.75;

/**
 * Per-icon stroke factors for the `bold` variant, for icons whose original line-md strokes read too thin.
 */
const BOLD_STROKE_SCALE: Record<string, number> = {
  confirm: 2,
  minus: 2,
  plus: 1.5
};

/**
 * Extra factor on top of the variant scale, for icons that still read too thin.
 */
const ICON_STROKE_SCALE: Record<string, number> = {
  close: 1.5
};

/**
 * The stroke width of the visible lines in line-md.
 *
 * @remarks
 * Black mask strokes cut a gap next to a visible line (for example the slash of an `-off` icon). They are widened by the width the visible line lost, so the gap still meets the thinner line.
 */
const LINE_WIDTH = 2;

type Value = number | string;

interface IconAnimation {
  prop: string;
  transform?: "rotate" | "scale" | "translate";
  begin?: number;
  dur?: number;
  values: Value[];
  keyTimes?: number[];
  repeat?: boolean;
  freeze?: boolean;
}

interface IconElement {
  type: "circle" | "defs" | "g" | "mask" | "path" | "rect";
  props?: Record<string, Value>;
  origin?: [number, number];
  children?: IconElement[];
  animations?: IconAnimation[];
}

type ThemeMode = "light" | "dark";

interface BrandShades {
  base: string;
  active: string;
  inactive: string;
}

interface IconSpec {
  name: string;
  component: string;
  source: "line-md" | "assets";
  variants: Partial<Record<IconVariant, IconElement[]>>;
  /** The brand color shades per theme mode. A missing mode uses the theme's text color. */
  brand?: Partial<Record<ThemeMode, BrandShades>>;
}

interface IconsSpec {
  version: string;
  icons: IconSpec[];
}

/**
 * line-md icons left out of the package, because an `assets/` icon under another name replaced them.
 */
const EXCLUDED = new Set([
  "email-opened",
  "email-opened-alt",
  "email-opened-multiple"
]);

// Identifiers exported by the hand-written modules
const RESERVED = new Set([
  "DeviceIcon",
  "DeviceIconProps",
  "FileExtensionIcon",
  "FileExtensionIconProps",
  "FileIcon",
  "FileIconProps",
  "ICON_VARIANTS",
  "IconAnimation",
  "IconBrandColor",
  "IconComponent",
  "IconElement",
  "IconProps",
  "IconSize",
  "IconVariant",
  "IconVariants",
  "allIcons",
  "createIcon",
  "resolveIconSize"
]);

/** The generated brand colors, which other packages read too. */
const BRAND_COLORS_PATH = "../../packages/helpers/src/brand-colors.ts";

interface IconsOptions {
  root: string;
}

/**
 * The page backgrounds a brand color is checked against. Below {@link MINIMUM_BRAND_CONTRAST} the color is close to invisible (a navy logo in a dark theme), so that mode uses the theme's text color instead.
 */
const BRAND_BACKGROUNDS: Record<ThemeMode, string> = {
  light: "#fafafa",
  dark: "#151518"
};

/**
 * The lowest WCAG contrast ratio a brand color may have against its mode's background. The ratio understates how fast dark colors vanish on a dark background (Slack's aubergine is 1.3), while a yellow at the same ratio on white still reads, so the dark cut-off is higher.
 */
// ponytail: one cut-off against one background per mode; give a logo that still reads badly a `{ light, dark }` entry in brand-colors.json
const MINIMUM_BRAND_CONTRAST: Record<ThemeMode, number> = {
  light: 1.25,
  dark: 2
};

interface ColorMath {
  colorStateShades: (
    hex: string,
    theme: ThemeMode
  ) => Pick<BrandShades, "active" | "inactive"> | undefined;
  contrastRatio: (first: string, second: string) => number;
}

/**
 * The brand color shades of one `brand-colors.json` entry, with the `active` and `inactive` shades the theme color tokens would have.
 *
 * @remarks
 * A mode is left out when the color has no hue to keep (GitHub's black) or cannot be seen on that mode's background.
 */
function brandShades(
  color: string | Record<ThemeMode, string>,
  { colorStateShades, contrastRatio }: ColorMath
): IconSpec["brand"] {
  const brand: IconSpec["brand"] = {};
  for (const mode of ["light", "dark"] as const) {
    const base = (
      typeof color === "string" ? color : color[mode]
    ).toLowerCase();
    if (!/^#[\da-f]{6}$/.test(base)) {
      throw new Error(`Invalid brand color: ${base}`);
    }
    const shades = colorStateShades(base, mode);
    if (
      shades &&
      contrastRatio(base, BRAND_BACKGROUNDS[mode]) >=
        MINIMUM_BRAND_CONTRAST[mode]
    ) {
      brand[mode] = { base, ...shades };
    }
  }

  return brand;
}

const HEADER = `/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/cyclone-ui.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/cyclone-ui
 Documentation:            https://docs.stormsoftware.com/projects/cyclone-ui
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */
`;

const GENERATED_NOTICE = (source: string) =>
  `// This file is generated by \`scripts/generate.ts\` from ${source}. Do not edit it manually.`;

const LINE_MD_SOURCE = (version: string) => `line-md@${version} (MIT)`;

const schema = {
  type: "object",
  title: "Material Line Icons",
  description:
    "The SVG elements and animations of every Material Line Icon, for each icon variant.",
  properties: {
    version: {
      type: "string",
      description: "The version of `line-md` the icons were read from."
    },
    icons: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "The line-md icon name." },
          component: {
            type: "string",
            description: "The generated component name."
          },
          source: { type: "string", enum: ["line-md", "assets"] },
          brand: {
            type: "object",
            description:
              "The brand color shades of a logo, for the light and dark theme modes."
          },
          variants: {
            type: "object",
            properties: Object.fromEntries(
              VARIANTS.map(variant => [
                variant,
                { type: "array", items: { type: "object" } }
              ])
            )
          }
        },
        required: ["name", "component", "source", "variants"]
      }
    }
  },
  required: ["version", "icons"]
};

const toPascalCase = (name: string) =>
  name
    .split("-")
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

/** Asset names whose component name is not the PascalCase of the file name. */
const COMPONENT_NAMES: Record<string, string> = {
  "cyclone-ui": "CycloneUI",
  openai: "OpenAI",
  "openai-alt": "OpenAIAlt"
};

const toCamelCase = (name: string) =>
  name.replace(/-(\w)/g, (_, char: string) => char.toUpperCase());

const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * Split an icon file name into its base name and variant, or `undefined` for the variants that are not included (`twotone` and the `-transition` icons).
 *
 * @remarks
 * A few chat icons spell their filled "off" icon `-filled-off`; those are read as `-off-filled`.
 */
function parseName(
  file: string
): { name: string; variant: IconVariant } | undefined {
  const name = file
    .slice(0, -".svg".length)
    .replace(/-filled-off$/, "-off-filled");
  if (name.split("-").includes("twotone") || name.endsWith("-transition")) {
    return undefined;
  }

  for (const variant of ["filled-loop", "filled", "loop", "bold"] as const) {
    if (name.endsWith(`-${variant}`)) {
      return { name: name.slice(0, -variant.length - 1), variant };
    }
  }

  return { name, variant: "regular" };
}

const parseTime = (value: string, file: string) => {
  const match = /^(-?[\d.]+)(ms|s)$/.exec(value);
  if (!match) {
    throw new Error(`Unsupported time "${value}" in ${file}`);
  }

  return round(Number(match[1]) / (match[2] === "ms" ? 1000 : 1));
};

const toValue = (value: string): Value =>
  /^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) ? Number(value) : value;

const ELEMENT_TYPES = new Set(["circle", "defs", "g", "mask", "path", "rect"]);

const ELEMENT_ATTRIBUTES = new Set([
  "cx",
  "cy",
  "d",
  "fill",
  "fill-opacity",
  "height",
  "id",
  "mask",
  "opacity",
  "r",
  "stroke",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-width",
  "transform",
  "width",
  "x",
  "y"
]);

/**
 * Presentation props inherited from parent elements, used to resolve `to` animations and mask cut strokes.
 */
const INHERITED_PROPS = new Set([
  "fillOpacity",
  "stroke",
  "strokeDasharray",
  "strokeDashoffset",
  "strokeWidth"
]);

/**
 * The SVG initial values, used as the start of a `to` animation when nothing sets or inherits the prop.
 */
const INITIAL_VALUES: Record<string, Value> = {
  cx: 0,
  cy: 0,
  fillOpacity: 1,
  opacity: 1,
  r: 0,
  strokeDashoffset: 0,
  x: 0,
  y: 0
};

interface ParseContext {
  file: string;
  inMask: boolean;
  inherited: Record<string, Value>;
  maskIds: Map<string, string>;
  /**
   * The factor applied to stroke widths: `STROKE_SCALE`, or 1 for the `bold` variant.
   */
  strokeScale: number;
  /**
   * The inherited stroke width, before scaling.
   */
  strokeWidth?: Value;
}

/**
 * Scale a stroke width: thinner for visible lines, wider for the black strokes that cut gaps in a mask.
 */
const scaleStrokeWidth = (
  width: Value,
  stroke: Value | undefined,
  context: ParseContext
) => {
  if (typeof width !== "number") {
    throw new TypeError(
      `Unsupported stroke width "${width}" in ${context.file}`
    );
  }

  return round(
    context.inMask && stroke === "#000"
      ? width + LINE_WIDTH * (1 - context.strokeScale)
      : width * context.strokeScale
  );
};

interface Node {
  tag: string;
  attributes: Record<string, string>;
  children: Node[];
}

/**
 * Parse the markup of a line-md SVG file into a tree of nodes.
 */
function parseMarkup(svg: string, file: string): Node {
  const root: Node = { tag: "#root", attributes: {}, children: [] };
  const stack = [root];

  for (const [, closing, tag, rest, selfClosing] of svg.matchAll(
    /<(\/?)([a-z]+)\b([^>]*?)(\/?)>/gi
  )) {
    if (closing) {
      if (stack.pop()?.tag !== tag) {
        throw new Error(`Unbalanced </${tag}> in ${file}`);
      }
      continue;
    }

    const node: Node = {
      tag: tag!,
      attributes: Object.fromEntries(
        [...rest!.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [
          key!,
          value!
        ])
      ),
      children: []
    };
    stack.at(-1)!.children.push(node);
    if (!selfClosing) {
      stack.push(node);
    }
  }

  const [svgNode] = root.children;
  if (root.children.length !== 1 || svgNode?.tag !== "svg") {
    throw new Error(`Expected a single <svg> element in ${file}`);
  }
  for (const [key, value] of Object.entries(svgNode.attributes)) {
    if (
      key === "viewBox"
        ? value !== "0 0 24 24"
        : !["xmlns", "width", "height"].includes(key)
    ) {
      throw new Error(`Unsupported <svg ${key}="${value}"> in ${file}`);
    }
  }

  return svgNode;
}

function parseAnimation(
  node: Node,
  element: IconElement,
  context: ParseContext
): IconAnimation {
  const { file } = context;
  const allowed =
    node.tag === "set"
      ? ["attributeName", "begin", "fill", "to"]
      : [
          "attributeName",
          "begin",
          "dur",
          "fill",
          "keyTimes",
          "repeatCount",
          "to",
          "values",
          ...(node.tag === "animateTransform" ? ["type"] : [])
        ];
  for (const key of Object.keys(node.attributes)) {
    if (!allowed.includes(key)) {
      throw new Error(
        `Unsupported "${key}" attribute on <${node.tag}> in ${file}`
      );
    }
  }

  const {
    attributeName,
    begin,
    dur,
    fill,
    keyTimes,
    repeatCount,
    to,
    values,
    type
  } = node.attributes;
  const isTransform = node.tag === "animateTransform";
  if (
    isTransform
      ? attributeName !== "transform" ||
        !["rotate", "scale", "translate"].includes(type!)
      : !attributeName
  ) {
    throw new Error(`Unsupported <${node.tag}> target in ${file}`);
  }

  const prop = toCamelCase(attributeName!);
  if (!isTransform && !ELEMENT_ATTRIBUTES.has(attributeName!)) {
    throw new Error(
      `Unsupported animated attribute "${attributeName}" in ${file}`
    );
  }
  if ((values === undefined) === (to === undefined)) {
    throw new Error(
      `Expected either "values" or "to" on <${node.tag}> in ${file}`
    );
  }

  let parsedValues = (values ?? to!)
    .split(";")
    .map(value => (isTransform ? value.trim() : toValue(value.trim())));
  if (prop === "strokeWidth") {
    const stroke = element.props?.stroke ?? context.inherited.stroke;
    parsedValues = parsedValues.map(value =>
      scaleStrokeWidth(value, stroke, context)
    );
  }

  // A `to` animation starts from the underlying value; resolve it when that value is inherited
  if (
    values === undefined &&
    node.tag !== "set" &&
    element.props?.[prop] === undefined &&
    !element.animations?.some(animation => animation.prop === prop)
  ) {
    const inherited = context.inherited[prop] ?? INITIAL_VALUES[prop];
    if (inherited === undefined) {
      throw new Error(
        `No underlying "${attributeName}" value for a "to" animation in ${file}`
      );
    }
    parsedValues = [inherited, ...parsedValues];
  }

  if (repeatCount !== undefined && repeatCount !== "indefinite") {
    throw new Error(`Unsupported repeatCount "${repeatCount}" in ${file}`);
  }
  if (fill !== undefined && fill !== "freeze" && fill !== "remove") {
    throw new Error(`Unsupported fill "${fill}" on <${node.tag}> in ${file}`);
  }
  if (node.tag !== "set" && dur === undefined) {
    throw new Error(`Missing "dur" on <${node.tag}> in ${file}`);
  }

  // Keys are added in this order so the generated data reads prop, timing, then values
  const animation = { prop } as IconAnimation;
  if (isTransform) {
    animation.transform = type as IconAnimation["transform"];
  }
  if (begin !== undefined && parseTime(begin, file) !== 0) {
    animation.begin = parseTime(begin, file);
  }
  if (dur !== undefined) {
    animation.dur = parseTime(dur, file);
  }
  animation.values = parsedValues;
  if (keyTimes !== undefined) {
    animation.keyTimes = keyTimes.split(";").map(Number);
  }
  if (repeatCount === "indefinite") {
    animation.repeat = true;
  }
  if (fill === "freeze") {
    animation.freeze = true;
  }

  return animation;
}

function parseElement(node: Node, context: ParseContext): IconElement {
  const { file } = context;
  if (!ELEMENT_TYPES.has(node.tag)) {
    throw new Error(`Unsupported <${node.tag}> element in ${file}`);
  }

  const element: IconElement = { type: node.tag as IconElement["type"] };
  const props: Record<string, Value> = {};
  for (const [key, value] of Object.entries(node.attributes)) {
    if (key === "style") {
      const match = /^transform-origin:\s*(-?[\d.]+)px\s+(-?[\d.]+)px;?$/.exec(
        value.trim()
      );
      if (!match) {
        throw new Error(`Unsupported style "${value}" in ${file}`);
      }
      element.origin = [Number(match[1]), Number(match[2])];
    } else if (!ELEMENT_ATTRIBUTES.has(key)) {
      throw new Error(
        `Unsupported "${key}" attribute on <${node.tag}> in ${file}`
      );
    } else if (key === "id") {
      const id = `m${context.maskIds.size}`;
      context.maskIds.set(value, id);
      props.id = id;
    } else if (key === "mask") {
      const id = context.maskIds.get(/^url\(#(.+)\)$/.exec(value)?.[1] ?? "");
      if (!id) {
        throw new Error(`Unknown mask "${value}" in ${file}`);
      }
      props.mask = id;
    } else {
      props[toCamelCase(key)] = key === "transform" ? value : toValue(value);
    }
  }
  const strokeWidth = props.strokeWidth ?? context.strokeWidth;
  if (props.strokeWidth !== undefined) {
    props.strokeWidth = scaleStrokeWidth(
      props.strokeWidth,
      props.stroke ?? context.inherited.stroke,
      context
    );
  } else if (
    context.inMask &&
    props.stroke === "#000" &&
    strokeWidth !== undefined
  ) {
    // A cut stroke that inherits its width from a visible-line group is widened on its own
    props.strokeWidth = scaleStrokeWidth(strokeWidth, "#000", context);
  }
  if (Object.keys(props).length > 0) {
    element.props = props;
  }

  const childContext: ParseContext = {
    ...context,
    inMask: context.inMask || node.tag === "mask",
    inherited: {
      ...context.inherited,
      ...Object.fromEntries(
        Object.entries(props).filter(([key]) => INHERITED_PROPS.has(key))
      )
    },
    strokeWidth
  };

  const children: IconElement[] = [];
  const animations: IconAnimation[] = [];
  for (const child of node.children) {
    if (["animate", "animateTransform", "set"].includes(child.tag)) {
      element.animations = animations;
      animations.push(parseAnimation(child, element, childContext));
    } else {
      children.push(parseElement(child, childContext));
    }
  }
  if (children.length > 0) {
    element.children = children;
  }
  if (animations.length > 0) {
    // Later `begin` times have priority, as in SVG; the sort is stable for equal times
    element.animations = animations.sort(
      (a, b) => (a.begin ?? 0) - (b.begin ?? 0)
    );
  } else {
    delete element.animations;
  }

  return element;
}

function parseSvg(
  svg: string,
  file: string,
  strokeScale = STROKE_SCALE
): IconElement[] {
  const context: ParseContext = {
    file,
    inMask: false,
    inherited: {},
    maskIds: new Map(),
    strokeScale
  };

  return parseMarkup(svg, file).children.map(node =>
    parseElement(node, context)
  );
}

/**
 * Serialize data as a TypeScript expression, with unquoted keys where possible.
 */
const toSource = (value: unknown): string => {
  if (Array.isArray(value)) {
    return `[${value.map(toSource).join(", ")}]`;
  }
  if (value && typeof value === "object") {
    return `{ ${Object.entries(value)
      .map(
        ([key, item]) =>
          `${/^[a-z_$][\w$]*$/i.test(key) ? key : JSON.stringify(key)}: ${toSource(item)}`
      )
      .join(", ")} }`;
  }

  return JSON.stringify(value);
};

const describeVariants = (icon: IconSpec) =>
  VARIANTS.filter(variant => icon.variants[variant])
    .map(variant => `\`${variant}\``)
    .join(", ");

const renderIcon = (icon: IconSpec, version: string) => `${HEADER}
${GENERATED_NOTICE(icon.source === "line-md" ? LINE_MD_SOURCE(version) : `assets/${icon.name}*.svg`)}

"use client";

${icon.brand ? `import { getBrandColor } from "@cyclone-ui/helpers/get-brand-color";\n` : ""}import { createIcon } from "../create-icon";

/**
 * ${
   icon.source === "line-md"
     ? `The Material Line Icons \`${icon.name}\` icon`
     : `The \`${icon.name}\` icon, drawn in the Material Line Icons style`
 }, with the ${describeVariants(icon)} variants.${
   icon.brand ? " `brandColor` paints it in its brand color." : ""
 }${
   icon.source === "line-md"
     ? `\n *\n * @see https://icon-sets.iconify.design/line-md/?icon-filter=${icon.name}`
     : ""
 }
 */
export const ${icon.component} = createIcon("${icon.component}", ${toSource(
  Object.fromEntries(
    VARIANTS.filter(variant => icon.variants[variant]).map(variant => [
      variant,
      icon.variants[variant]
    ])
  )
)}${icon.brand ? ", getBrandColor" : ""});
`;

const renderIndex = (spec: IconsSpec) => `${HEADER}
${GENERATED_NOTICE(LINE_MD_SOURCE(spec.version))}
// organize-imports-ignore -- it sorts \`Rotate90\` after \`Rotate270\`, unlike the lint rules

import * as vectors from "./vectors";

export * from "./all";
export * from "./create-icon";
export * from "./DeviceIcon";
export * from "./FileExtensionIcon";
export * from "./FileIcon";
${spec.icons
  .map(icon => `export { ${icon.component} } from "./icons/${icon.component}";`)
  .join("\n")}
export * from "./ThemeableIcon";
export * from "./types";
export { vectors };
`;

const renderAll = (spec: IconsSpec) => `${HEADER}
${GENERATED_NOTICE(LINE_MD_SOURCE(spec.version))}

${spec.icons
  .map(icon => `import { ${icon.component} } from "./icons/${icon.component}";`)
  .join("\n")}
import type { IconComponent } from "./types";

/**
 * Every icon component, keyed by component name.
 */
export const allIcons: { [component: string]: IconComponent } = {
${spec.icons.map(icon => `  ${icon.component}`).join(",\n")}
};
`;

const renderBrandColors = (spec: IconsSpec) => {
  const logos = spec.icons.filter(icon => icon.brand);

  return `${HEADER}
// This file is generated by \`components/icons/scripts/generate.ts\` from \`components/icons/brand-colors.json\`. Do not edit it manually.

import type { BrandColors } from "./get-brand-color";

/**
 * A brand with a color: the component name of its \`@cyclone-ui/icons\` logo.
 */
export type BrandName =
${logos.map(icon => `  | "${icon.component}"`).join("\n")};

/**
 * The color of every brand that has a logo in \`@cyclone-ui/icons\`, with its \`active\` and \`inactive\` shades in the light and dark theme modes.
 */
export const BRAND_COLORS: Record<BrandName, BrandColors> = {
${logos.map(icon => `  ${icon.component}: ${toSource(icon.brand)}`).join(",\n")}
};
`;
};

const document = (path: string, content: string): GeneratedDocument => ({
  path,
  language: path.endsWith(".tsx") ? "tsx" : "ts",
  chunks: [{ content }]
});

/**
 * Read the icons of one directory of SVG files, grouped by base name.
 */
async function readIcons(
  dir: string,
  source: IconSpec["source"]
): Promise<IconSpec[]> {
  const icons = new Map<string, IconSpec>();
  for (const file of (await readdir(dir))
    .filter(file => file.endsWith(".svg"))
    .sort()) {
    const parsed = parseName(file);
    if (!parsed) {
      continue;
    }

    const icon = icons.get(parsed.name) ?? {
      name: parsed.name,
      component: COMPONENT_NAMES[parsed.name] ?? toPascalCase(parsed.name),
      source,
      variants: {}
    };
    // A `-bold` asset replaces the bold variant derived from the regular file.
    if (parsed.variant !== "bold" && icon.variants[parsed.variant]) {
      throw new Error(
        `Duplicate ${parsed.variant} variant of ${parsed.name} in ${dir}`
      );
    }
    const path = join(dir, file);
    const svg = await readFile(path, "utf8");
    const extra = ICON_STROKE_SCALE[parsed.name] ?? 1;
    icon.variants[parsed.variant] = parseSvg(svg, path, STROKE_SCALE * extra);
    if (parsed.variant === "regular") {
      icon.variants.bold ??= parseSvg(
        svg,
        path,
        (BOLD_STROKE_SCALE[parsed.name] ?? 1) * extra
      );
    }
    icons.set(parsed.name, icon);
  }

  return [...icons.values()];
}

export const generator = defineGenerator<IconsSpec, IconsOptions, string[]>({
  meta: {
    name: "line-md-icons",
    title: "Material Line Icons",
    description:
      "Generates a Tamagui icon component for every icon in the Material Line Icons collection.",
    links: ["https://github.com/cyberalien/line-md"]
  },
  schema: {
    schema,
    meta: {
      name: "line-md-icons",
      title: "Material Line Icons",
      spec: "The SVG elements and animations of every Material Line Icon, for each icon variant."
    }
  },
  input: {
    meta: {
      name: "line-md-assets",
      title: "Material Line Icons Assets",
      readFrom:
        "The animated SVG assets shipped in the `line-md` package, and the extra icons in `assets/`."
    },
    input: async ({ root }) => {
      const packagePath = findPackageJSON(
        "line-md",
        pathToFileURL(join(root, "package.json"))
      );
      if (!packagePath) {
        throw new Error("Unable to locate the `line-md` package");
      }
      const { version } = JSON.parse(await readFile(packagePath, "utf8"));

      // An icon in `assets/` replaces the line-md icon of the same name
      const assets = await readIcons(join(root, "assets"), "assets");
      const overridden = new Set(assets.map(icon => icon.name));
      const icons = [
        ...(
          await readIcons(join(dirname(packagePath), "svg"), "line-md")
        ).filter(
          icon => !overridden.has(icon.name) && !EXCLUDED.has(icon.name)
        ),
        ...assets
      ];

      // The token state rules live in the theme builder. They are loaded by path, at generation time only, so building the icons does not depend on it.
      const colorMath = (await import(
        pathToFileURL(
          join(root, "../../packages/theme-builder/src/preprocessor.ts")
        ).href
      )) as ColorMath;
      const brandColors: Record<string, string | Record<ThemeMode, string>> =
        JSON.parse(await readFile(join(root, "brand-colors.json"), "utf8"));
      for (const icon of icons) {
        const color = brandColors[icon.component];
        if (color) {
          icon.brand = brandShades(color, colorMath);
          delete brandColors[icon.component];
        }
      }
      const unknown = Object.keys(brandColors);
      if (unknown.length > 0) {
        throw new Error(
          `brand-colors.json names icons that do not exist: ${unknown.join(", ")}`
        );
      }

      return { version, icons };
    }
  },
  generator: specIn => {
    // Natural order (`Rotate90` before `Rotate180`), as the lint rules sort exports
    const spec = {
      ...specIn,
      icons: specIn.icons.toSorted((a, b) =>
        a.component.localeCompare(b.component, "en", { numeric: true })
      )
    };

    const components = new Set<string>();
    const filenames = new Set<string>();
    const reservedFilenames = new Set(
      spec.icons.map(icon => icon.component.toLowerCase())
    );
    for (const icon of spec.icons) {
      if (RESERVED.has(icon.component)) {
        throw new Error(`Reserved icon component name: ${icon.component}`);
      }
      if (components.has(icon.component)) {
        throw new Error(`Duplicate icon component name: ${icon.component}`);
      }
      components.add(icon.component);

      // Distinct line-md names can produce filenames that differ only by case.
      // Give the later icon a stable suffix so TypeScript and Git can use both.
      if (filenames.has(icon.component.toLowerCase())) {
        const name = icon.component;
        let suffix = 2;
        while (reservedFilenames.has(`${name}${suffix}`.toLowerCase())) {
          suffix++;
        }
        icon.component = `${name}${suffix}`;
        reservedFilenames.add(icon.component.toLowerCase());
      }
      filenames.add(icon.component.toLowerCase());
    }

    return Object.fromEntries(
      [
        ...spec.icons.map(icon =>
          document(
            // `.tsx` (without JSX) keeps the icons `registry:component` items in the Cyclone registry
            `src/icons/${icon.component}.tsx`,
            renderIcon(icon, spec.version)
          )
        ),
        document("src/index.ts", renderIndex(spec)),
        document("src/all.ts", renderAll(spec)),
        document(BRAND_COLORS_PATH, renderBrandColors(spec))
      ].map(doc => [doc.path, doc])
    );
  },
  output: {
    meta: {
      name: "file-system",
      title: "File System",
      description:
        "Formats and writes the generated documents to the package, and removes stale icon files."
    },
    output: async (_spec, { root }, documents) => {
      const iconsDir = join(root, "src", "icons");
      await mkdir(iconsDir, { recursive: true });

      const stale = (await readdir(iconsDir)).filter(
        file => !documents[`src/icons/${file}`]
      );
      await Promise.all(stale.map(async file => rm(join(iconsDir, file))));

      const paths = Object.keys(documents);
      const config = await resolveConfig(join(root, "src", "index.ts"));
      await Promise.all(
        Object.values(documents).map(async ({ path, chunks = [] }) => {
          const filepath = join(root, path);

          return writeFile(
            filepath,
            await format(chunks.map(chunk => chunk.content ?? "").join(""), {
              ...config,
              filepath
            })
          );
        })
      );

      return paths;
    }
  }
});

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const written = await execute(generator, {
  root,
  cwd: root,
  settings: { skipStorage: true }
});

console.log(
  ` ✔ Generated ${written.length - 3} Material Line Icons components in ${join(
    root,
    "src"
  )}`
);

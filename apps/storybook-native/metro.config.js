// Metro config for the on-device Storybook. Expo's defaults already watch the
// pnpm workspace; the fixes below make the component sources bundle for native.
const fs = require("node:fs");
const path = require("node:path");
const { builtinModules } = require("node:module");
const { getDefaultConfig } = require("expo/metro-config");
const {
  withStorybook
} = require("@storybook/react-native/metro/withStorybook");
const { dependencies } = require("./package.json");

const workspaceRoot = path.resolve(__dirname, "../..");
const config = getDefaultConfig(__dirname);

// `@cyclone-ui/*` resolve to `src`, as in the web Storybook (.storybook/main.ts),
// so stories render the current code without building every `dist` first.
const sources = new Map();
for (const dir of ["packages", "components"]) {
  for (const name of fs.readdirSync(path.join(workspaceRoot, dir))) {
    const root = path.join(workspaceRoot, dir, name);
    let pkg;
    try {
      pkg = JSON.parse(
        fs.readFileSync(path.join(root, "package.json"), "utf8")
      );
    } catch {
      continue;
    }
    for (const key of ["."].concat(Object.keys(pkg.exports ?? {}))) {
      if (key.includes("*") || key === "./package.json") continue;
      const sub = key === "." ? "index" : key.slice(2);
      const file = [
        ".native.ts",
        ".native.tsx",
        ".ts",
        ".tsx",
        "/index.ts",
        "/index.tsx"
      ]
        .map(ext => path.join(root, "src", sub + ext))
        .find(fs.existsSync);
      if (file)
        sources.set(key === "." ? pkg.name : `${pkg.name}/${sub}`, file);
    }
  }
}

const shims = {
  // @stryke/type-checks (via @cyclone-ui/helpers) imports "node:buffer".
  "node:buffer": "buffer",
  // jsonc-parser's default UMD build hides its requires from Metro.
  "jsonc-parser": "jsonc-parser/lib/esm/main.js",
  // The tokens config ships the web-only motion driver; native gets RN's.
  "@tamagui/config/animations-motion": "@tamagui/config/animations-rn"
};

// pnpm gives packages one copy per peer set, so components and this app see
// separate React Native / Tamagui copies (two configs, "Invalid hook call").
// Everything this app depends on resolves from here, wherever it's imported;
// @tamagui/web (holds the Tamagui config) follows the app's @tamagui/core.
const appOrigin = path.join(__dirname, "package.json");
const coreOrigin = fs.realpathSync(
  path.join(__dirname, "node_modules/@tamagui/core/package.json")
);
const owns = (dep, name) => name === dep || name.startsWith(`${dep}/`);
const originFor = name =>
  Object.keys(dependencies).some(dep => owns(dep, name))
    ? appOrigin
    : owns("@tamagui/web", name)
      ? coreOrigin
      : undefined;

// Unresolvable on native, but only reached by web-only stories (react-email's
// Node renderer) or by optional requires guarded at runtime (framer-motion,
// bottom-sheet). An empty module keeps one web-only story from failing the
// whole bundle; that story then shows its own error on the device.
const nodeBuiltins = new Set(
  builtinModules.flatMap(name => [name, `node:${name}`])
);
const optional = new Set(["@emotion/is-prop-valid", "@shopify/flash-list"]);

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const name = shims[moduleName] ?? moduleName;
  if (sources.has(name)) {
    return { type: "sourceFile", filePath: sources.get(name) };
  }
  const origin = originFor(name);
  try {
    return context.resolveRequest(
      origin ? { ...context, originModulePath: origin } : context,
      name,
      platform
    );
  } catch (error) {
    if (nodeBuiltins.has(name) || optional.has(name)) return { type: "empty" };
    throw error;
  }
};

// oklch() → sRGB, and fault-tolerant story loading (see transformer.js).
process.env.CYCLONE_UPSTREAM_BABEL_TRANSFORMER =
  config.transformer.babelTransformerPath;
config.transformer.babelTransformerPath = require.resolve("./transformer.js");

module.exports = withStorybook(config);

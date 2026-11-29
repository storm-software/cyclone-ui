import { createRequire } from "node:module";
import { dirname } from "node:path";
import { defineConfig } from "vitest/config";
import {
  componentDistJsx,
  reactNativeWebAliases
} from "../../tools/config/vitest.component";

// `@cyclone-ui/state` and the tokens' config resolve another pnpm instance of
// Tamagui (a different peer set). Form's provider reads the theme, which only
// works when everything shares the instance the test's `TamaguiProvider` uses.
const tamaguiCore = dirname(
  createRequire(import.meta.url).resolve("@tamagui/core/package.json")
);
const tamaguiWeb = dirname(
  createRequire(`${tamaguiCore}/package.json`).resolve(
    "@tamagui/web/package.json"
  )
);

export default defineConfig(() => ({
  resolve: {
    tsconfigPaths: true,
    alias: [
      ...reactNativeWebAliases,
      { find: /^@tamagui\/core$/, replacement: tamaguiCore },
      { find: /^@tamagui\/web$/, replacement: tamaguiWeb }
    ]
  },
  root: import.meta.dirname,
  cacheDir: "../../node_modules/.vite/components/form",
  plugins: [componentDistJsx()],
  // tsconfig uses `jsx: preserve`; tests need the JSX transformed.
  oxc: { jsx: { runtime: "automatic" as const } },
  test: {
    name: "form",
    watch: false,
    globals: true,
    environment: "node",
    include: [
      "src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}",
      "test/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}",
      "tests/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"
    ],
    reporters: ["default"],
    coverage: {
      reportsDirectory: "../../coverage/components/form",
      provider: "v8" as const
    }
  }
}));

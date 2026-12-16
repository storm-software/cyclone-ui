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

// Regenerates assets/showcase/components-dark.webp (the README component showcase).
// Usage: node tools/showcase/generate.mjs <storybook-static-dir>
// Build Storybook first, e.g. `pnpm build-storybook` (writes dist/apps/storybook).
// Set CHROMIUM_PATH if Playwright's bundled browser isn't installed. Needs ImageMagick.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve(import.meta.dirname, "../..");
const sb = path.resolve(process.argv[2] ?? path.join(root, "dist/apps/storybook"));
const shots = path.join(root, "tmp/showcase");
const out = path.join(root, "assets/showcase/components-dark.webp");
fs.mkdirSync(shots, { recursive: true });

// Every story referenced by showcase.html.
const html = fs.readFileSync(path.join(import.meta.dirname, "showcase.html"), "utf8");
const ids = [...new Set([...html.matchAll(/tmp\/showcase\/([\w-]+)\.png/g)].map(m => m[1]))];

const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf", ".wasm": "application/wasm" };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--allow-file-access-from-files"] });

const ctx = await browser.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 2, colorScheme: "dark" });

// Serve the static build from localhost (a secure context) without starting a server.
await ctx.route("http://localhost:9/**", route => {
  const file = path.join(sb, decodeURIComponent(new URL(route.request().url()).pathname));

  return fs.existsSync(file) && fs.statSync(file).isFile()
    ? route.fulfill({ path: file, contentType: types[path.extname(file)] ?? "application/octet-stream" })
    : route.fulfill({ status: 404 });
});

for (const id of ids) {
  const page = await ctx.newPage();
  await page.goto(`http://localhost:9/iframe.html?id=${id}&viewMode=story&globals=mode:dark`);
  await page.waitForSelector("#storybook-root > *", { timeout: 20000 });
  await page.addStyleTag({ content: "html,body{background:transparent!important}" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2500); // chart intro animations
  const file = path.join(shots, `${id}.png`);
  await page.screenshot({ path: file, omitBackground: true, fullPage: true });
  execFileSync("magick", [file, "-trim", "+repage", file]);
  await page.close();

  // eslint-disable-next-line no-console
  console.log("captured", id);
}

const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
await page.goto(`file://${path.join(import.meta.dirname, "showcase.html")}`);
await page.waitForTimeout(1500);
const png = path.join(root, "assets/showcase/showcase.png");
await page.screenshot({ path: png });
await browser.close();
execFileSync("magick", [png, "-quality", "88", out]);

// eslint-disable-next-line no-console
console.log("wrote", path.relative(root, out));

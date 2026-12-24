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

// Regenerates assets/guidelines/*.webp, the images in the docs/guidelines pages.
// The examples are the stories in apps/storybook/src/GuidelineImages.stories.tsx.
// Usage: node tools/guidelines/generate.mjs [storybook-url]
// Start Storybook first. The default URL is http://localhost:6006.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const storybookUrl = process.argv[2] ?? "http://localhost:6006";
const outputPath = path.join(import.meta.dirname, "../../assets/guidelines");

const response = await fetch(new URL("index.json", storybookUrl));
if (!response.ok) {
  throw new Error(`Storybook returned ${response.status} for index.json.`);
}

const { entries } = await response.json();
const stories = Object.values(entries).filter(
  entry => entry.type === "story" && entry.title === "Docs/GuidelineImages"
);
if (stories.length === 0) {
  throw new Error(`No guideline image stories found at ${storybookUrl}.`);
}

await mkdir(outputPath, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined
});
try {
  const context = await browser.newContext({
    viewport: { width: 960, height: 800 },
    deviceScaleFactor: 2,
    colorScheme: "dark",
    reducedMotion: "reduce"
  });

  const page = await context.newPage();
  // A cold Storybook dev server bundles its dependencies on the first page.
  page.setDefaultTimeout(90_000);

  for (const { id } of stories) {
    await page.goto(
      new URL(
        `iframe.html?id=${id}&viewMode=story&globals=mode:dark`,
        storybookUrl
      ).href
    );
    const frame = page.locator("[data-guideline-image]");
    await frame.waitFor();
    await page.evaluate(() => document.fonts.ready);
    // Let entrance transitions finish.
    await page.waitForTimeout(1000);
    const png = await frame.screenshot();

    // Chromium encodes the WebP, so no image tool is needed.
    const webp = await page.evaluate(
      async source => {
        const image = new Image();
        image.src = source;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext("2d").drawImage(image, 0, 0);

        return canvas.toDataURL("image/webp", 0.9).split(",")[1];
      },
      `data:image/png;base64,${png.toString("base64")}`
    );

    const file = `${id.split("--")[1]}.webp`;
    await writeFile(path.join(outputPath, file), webp, "base64");
    console.log(`assets/guidelines/${file}`);
  }
} finally {
  await browser.close();
}

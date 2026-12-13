/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/cyclone-ui.

    10| Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/cyclone-ui
 Documentation:            https://docs.stormsoftware.com/projects/cyclone-ui
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

import { expect, it } from "vitest";
import { getPackageCommand } from "./PackageCommandCodeBlock";

it("maps ni-style commands for each package manager", () => {
  expect(getPackageCommand("npm", "ni", ["vite"])).toBe("npm i vite");
  expect(getPackageCommand("pnpm", "ni", ["vite"])).toBe("pnpm add vite");
  expect(getPackageCommand("bun", "ni", ["vite", "-D"])).toBe(
    "bun add vite -d"
  );
  expect(getPackageCommand("deno", "ni", ["vite"])).toBe("deno add vite");
  expect(getPackageCommand("deno", "ni", ["vite", "-D"])).toBe(
    "deno add vite -D"
  );
  expect(getPackageCommand("deno", "ni", ["-P"])).toBe("deno install --prod");
  expect(getPackageCommand("deno", "ni", ["eslint", "-g"])).toBe(
    "deno install -g eslint"
  );
  expect(getPackageCommand("deno", "nci", [])).toBe("deno ci");
  expect(getPackageCommand("deno", "nr", ["dev", "--port=3000"])).toBe(
    "deno task dev --port=3000"
  );
  expect(getPackageCommand("deno", "nlx", ["vitest"])).toBe(
    "deno run npm:vitest"
  );
  expect(getPackageCommand("deno", "nup", [])).toBe("deno update");
  expect(getPackageCommand("deno", "nup", ["-i", "chalk"])).toBe(
    "deno outdated -i --update chalk"
  );
  expect(getPackageCommand("deno", "nun", ["webpack"])).toBe(
    "deno remove webpack"
  );
  expect(getPackageCommand("deno", "nun", ["-g", "silent"])).toBe(
    "deno uninstall -g silent"
  );
  expect(getPackageCommand("deno", "nd", [])).toBeUndefined();

  expect(getPackageCommand("vlt", "ni", ["vite"])).toBe("vlt install vite");
  expect(getPackageCommand("vlt", "ni", ["vite", "-D"])).toBe(
    "vlt install vite -D"
  );
  expect(getPackageCommand("vlt", "ni", ["-P"])).toBeUndefined();
  expect(getPackageCommand("vlt", "ni", ["eslint", "-g"])).toBe(
    "vlt install -g eslint"
  );
  expect(getPackageCommand("vlt", "nci", [])).toBe(
    "vlt install --frozen-lockfile"
  );
  expect(getPackageCommand("vlt", "nr", ["dev", "--port=3000"])).toBe(
    "vlt run dev --port=3000"
  );
  expect(getPackageCommand("vlt", "nlx", ["vitest"])).toBe("vlx vitest");
  expect(getPackageCommand("vlt", "nlx", ["--local", "vitest"])).toBe(
    "vlt exec vitest"
  );
  expect(getPackageCommand("vlt", "nup", ["-i"])).toBeUndefined();
  expect(getPackageCommand("vlt", "nun", ["webpack"])).toBe(
    "vlt uninstall webpack"
  );
  expect(getPackageCommand("vlt", "nun", ["-g", "eslint"])).toBe(
    "vlt uninstall -g eslint"
  );
  expect(getPackageCommand("vlt", "nd", [])).toBeUndefined();
  expect(getPackageCommand("npm", "nup", ["-i"])).toBeUndefined();
  expect(getPackageCommand("pnpm", "nd", [])).toBe("pnpm dedupe");
});

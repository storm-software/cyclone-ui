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

import { describe, expect, it } from "vitest";
import type { FileManagerObject } from "./types";
import {
  getFileManagerFileType,
  getFileManagerName,
  getFolderNameError,
  getFolderPath,
  getUploadPercent,
  mergeListingPage,
  toFolderPrefix
} from "./utils";

const file = (key: string): FileManagerObject => ({
  key,
  size: 1,
  uploaded: "2026-11-30T12:00:00.000Z"
});

describe("toFolderPrefix", () => {
  it("ends folders in a slash, without a leading one", () => {
    expect(toFolderPrefix()).toBe("");
    expect(toFolderPrefix("/")).toBe("");
    expect(toFolderPrefix("images")).toBe("images/");
    expect(toFolderPrefix("/images/2026")).toBe("images/2026/");
    expect(toFolderPrefix("images/2026/")).toBe("images/2026/");
  });
});

describe("getFileManagerName", () => {
  it("takes the last part of a key or folder", () => {
    expect(getFileManagerName("images/hero.png")).toBe("hero.png");
    expect(getFileManagerName("images/2026/")).toBe("2026");
    expect(getFileManagerName("README")).toBe("README");
  });
});

describe("getFolderPath", () => {
  it("lists the folders down to the prefix", () => {
    expect(getFolderPath("")).toEqual([]);
    expect(getFolderPath("images/2026/")).toEqual(["images/", "images/2026/"]);
  });
});

describe("getFileManagerFileType", () => {
  it("shows the extension in capitals", () => {
    expect(getFileManagerFileType("a/photo.JPG")).toBe("JPG");
    expect(getFileManagerFileType("backup.tar.gz")).toBe("GZ");
  });

  it("falls back to File without an extension", () => {
    expect(getFileManagerFileType("Dockerfile")).toBe("File");
    expect(getFileManagerFileType("config/.env")).toBe("File");
    expect(getFileManagerFileType("draft.")).toBe("File");
  });
});

describe("getUploadPercent", () => {
  it("rounds down, and holds at 99 until the upload finishes", () => {
    expect(getUploadPercent(0, 2048)).toBe(0);
    expect(getUploadPercent(1023, 2048)).toBe(49);
    expect(getUploadPercent(2048, 2048)).toBe(99);
  });

  it("stays in range for odd reports and empty files", () => {
    expect(getUploadPercent(4096, 2048)).toBe(99);
    expect(getUploadPercent(-1, 2048)).toBe(0);
    expect(getUploadPercent(0, 0)).toBe(0);
  });
});

describe("mergeListingPage", () => {
  it("drops the folder's own marker and sorts subfolders by name", () => {
    const listing = mergeListingPage("docs/", {
      objects: [file("docs/"), file("docs/b.pdf"), file("docs/a.pdf")],
      delimitedPrefixes: ["docs/v10/", "docs/v2/", "docs/Archive/"],
      truncated: false
    });

    expect(listing.files.map(item => item.key)).toEqual([
      "docs/b.pdf",
      "docs/a.pdf"
    ]);
    expect(listing.folders).toEqual(["docs/Archive/", "docs/v2/", "docs/v10/"]);
    expect(listing.cursor).toBeUndefined();
  });

  it("appends later pages and keeps the cursor while truncated", () => {
    const first = mergeListingPage("", {
      objects: [file("a.txt")],
      delimitedPrefixes: ["logs/"],
      truncated: true,
      cursor: "page-2"
    });
    expect(first.cursor).toBe("page-2");

    const second = mergeListingPage(
      "",
      {
        objects: [file("b.txt")],
        delimitedPrefixes: ["logs/", "media/"],
        truncated: false
      },
      first
    );
    expect(second.files.map(item => item.key)).toEqual(["a.txt", "b.txt"]);
    expect(second.folders).toEqual(["logs/", "media/"]);
    expect(second.cursor).toBeUndefined();
  });

  it("stops at a truncated page without a cursor", () => {
    expect(
      mergeListingPage("", {
        objects: [],
        delimitedPrefixes: [],
        truncated: true
      }).cursor
    ).toBeUndefined();
  });
});

describe("getFolderNameError", () => {
  it("accepts a plain name, and leaves an empty one to required", () => {
    expect(getFolderNameError("Invoices")).toBeUndefined();
    expect(getFolderNameError("  ")).toBeUndefined();
  });

  it("rejects slashes and dot names", () => {
    expect(getFolderNameError("a/b")).toMatch(/slash/);
    expect(getFolderNameError("..")).toMatch(/other than/);
  });

  it("rejects a name in use, matching case as keys do", () => {
    expect(getFolderNameError("photos", ["media/photos/"])).toMatch(
      /already a folder/
    );
    expect(getFolderNameError("Photos", ["media/photos/"])).toBeUndefined();
  });
});

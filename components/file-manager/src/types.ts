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
 * An object (file) in the bucket, as an R2 bucket's `list()` returns it: an
 * `R2Object`, or the JSON a Worker sends of one.
 */
export interface FileManagerObject {
  /** The object's whole key, such as `images/2026/hero.png`. */
  key: string;
  /** In bytes. */
  size: number;
  /** When it was uploaded: a `Date`, or an ISO date string from JSON. */
  uploaded: Date | string;
  /**
   * Its HTTP metadata. The content type picks the preview; without it, the
   * file name's extension does. R2 only lists it when asked with
   * `include: ["httpMetadata"]`.
   */
  httpMetadata?: { contentType?: string };
}

/** What the file manager asks `list()` for. */
export interface FileManagerListOptions {
  /** The folder to list, such as `images/2026/`, or `""` for the root. */
  prefix: string;
  /** Always `/`, so the subfolders come back as `delimitedPrefixes`. */
  delimiter: "/";
  /** Continues a listing that came back `truncated`. */
  cursor?: string;
}

/**
 * One page of a folder's listing, as an R2 bucket's `list()` returns it
 * (`R2Objects`, or the JSON a Worker sends of it).
 */
export interface FileManagerListResult {
  /** The files directly in the folder. */
  objects: FileManagerObject[];
  /** The subfolders, each ending in `/`, such as `images/2026/`. */
  delimitedPrefixes: string[];
  /** Whether more follow, which another `list()` with `cursor` returns. */
  truncated: boolean;
  cursor?: string;
}

/** What the file manager passes to `put` with a file to upload. */
export interface FileManagerPutOptions {
  /**
   * Call with the bytes sent so far to show the upload's percentage. `fetch`
   * can't report an upload's progress, but `XMLHttpRequest` can, from
   * `upload.onprogress`. Without calls, the upload shows a spinner.
   */
  onProgress?: (loaded: number) => void;
}

/**
 * How the file manager reads and changes the bucket. `list`, `put` and
 * `delete` take and return what an R2 bucket binding's methods do, so a
 * Worker can forward each call to the binding (`env.BUCKET`). In a browser,
 * implement them with calls to that Worker.
 */
export interface FileManagerBucket {
  /** Lists a folder's files and subfolders, a page at a time. */
  list: (options: FileManagerListOptions) => Promise<FileManagerListResult>;
  /**
   * Uploads a file to `key`, replacing any object there. New folders are
   * empty objects whose key ends in `/`. Without it, nothing can be uploaded
   * and no folder created.
   */
  put?: (
    key: string,
    value: Blob,
    options?: FileManagerPutOptions
  ) => Promise<unknown>;
  /**
   * Deletes objects by key (R2 takes up to 1,000 at a time). Without it,
   * files can't be deleted.
   */
  delete?: (keys: string[]) => Promise<unknown>;
  /**
   * The URL a file downloads and previews from, such as a Worker route that
   * streams it or a presigned URL. Without it, files can't be opened.
   */
  url?: (key: string) => string;
}

/** How much of the bucket's storage is used, for the sidebar's meter. */
export interface FileManagerStorage {
  /** In bytes. */
  used: number;
  /** The limit, in bytes, such as a plan's quota. */
  total: number;
}

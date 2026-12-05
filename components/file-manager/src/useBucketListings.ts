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

"use client";

import { useCallback, useRef, useState } from "react";
import type { FileManagerBucket } from "./types";
import type { FileManagerListing } from "./utils";
import { mergeListingPage } from "./utils";

/** A folder's listing and how its loading is going. */
export interface FileManagerFolderState {
  /** What has loaded; `undefined` until the first page arrives. */
  listing?: FileManagerListing;
  /** The first page is loading, or the folder is reloading. */
  loading: boolean;
  /** The next page is loading. */
  loadingMore: boolean;
  /** Why the last load failed. */
  error?: string;
}

const IDLE: FileManagerFolderState = { loading: false, loadingMore: false };

export const getFileManagerErrorMessage = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "Something went wrong. Try again.";

/**
 * Loads and caches folder listings from a bucket, by prefix. The tree and the
 * open folder share them, so each folder loads once until it's refreshed.
 *
 * @remarks
 * The cache belongs to the bucket it was filled from: to show another
 * bucket, remount the file manager (give it a new `key`).
 */
export const useBucketListings = (bucket: FileManagerBucket) => {
  const [folders, setFolders] = useState<
    Record<string, FileManagerFolderState>
  >({});
  // The folders already asked for, so `ensure` loads each one once.
  const requestedRef = useRef(new Set<string>());
  // Bumped by each fresh load of a folder, so the answer to an older load (or
  // to a "load more" from before it) is dropped instead of mixed in.
  const generationsRef = useRef(new Map<string, number>());

  const load = useCallback(
    async (prefix: string, cursor?: string) => {
      const fresh = cursor === undefined;
      const generation =
        (generationsRef.current.get(prefix) ?? 0) + (fresh ? 1 : 0);
      generationsRef.current.set(prefix, generation);
      requestedRef.current.add(prefix);

      const patch = (
        update: (state: FileManagerFolderState) => FileManagerFolderState
      ) => {
        if (generationsRef.current.get(prefix) === generation) {
          setFolders(current => ({
            ...current,
            [prefix]: update(current[prefix] ?? IDLE)
          }));
        }
      };

      patch(state => ({
        ...state,
        ...(fresh ? { loading: true } : { loadingMore: true }),
        error: undefined
      }));
      try {
        const page = await bucket.list({
          prefix,
          delimiter: "/",
          ...(cursor ? { cursor } : {})
        });
        patch(state => ({
          listing: mergeListingPage(
            prefix,
            page,
            fresh ? undefined : state.listing
          ),
          loading: false,
          loadingMore: false
        }));
      } catch (error) {
        patch(state => ({
          ...state,
          loading: false,
          loadingMore: false,
          error: getFileManagerErrorMessage(error)
        }));
      }
    },
    [bucket]
  );

  /** Loads a folder's first page, unless it has been asked for already. */
  const ensure = useCallback(
    (prefix: string) => {
      if (!requestedRef.current.has(prefix)) {
        void load(prefix);
      }
    },
    [load]
  );

  /** Reloads a folder from its first page. */
  const refresh = useCallback(async (prefix: string) => load(prefix), [load]);

  /** Loads the folder's next page, after `cursor`. */
  const loadMore = useCallback(
    async (prefix: string, cursor: string) => load(prefix, cursor),
    [load]
  );

  return { folders, ensure, refresh, loadMore };
};

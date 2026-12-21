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

import type { ReactNode } from "react";
import { createContext, use } from "react";

const NonceContext = createContext<string | undefined>(undefined);

/**
 * Supplies a Content Security Policy nonce to Cyclone UI components below it.
 *
 * @remarks
 * Components that render `<style>` elements pass this nonce to them, so a
 * policy without `'unsafe-inline'` (`style-src 'self' 'nonce-…'`) still
 * applies their styles. `ThemeProvider` from `@cyclone-ui/state/theme` renders
 * this provider for its `nonce` prop. Use a fresh value per response.
 */
export function NonceProvider({
  nonce,
  children
}: {
  nonce?: string;
  children?: ReactNode;
}) {
  return <NonceContext value={nonce}>{children}</NonceContext>;
}

/**
 * The Content Security Policy nonce for `<style>` elements, or `undefined`
 * when no `NonceProvider` sets one.
 */
export function useNonce(): string | undefined {
  return use(NonceContext);
}

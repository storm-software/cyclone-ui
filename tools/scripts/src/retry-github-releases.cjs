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

// Preloaded into `storm-git release` (see release.mjs). Creating the GitHub
// releases comes before publishing, so one failed request leaves every package
// tagged but unpublished.

const { realpathSync } = require("node:fs");
const https = require("node:https");
const { createRequire } = require("node:module");

// A kept-alive socket GitHub has just closed fails the request (ECONNRESET).
https.globalAgent.keepAlive = false;

const DELAYS = [2_000, 10_000, 30_000, 60_000];

// NODE_OPTIONS reaches child processes too: only patch storm-git itself.
if (/git-tools[\\/]bin[\\/]git\.cjs$/.test(process.argv[1] ?? "")) {
  // Resolve from storm-git, the workspace has more than one copy of nx.
  const { GithubRemoteReleaseClient } = createRequire(
    realpathSync(process.argv[1])
  )("nx/src/command-line/release/utils/remote-release-clients/github");
  patch(GithubRemoteReleaseClient);
}

function isTransient(error) {
  return (
    Boolean(error?.isAxiosError) &&
    (!error.response || error.response.status >= 500)
  );
}

function patch(Client, delays = DELAYS) {
  const { syncRelease } = Client.prototype;
  const { createOrUpdateRelease } = Object.getPrototypeOf(Client.prototype);

  // Nx turns a failed request into a prompt: throw it so it can be retried.
  Client.prototype.syncRelease = async function syncWithThrow(...args) {
    const result = await syncRelease.apply(this, args);
    if (result.status === "manual" && isTransient(result.error)) {
      throw result.error;
    }

    return result;
  };

  // Retry the whole step: it looks the release up again first, so a release
  // that GitHub created despite the error is updated instead of duplicated.
  Client.prototype.createOrUpdateRelease = async function createWithRetry(
    ...args
  ) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await createOrUpdateRelease.apply(this, args);
      } catch (error) {
        if (!isTransient(error) || attempt >= delays.length) {
          throw error;
        }

        console.warn(
          `GitHub release request failed (${error.message}), retrying in ${delays[attempt] / 1000}s`
        );
        await new Promise(resolve => {
          setTimeout(resolve, delays[attempt]);
        });
      }
    }
  };
}

module.exports = { patch };

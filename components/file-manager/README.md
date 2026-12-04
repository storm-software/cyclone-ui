<!-- START header -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->


<div align="center"><img src="https://pub-761b436209f44a4d886487c917806c08.r2.dev/storm-banner.gif" width="100%" alt="Storm Software" /></div>
<br />

<div align="center">
<b>
<a href="https://stormsoftware.com" target="_blank">Website</a>  •
<a href="https://github.com/storm-software/cyclone-ui" target="_blank">GitHub</a>  •
<a href="https://discord.gg/MQ6YVzakM5">Discord</a>  •   <a href="https://docs.stormsoftware.com/cyclone-ui" target="_blank">Docs</a>  •   <a href="https://stormsoftware.com/contact" target="_blank">Contact</a>  •
<a href="https://github.com/storm-software/cyclone-ui/issues/new?assignees=&labels=bug&template=bug-report.yml&title=Bug Report%3A+">Report a Bug</a>
</b>
</div>

<br />
This package is part of the <b>🌀 Cyclone UI</b> monorepo. The repository contains <a href="https://tamagui.dev" target="_blank">Tamagui</a> based design components used by Storm Software. Like <a href="https://ui.shadcn.com" target="_blank">Shadcn UI</a>, the components are copied into other repositories via the Cyclone CLI.
<br />

### 💻 Visit [stormsoftware.com](https://stormsoftware.com) to stay up to date with this developer<br />

[![Version](https://img.shields.io/badge/version-0.5.0-1fb2a6.svg?style=for-the-badge&color=1fb2a6)](https://prettier.io/)&nbsp;[![Nx](https://img.shields.io/badge/Nx-17.0.2-lightgrey?style=for-the-badge&logo=nx&logoWidth=20&&color=1fb2a6)](http://nx.dev/)&nbsp;[![NextJs](https://img.shields.io/badge/Next.js-14.0.2-lightgrey?style=for-the-badge&logo=nextdotjs&logoWidth=20&color=1fb2a6)](https://nextjs.org/)&nbsp;[![Commitizen friendly](https://img.shields.io/badge/commitizen-friendly-brightgreen.svg?style=for-the-badge&logo=commitlint&color=1fb2a6)](http://commitizen.github.io/cz-cli/)&nbsp;![Semantic-Release](https://img.shields.io/badge/%20%20%F0%9F%93%A6%F0%9F%9A%80-semantic--release-e10079.svg?style=for-the-badge&color=1fb2a6)&nbsp;[![documented with docusaurus](https://img.shields.io/badge/documented_with-docusaurus-success.svg?style=for-the-badge&logo=readthedocs&color=1fb2a6)](https://docusaurus.io/)&nbsp;![GitHub Workflow Status (with event)](https://img.shields.io/github/actions/workflow/status/storm-software/cyclone-ui/cr.yml?style=for-the-badge&logo=github-actions&color=1fb2a6)

<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->

> [!IMPORTANT] 
> This repository, and the apps, libraries, and tools contained within, is still in it's initial development phase. As a result, bugs and issues are expected with it's usage. When the main development phase completes, a proper release will be performed, the packages will be available through NPM (and other distributions), and this message will be removed. However, in the meantime, please feel free to report any issues you may come across.

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<br />

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- END header -->

# File Manager

A `FileManager` drive explorer for a remote [Cloudflare R2](https://developers.cloudflare.com/r2/) bucket. A sidebar holds the bucket's folder tree and a storage meter. Beside it, the open folder shows its path, its subfolders as cards and its files in a sortable table. Files upload from a button or by dropping them on the page, preview when pressed, and download or delete from each file's menu.

<!-- START doctoc -->
<!-- DON'T EDIT THIS SECTION, INSTEAD RE-RUN doctoc TO UPDATE -->
## Table of Contents

- [Quick Features](#quick-features)
- [Installation](#installation)
- [Usage](#usage)
  - [Connecting an R2 bucket](#connecting-an-r2-bucket)
- [Reduced Package Size](#reduced-package-size)
- [Development](#development)
  - [Building](#building)
  - [Running unit tests](#running-unit-tests)
  - [Linting](#linting)
- [Storm Workspaces](#storm-workspaces)
- [Roadmap](#roadmap)
- [Support](#support)
- [License](#license)
  - [Documentation](#documentation)
- [Changelog](#changelog)
- [Contributing](#contributing)
- [Contributors](#contributors)
  - [💻 Visit stormsoftware.com to stay up to date with this developer](#-visit-stormsoftwarecom-to-stay-up-to-date-with-this-developer)

<!-- END doctoc -->

## Quick Features

- A sidebar with the bucket's name, a folder tree that loads each folder's subfolders as it opens (and opens the branch down to the current folder), and an optional storage meter that turns amber at 90% and red when full
- A toolbar with a search box that narrows the open folder by name, and New folder and Upload buttons
- The open folder's path as a breadcrumb, its subfolders as cards, and its files in a Cyclone UI Data Table: type icons, sortable Name, Type, Size and Modified columns, and a menu to download or delete each file
- Checkboxes to select files and delete them together. Every delete asks first
- Uploads from the Upload button, or by dropping files (or folders, which keep their paths) on the page. It asks before replacing a file of the same name, and a tray shows each upload's percentage and status
- Pressing a file previews it in the File Viewer Dialog (images, PDFs, Office files, text, video and audio)
- Long folders load a page at a time (R2 lists up to 1,000 files at once), with a Load more button
- Read-only when the bucket has no `put` or `delete`
- A controlled or uncontrolled open folder (`prefix`, `defaultPrefix`, `onPrefixChange`), so it can follow the URL
- On small screens the sidebar hides and the toolbar buttons show only their icons

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../docs/packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add file-manager
pnpm install
```

The [component reference](../../docs/design-system/components/file-manager.md) lists the files that the CLI copies and the components it copies with them.

The `@cyclone-ui/file-manager` package is not published to npm yet. After it is published, you can also install it with a package manager:

```bash
pnpm add @cyclone-ui/file-manager
```

## Usage

The file manager reads and changes the bucket through a `bucket` object. Its `list`, `put` and `delete` methods take and return what an R2 bucket binding's do, and `url` gives the address a file downloads and previews from. `put` also gets an `onProgress` callback, which shows the upload's percentage. In the browser, implement them with calls to a Worker:

```tsx
import type { FileManagerBucket } from "@cyclone-ui/file-manager";
import { FileManager } from "@cyclone-ui/file-manager";

const API = "/api/bucket";

// Keeps the slashes of a key, so it reads as a path.
const toPath = (key: string) =>
  key.split("/").map(encodeURIComponent).join("/");

const check = async (response: Response) => {
  if (!response.ok) {
    throw new Error((await response.text()) || response.statusText);
  }

  return response;
};

const bucket: FileManagerBucket = {
  list: async ({ prefix, cursor }) => {
    const query = new URLSearchParams({ prefix, ...(cursor && { cursor }) });

    return (await check(await fetch(`${API}?${query}`))).json();
  },
  // `fetch` can't report an upload's progress, so `put` uses XMLHttpRequest
  // and passes the bytes sent to `onProgress` for the upload's percentage.
  put: async (key, value, { onProgress } = {}) =>
    new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("PUT", `${API}/${toPath(key)}`);
      request.setRequestHeader(
        "Content-Type",
        value.type || "application/octet-stream"
      );
      request.upload.onprogress = event => onProgress?.(event.loaded);
      request.onload = () =>
        request.status < 300
          ? resolve(undefined)
          : reject(new Error(request.responseText || request.statusText));
      request.onerror = () =>
        reject(new Error("The upload failed. Check your connection."));
      request.send(value);
    }),
  delete: async keys => {
    await check(
      await fetch(API, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys })
      })
    );
  },
  url: key => `${API}/${toPath(key)}`
};

export const Assets = () => (
  <FileManager
    bucket={bucket}
    name="acme-assets"
    storage={{ used: 6.4e9, total: 10e9 }}
    height="100vh"
  />
);
```

Leave out `put` or `delete` to hide uploads and new folders, or deletes, and leave out `url` to turn off previews and downloads. A `put` that never calls `onProgress` still works; its uploads show a spinner instead of a percentage. Errors that the methods throw show as messages in the file manager, so throw an `Error` whose message a person can act on. The file manager keeps the listings it loads, so create the `bucket` once, outside the component. To show a different bucket, give the `FileManager` a new `key`.

### Connecting an R2 bucket

The browser can't reach a bucket binding, so a Worker forwards each call to it. This one serves the routes the `bucket` above calls:

```ts
interface Env {
  BUCKET: R2Bucket;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // These routes can read and delete the whole bucket: check who's asking
    // (with Cloudflare Access, a session or an API token) before anything else.
    if (!(await isAllowed(request, env))) {
      return new Response("Forbidden", { status: 403 });
    }

    const url = new URL(request.url);
    const key = decodeURIComponent(
      url.pathname.replace(/^\/api\/bucket\/?/, "")
    );

    if (request.method === "GET" && !key) {
      return Response.json(
        await env.BUCKET.list({
          prefix: url.searchParams.get("prefix") ?? "",
          cursor: url.searchParams.get("cursor") ?? undefined,
          delimiter: "/",
          // Content types pick each file's preview.
          include: ["httpMetadata"]
        })
      );
    }
    if (request.method === "GET") {
      const object = await env.BUCKET.get(key);
      if (!object) {
        return new Response("Not found", { status: 404 });
      }

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("etag", object.httpEtag);

      return new Response(object.body, { headers });
    }
    if (request.method === "PUT" && key) {
      await env.BUCKET.put(key, request.body, {
        httpMetadata: {
          contentType: request.headers.get("content-type") ?? undefined
        }
      });

      return new Response(null, { status: 204 });
    }
    if (request.method === "DELETE") {
      const { keys } = await request.json<{ keys: string[] }>();
      await env.BUCKET.delete(keys);

      return new Response(null, { status: 204 });
    }

    return new Response("Method not allowed", { status: 405 });
  }
};
```

Some things to know about R2:

- R2 has no folders: a folder is the part of a key up to a `/`. New folder uploads an empty object whose key ends in `/`, so the folder shows up before it holds anything.
- An upload replaces any object with the same key. The file manager asks first, but it can only check the files it has loaded. To refuse replacements in the Worker, check for the key with `env.BUCKET.head(key)` before `put`.
- A Worker's request body is limited by your plan (100 MB on Free and Pro). For bigger files, have `put` upload to a [presigned URL](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) or with a [multipart upload](https://developers.cloudflare.com/r2/objects/multipart-objects/).
- A folder with files in it can't be deleted from the file manager: delete its files first. An empty folder has a Delete folder button, which deletes its marker object.

See the [File Manager documentation](../../docs/design-system/components/file-manager.md) for all props.

## Reduced Package Size

This project uses [tsup](https://tsup.egoist.dev/) to package the source code due to its ability to remove unused code and ship smaller javascript files thanks to code splitting. This helps to greatly reduce the size of the package and to make it easier to use in other projects.

## Development

This project is built using [Nx](https://nx.dev). As a result, many of the usual commands are available to assist in development.

To work on the package from a checkout of the monorepo, run `pnpm install` at the repository root first. Run `pnpm build-storybook` at the root to check the stories for errors.

### Building

Run `nx build file-manager` to build the library.

### Running unit tests

Run `nx test file-manager` to execute the unit tests via [Vitest](https://vitest.dev).

### Linting

Run `nx lint file-manager` to run [ESLint](https://eslint.org/) on the package.

<!-- START footer -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->


## Storm Workspaces

Storm workspaces are built using
<a href="https://nx.dev/" target="_blank">Nx</a>, a set of extensible dev tools
for monorepos, which helps you develop like Google, Facebook, and Microsoft.
Building on top of Nx, the Open System provides a set of tools and patterns that
help you scale your monorepo to many teams while keeping the codebase
maintainable.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Roadmap

See the [open issues](https://github.com/storm-software/cyclone-ui/issues) for a
list of proposed features (and known issues).

- [Top Feature Requests](https://github.com/storm-software/cyclone-ui/issues?q=label%3Aenhancement+is%3Aopen+sort%3Areactions-%2B1-desc)
  (Add your votes using the 👍 reaction)
- [Top Bugs](https://github.com/storm-software/cyclone-ui/issues?q=is%3Aissue+is%3Aopen+label%3Abug+sort%3Areactions-%2B1-desc)
  (Add your votes using the 👍 reaction)
- [Newest Bugs](https://github.com/storm-software/cyclone-ui/issues?q=is%3Aopen+is%3Aissue+label%3Abug)

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Support

Reach out to the maintainer at one of the following places:

- [Contact](https://stormsoftware.com/contact)
- [GitHub discussions](https://github.com/storm-software/cyclone-ui/discussions)
- <support@stormsoftware.com>

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## License

This project is licensed under the **Apache License, Version 2.0**. Feel free to
edit and distribute this template as you like.

```
  Copyright (C) 2023 - 2024 Storm Software

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.
```

See [LICENSE](LICENSE) for more information.

### Documentation

All documentation is licensed under the
[Creative Commons](http://creativecommons.org/licenses/by/4.0/) (attribute)
license.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Changelog

This project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). Every release, along
with the migration instructions, is documented in the [CHANGELOG](CHANGELOG.md)
file

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Contributing

First off, thanks for taking the time to contribute! Contributions are what
makes the open-source community such an amazing place to learn, inspire, and
create. Any contributions you make will benefit everybody else and are **greatly
appreciated**.

Please try to create bug reports that are:

- _Reproducible._ Include steps to reproduce the problem.
- _Specific._ Include as much detail as possible: which version, what
  environment, etc.
- _Unique._ Do not duplicate existing opened issues.
- _Scoped to a Single Bug._ One bug per report.

Please adhere to this project's [code of conduct](.github/CODE_OF_CONDUCT.md).

You can use
[markdownlint-cli](https://github.com/storm-software/cyclone-ui/markdownlint-cli)
to check for common markdown style inconsistency.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Contributors

Thanks goes to these wonderful people
([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->

<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://patsullivan.org"><img src="https://avatars.githubusercontent.com/u/99053093?v=4?s=100" width="100px;" alt="Patrick Sullivan"/><br /><sub><b>Patrick Sullivan</b></sub></a><br /><a href="#design-sullivanpj" title="Design">🎨</a> <a href="https://github.com/storm-software/cyclone-ui/commits?author=sullivanpj" title="Code">💻</a> <a href="#tool-sullivanpj" title="Tools">🔧</a> <a href="https://github.com/storm-software/cyclone-ui/commits?author=sullivanpj" title="Documentation">📖</a> <a href="https://github.com/storm-software/cyclone-ui/commits?author=sullivanpj" title="Tests">⚠️</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://tylerbenning.com/"><img src="https://avatars.githubusercontent.com/u/7265547?v=4?s=100" width="100px;" alt="Tyler Benning"/><br /><sub><b>Tyler Benning</b></sub></a><br /><a href="#design-tbenning" title="Design">🎨</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://stormsoftware.com"><img src="https://avatars.githubusercontent.com/u/149802440?v=4?s=100" width="100px;" alt="Stormie"/><br /><sub><b>Stormie</b></sub></a><br /><a href="#maintenance-stormie-bot" title="Maintenance">🚧</a></td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <td align="center" size="13px" colspan="7">
        <img src="https://raw.githubusercontent.com/all-contributors/all-contributors-cli/1b8533af435da9854653492b1327a23a4dbd0a10/assets/logo-small.svg" alt="All Contributors">
          <a href="https://all-contributors.js.org/docs/en/bot/usage">Add your contributions</a>
        </img>
      </td>
    </tr>
  </tfoot>
</table>

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the
[all-contributors](https://github.com/all-contributors/all-contributors)
specification. Contributions of any kind welcome!

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

<hr />
<br />

<div align="center">
<img src="https://pub-761b436209f44a4d886487c917806c08.r2.dev/logo-banner.png" width="100%" alt="Storm Software" />
</div>
<br />

<div align="center">
<b>
<a href="https://stormsoftware.com" target="_blank">Website</a>   •   <a href="https://stormsoftware.com/contact" target="_blank">Contact</a>  •   <a href="https://discord.gg/MQ6YVzakM5">Discord</a>  •   <a href="https://linkedin.com/in/pat-sullivan-dev" target="_blank">LinkedIn</a>  •   <a href="https://medium.com/@pat.joseph.sullivan" target="_blank">Medium</a>  •   <a href="https://github.com/storm-software" target="_blank">GitHub</a>  •   <a href="https://keybase.io/sullivanp" target="_blank">OpenPGP Key</a>
</b>
</div>

<div align="center">
<b>Fingerprint:</b> 1BD2 7192 7770 2549 F4C9 F238 E6AD C420 DA5C 4C2D
</div>
<br />

Storm Software is an open source software development organization and creator
of Acidic, StormStack and StormCloud.

Our mission is to make software development more accessible. Our ideal future is
one where anyone can create software without years of prior development
experience serving as a barrier to entry. We hope to achieve this via LLMs,
Generative AI, and intuitive, high-level data modeling/programming languages.

If this sounds interesting, and you would like to help us in creating the next
generation of development tools, please reach out on our website!

<br />
### 💻 Visit [stormsoftware.com](https://stormsoftware.com) to stay up to date with this developer

<br />
<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />


<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- END footer -->

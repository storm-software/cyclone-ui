<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://public.storm-cdn.com/cyclone-ui/media/banner-1280x427-dark.gif">
  <source media="(prefers-color-scheme: light)" srcset="https://public.storm-cdn.com/cyclone-ui/media/banner-1280x427-light.gif">
<img src="https://public.storm-cdn.com/cyclone-ui/media/banner-1280x427-dark.gif" width="100%" alt="Cyclone UI" />
</picture>
</div>
<br />

<div align="center">
<b>
<a href="https://stormsoftware.com" target="_blank">Website</a>  •
<a href="https://github.com/storm-software/cyclone-ui" target="_blank">GitHub</a>  •
<a href="https://discord.gg/MQ6YVzakM5">Discord</a>  •  <a href="https://docs.stormsoftware.com/projects/cyclone-ui" target="_blank">Docs</a>  •  <a href="https://stormsoftware.com/contact" target="_blank">Contact</a>  •
<a href="https://github.com/storm-software/cyclone-ui/issues/new?assignees=&labels=bug&template=bug-report.yml&title=Bug Report%3A+">Report a Bug</a>
</b>
</div>
<br />

🌀 A repository containing [Tamagui](https://github.com/tamagui/tamagui) based design components used by Storm Software. Like [shadcn/ui](https://github.com/shadcn-ui/ui), the components are copied into other repositories via the Cyclone CLI.

<div align="center">
<img src="./assets/showcase/components-dark.webp" width="94%" alt="A sample of Cyclone UI components in the dark theme: system status, OAuth consent, user profile, chat, notifications, charts, schedule, email, and form fields" />
</div>

### 💻 Visit [stormsoftware.com](https://stormsoftware.com) to stay up to date with this developer

<br />

[![Commitizen friendly](https://img.shields.io/badge/commitizen-friendly-brightgreen.svg?style=for-the-badge&logo=commitlint&color=1fb2a6)](http://commitizen.github.io/cz-cli/)&nbsp;![semantic-release](https://img.shields.io/badge/%20%20%F0%9F%93%A6%F0%9F%9A%80-semantic--release-e10079.svg?style=for-the-badge&color=1fb2a6)&nbsp;![GitHub Workflow Status (with event)](https://img.shields.io/github/actions/workflow/status/storm-software/cyclone-ui/release.yml?style=for-the-badge&logo=github-actions&color=1fb2a6)

<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->

> [!IMPORTANT] 
> This repository, and the apps, libraries, and tools contained within, is still in it's initial development phase. As a result, bugs and issues are expected with it's usage. When the main development phase completes, a proper release will be performed, the packages will be available through NPM (and other distributions), and this message will be removed. However, in the meantime, please feel free to report any issues you may come across.

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<div align="center">
<a href="https://github.com/storm-software/cyclone-ui" target="_blank">
<b>Be sure to ⭐ this repository on GitHub so you can keep up to date on any daily progress!</b>
</a>
</div>

<!-- START doctoc -->
<!-- DON'T EDIT THIS SECTION, INSTEAD RE-RUN doctoc TO UPDATE -->

## Table of Contents

- [Quick Features](#quick-features)
- [Theme Style](#theme-style)
    - [Tokens](#tokens)
    - [Shiki](#shiki)
    - [Storybook](#storybook)
- [Getting Started](#getting-started)
  - [Environment Configuration Help](#environment-configuration-help)
  - [Build](#build)
  - [Development Server](#development-server)
- [Usage](#usage)
  - [Agent Skills and Plugins](#agent-skills-and-plugins)
- [Environment Configuration Help](#environment-configuration-help-1)
  - [Plug-Ins](#plug-ins)
  - [Generate an Application](#generate-an-application)
  - [Generate a Library](#generate-a-library)
  - [Code Scaffolding](#code-scaffolding)
- [Testing](#testing)
  - [Running Unit Tests](#running-unit-tests)
  - [Running End-to-End Tests](#running-end-to-end-tests)
  - [Understand your workspace](#understand-your-workspace)
- [☁ Nx Cloud](#-nx-cloud)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Support](#support)
- [License](#license)
- [Contributors ✨](#contributors-)

<!-- END doctoc -->

<br />

# Quick Features

- **195 component packages** for [Tamagui](https://tamagui.dev), for web and React Native: forms, overlays, layout, navigation, data display, charts, AI chat and agent output, text, and motion. Each has a [catalog page](./docs/design-system/components/index.md) with installation, usage, anatomy, examples, and props.
- **Copy-and-own installs.** Like shadcn/ui, the [`cyclone-ui` CLI](./docs/packages/cli.md) copies component source into your project and adds the packages it needs.
- **Design tokens and themes.** The token JSON in `packages/tokens/src/tokens` generates the Tamagui config, CSS variables, and six themes (light, dark, and their dimmed and high-contrast forms) with [Razorwind](https://github.com/storm-software/razorwind). See [Tokens](./docs/design-system/tokens/index.md).
- **Fonts, icons, and illustrations.** The [Storm Sans and Storm Serif](./docs/design-system/fonts/index.md) font families, 585 animated [icons](./docs/design-system/icons/index.md), and 34 themed [illustrations](./docs/design-system/illustrations/index.md).
- **Framework integrations** for [Next.js](./docs/packages/nextjs.md) and [Vite](./docs/packages/vite.md), with [Tailwind CSS](./docs/packages/guides/tailwind.md) interop.
- **A Storybook** with the stories of every component ([`apps/storybook`](./apps/storybook/README.md)).

# Theme Style

Razorwind saves these demo screenshots when themes are generated. They show the six Cyclone UI themes on the token cards, the Shiki code samples, and the Storybook manager.

### Tokens

<table>
  <tr>
    <td align="center"><img src="./packages/tokens/src/tailwindcss/screenshots/INSTALL-light/tokens-light/card.png" alt="Cyclone UI (Light) — Card with a heading on a theme color" /><br /><sub>Light</sub></td>
    <td align="center"><img src="./packages/tokens/src/tailwindcss/screenshots/INSTALL-light-dimmed/tokens-light-dimmed/card.png" alt="Cyclone UI (Light Dimmed) — Card with a heading on a theme color" /><br /><sub>Light Dimmed</sub></td>
    <td align="center"><img src="./packages/tokens/src/tailwindcss/screenshots/INSTALL-light-high-contrast/tokens-light-high-contrast/card.png" alt="Cyclone UI (Light High Contrast) — Card with a heading on a theme color" /><br /><sub>Light High Contrast</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="./packages/tokens/src/tailwindcss/screenshots/INSTALL-dark/tokens-dark/card.png" alt="Cyclone UI (Dark) — Card with a heading on a theme color" /><br /><sub>Dark</sub></td>
    <td align="center"><img src="./packages/tokens/src/tailwindcss/screenshots/INSTALL-dark-dimmed/tokens-dark-dimmed/card.png" alt="Cyclone UI (Dark Dimmed) — Card with a heading on a theme color" /><br /><sub>Dark Dimmed</sub></td>
    <td align="center"><img src="./packages/tokens/src/tailwindcss/screenshots/INSTALL-dark-high-contrast/tokens-dark-high-contrast/card.png" alt="Cyclone UI (Dark High Contrast) — Card with a heading on a theme color" /><br /><sub>Dark High Contrast</sub></td>
  </tr>
</table>

### Shiki

<table>
  <tr>
    <td align="center"><img src="./packages/shiki/src/light/screenshots/theme/typescript.png" alt="Cyclone Light — TypeScript with comments and strings" /><br /><sub>Light</sub></td>
    <td align="center"><img src="./packages/shiki/src/light-dimmed/screenshots/theme/typescript.png" alt="Cyclone Light Dimmed — TypeScript with comments and strings" /><br /><sub>Light Dimmed</sub></td>
    <td align="center"><img src="./packages/shiki/src/light-high-contrast/screenshots/theme/typescript.png" alt="Cyclone Light High Contrast — TypeScript with comments and strings" /><br /><sub>Light High Contrast</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="./packages/shiki/src/dark/screenshots/theme/typescript.png" alt="Cyclone Dark — TypeScript with comments and strings" /><br /><sub>Dark</sub></td>
    <td align="center"><img src="./packages/shiki/src/dark-dimmed/screenshots/theme/typescript.png" alt="Cyclone Dark Dimmed — TypeScript with comments and strings" /><br /><sub>Dark Dimmed</sub></td>
    <td align="center"><img src="./packages/shiki/src/dark-high-contrast/screenshots/theme/typescript.png" alt="Cyclone Dark High Contrast — TypeScript with comments and strings" /><br /><sub>Dark High Contrast</sub></td>
  </tr>
</table>

### Storybook

<table>
  <tr>
    <td align="center"><img src="./apps/storybook/src/screenshots/light/manager.png" alt="Light — Storybook sidebar and toolbar with a story open" /><br /><sub>Light</sub></td>
    <td align="center"><img src="./apps/storybook/src/screenshots/dark/manager.png" alt="Dark — Storybook sidebar and toolbar with a story open" /><br /><sub>Dark</sub></td>
  </tr>
</table>

# Getting Started

Once the code is pulled locally, open a command prompt and run `pnpm install` in
the root repo directory (/cyclone-ui).

More information can be found in the
[Powerlines documentation](https://storm-software.github.io/cyclone-ui/docs/getting-started/installation).

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Environment Configuration Help

If you run into any issues while trying to run any of the above steps, please
reach out to Patrick Sullivan. See the [Support](#support) section for more
information.

## Build

Run `pnpm build` to build the project. The build artifacts will be stored in the
`dist/` directory. Use the `--prod` flag for a production build.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Development Server

Run `pnpm nx run storybook:serve` to start Storybook. Navigate to
<http://localhost:4400/>. Storybook reloads when you change a component or a
story.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

# Usage

Copy a component into your app with the CLI, then install the packages it adds:

```bash
pnpm add -D @cyclone-ui/cli
pnpm exec cyclone-ui init
pnpm exec cyclone-ui add button
pnpm install
```

Install the theme config and state provider (`pnpm add @cyclone-ui/tokens @cyclone-ui/state`), then render the copied component inside the Cyclone UI theme provider. `ThemeProvider` wraps Tamagui's provider:

```tsx
import { ThemeProvider } from "@cyclone-ui/state/theme";
import { config } from "@cyclone-ui/tokens/tamagui";
import { Theme } from "@tamagui/core";
import { Button } from "./components/button/Button";

export function App() {
  return (
    <ThemeProvider config={config} defaultMode="dark">
      <Theme name="dark_base">
        <Button variant="primary" theme="brand">
          <Button.Text>Save</Button.Text>
        </Button>
      </Theme>
    </ThemeProvider>
  );
}
```

The [quick start](./docs/quick-start.md) and the [adoption guide](./docs/design-system/guides/adopt-cyclone-ui.md) explain each step. For Next.js or Vite, use [`@cyclone-ui/nextjs`](./docs/packages/nextjs.md) or [`@cyclone-ui/vite`](./docs/packages/vite.md) instead of wiring the providers by hand.

## Agent Skills and Plugins

Install the Cyclone UI agent skills in [`skills/`](./skills) with [`skills`](https://www.npmjs.com/package/skills):

```bash
npx skills add storm-software/cyclone-ui
```

To install the same skills as agent plugins with [`plugins`](https://www.npmjs.com/package/plugins), run the command below. It also installs [`cyclone-ui-mcp`](./plugins/cyclone-ui-mcp/README.md), which registers the CLI's MCP server (`cyclone-ui mcp`).

```bash
npx plugins add storm-software/cyclone-ui
```

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

# Environment Configuration Help

If you run into any issues while trying to run any of the above steps, please
reach out to Patrick Sullivan. See the [Support](#support) section for more
information.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Plug-Ins

Some of the plug-ins used by this repository are:

- [@nx/next](https://nx.dev/packages/next)
- [@nx/react](https://nx.dev/packages/react)
- [@nx/lint](https://nx.dev/linter/overview)
- [@nx/js](https://nx.dev/js/overview)
- [@nx/node](https://nodejs.org)
- [@nx/web](https://nx.dev/web/overview)
- [@nx/storybook](https://nx.dev/storybook/overview-react)
- [@nx/cypress](https://nx.dev/packages/cypress)
- [@nx/vitest](https://nx.dev/packages/vitest)
- And more...

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Generate an Application

Run `nx g @storm-software/workspace:app my-app` to generate an application.

> You can use any of the plugins above to generate applications as well.

When using Nx, you can create multiple applications and libraries in the same
workspace.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Generate a Library

Run `nx g @storm-software/workspace:lib my-lib` to generate a library.

> You can also use any of the plugins above to generate libraries as well.

Libraries are shareable across libraries and applications. They can be imported
from `@cyclone-ui/my-lib`.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Code Scaffolding

Run `nx g @nx/react:component my-component --project=cyclone-ui` to generate a new
component.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

# Testing

Open System uses [Vitest](https://vitest.dev/) for unit testing and
[Cypress](https://www.cypress.io/) for end-to-end testing.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Running Unit Tests

Run `pnpm test` to execute the unit tests via [Vitest](https://vitest.dev).

Run `pnpm affected:test` to execute the unit tests affected by a change.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Running End-to-End Tests

Run `pnpm e2e` to execute the end-to-end tests via
[Cypress](https://www.cypress.io).

Run `pnpm affected:e2e` to execute the end-to-end tests affected by a change.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

## Understand your workspace

Run `pnpm graph` to see a diagram of the dependencies of the Open System
projects.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

# ☁ Nx Cloud

Nx caches the output of any previously run command such as testing and building,
so it can replay the cached results instead of rerunning it. Nx Cloud allows you
to share the computation cache across everyone in your team and CI.

<div align="center">
<img src="https://pub-4661138852db4e5da99a6660fbf9b633.r2.dev/Nx Cloud - Dashboard.png" width="100%" alt="Nx Cloud - Dashboard" />
</div>

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

# Roadmap

See the [open issues](https://github.com/storm-software/cyclone-ui/issues) for a
list of proposed features (and known issues).

- [Top Feature Requests](https://github.com/storm-software/cyclone-ui/issues?q=label%3Aenhancement+is%3Aopen+sort%3Areactions-%2B1-desc)
  (Add your votes using the 👍 reaction)
- [Top Bugs](https://github.com/storm-software/cyclone-ui/issues?q=is%3Aissue+is%3Aopen+label%3Abug+sort%3Areactions-%2B1-desc)
  (Add your votes using the 👍 reaction)
- [Newest Bugs](https://github.com/storm-software/cyclone-ui/issues?q=is%3Aopen+is%3Aissue+label%3Abug)

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

# Contributing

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
[markdownlint-cli](https://github.com/storm-software/cyclone-ui/markdownlint-cli) to
check for common markdown style inconsistency.

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

# Support

Reach out to the maintainer at one of the following places:

- [Contact](https://stormsoftware.com/contact)
- [GitHub discussions](https://github.com/storm-software/cyclone-ui/discussions)
- <contact@stormsoftware.com>

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

# License

This project is licensed under the **Apache License 2.0**. Feel free to edit and
distribute this template as you like. If you have any specific questions, please
reach out to the Storm Software development team.

See [LICENSE](LICENSE) for more information.

<br />

[![FOSSA Status](https://app.fossa.io/api/projects/git%2Bgithub.com%2Fstorm-software%2Fcyclone-ui.svg?type=large&issueType=license)](https://app.fossa.io/projects/git%2Bgithub.com%2Fstorm-software%2Fcyclone-ui?ref=badge_large&issueType=license)

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

# Contributors ✨

Thanks goes to these wonderful people
([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="20%"><a href="http://www.sullypat.com/"><img src="https://avatars.githubusercontent.com/u/99053093?v=4&size=100" width="100px" height="100px" alt="Patrick Sullivan"/><br /><sub><b>Patrick Sullivan</b></sub></a><br /><a href="#design-sullivanpj" title="Design">🎨</a> <a href="https://github.com/storm-software/cyclone-ui/commits?author=sullivanpj" title="Code">💻</a> <a href="#tool-sullivanpj" title="Tools">🔧</a> <a href="https://github.com/storm-software/cyclone-ui/commits?author=sullivanpj" title="Documentation">📖</a> <a href="https://github.com/storm-software/cyclone-ui/commits?author=sullivanpj" title="Tests">⚠️</a></td>
      <td align="center" valign="top" width="20%"><a href="https://tylerbenning.com/"><img src="https://avatars.githubusercontent.com/u/7265547?v=4&size=100" width="100px" height="100px" alt="Tyler Benning"/><br /><sub><b>Tyler Benning</b></sub></a><br /><a href="#design-tbenning" title="Design">🎨</a></td>
      <td align="center" valign="top" width="20%"><a href="http://stormsoftware.com"><img src="https://avatars.githubusercontent.com/u/149802440?v=4&size=100" width="100px" height="100px" alt="Stormie"/><br /><sub><b>Stormie</b></sub></a><br /><a href="#maintenance-stormie-bot" title="Maintenance">🚧</a></td>
      <td align="center" valign="top" width="20%"><a href="https://www.zackkoppert.com"><img src="https://avatars.githubusercontent.com/u/6935431?v=4&size=100" width="100px" height="100px" alt="Zack Koppert"/><br /><sub><b>Zack Koppert</b></sub></a><br /><a href="https://github.com/storm-software/cyclone-ui/commits?author=zkoppert" title="Code">💻</a></td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <td align="center" size="13px" colspan="5">
        <img src="https://raw.githubusercontent.com/all-contributors/all-contributors-cli/1b8533af435da9854653492b1327a23a4dbd0a10/assets/logo-small.svg">
          <a href="https://all-contributors.js.org/docs/en/bot/usage">Add your contributions</a>
        </img>
      </td>
    </tr>
  </tfoot>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the
[all-contributors](https://github.com/all-contributors/all-contributors)
specification. Contributions of any kind welcome!

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />

---

<br />

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://public.storm-cdn.com/storm-software/media/banner-1280x320-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="https://public.storm-cdn.com/storm-software/media/banner-1280x320-light.webp">
<img src="https://public.storm-cdn.com/storm-software/media/banner-1280x320-dark.webp" width="100%" alt="Storm Software" />
</picture>
</div>
<br />

<div align="center">
<a href="https://stormsoftware.com" target="_blank">Website</a>  •  <a href="https://stormsoftware.com/contact" target="_blank">Contact</a>  •  <a href="https://linkedin.com/in/patrick-sullivan-865526b0" target="_blank">LinkedIn</a>  •  <a href="https://medium.com/@pat.joseph.sullivan" target="_blank">Medium</a>  •  <a href="https://github.com/storm-software" target="_blank">GitHub</a>  •  <a href="https://keybase.io/sullivanp" target="_blank">OpenPGP Key</a>
</div>

<div align="center">
<b>Fingerprint:</b> F47F 1853 BCAD DE9B 42C8  6316 9FDE EC95 47FE D106
</div>
<br />

Storm Software is an open source software development organization and creator
of Acidic, StormStack and StormCloud.

Our mission is to make software development more accessible. Our ideal future is
one where anyone can create software without years of prior development
experience serving as a barrier to entry. We hope to achieve this via LLMs,
Generative AI, and intuitive, high-level data modeling/programming languages.

Join us on [**Discord**](https://discord.gg/MQ6YVzakM5) to chat with the team, receive release notifications, ask questions, and get involved.

If this sounds interesting, and you would like to help us in creating the next generation of development tools, please reach out on our [**website**](https://stormsoftware.com/contact) or join our [**Slack**](https://join.slack.com/t/storm-software/shared_invite/zt-2gsmk04hs-i6yhK_r6urq0dkZYAwq2pA) channel! If you plan on publishing content that incorporates the Storm Software brand in anyway, please take a quick look at our [**brand guidelines**](https://github.com/storm-software/media-kit).

<br />

<div align="center"><a href="https://stormsoftware.com" target="_blank"><img src="https://public.storm-cdn.com/storm-software/icon-circle-fill-dark.png" alt="Storm Software" width="200px"/></a></div>
<br />
<div align="center"><a href="https://stormsoftware.com" target="_blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://public.storm-cdn.com/misc/text/visit-us-dark.png"><source media="(prefers-color-scheme: light)" srcset="https://public.storm-cdn.com/misc/text/visit-us-light.png"><img src="https://public.storm-cdn.com/misc/text/visit-us-dark.png" height="90px" alt="Visit us at stormsoftware.com" /></picture></a></div>

<div align="right">[ <a href="#table-of-contents">Back to top ▲</a> ]</div>
<br />
<br />

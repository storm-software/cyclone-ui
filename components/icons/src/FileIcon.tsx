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

import type { GetProps } from "@tamagui/core";
import { createStyledHOC, styled, View } from "@tamagui/core";
import { getFileExtensionIcon } from "./FileExtensionIcon";
import { Ai } from "./icons/Ai";
import { AiAgent } from "./icons/AiAgent";
import { AlpineLinux } from "./icons/AlpineLinux";
import { Android } from "./icons/Android";
import { Ansible } from "./icons/Ansible";
import { ArchLinux } from "./icons/ArchLinux";
import { Aws } from "./icons/Aws";
import { Babel } from "./icons/Babel";
import { Backstage } from "./icons/Backstage";
import { Biome } from "./icons/Biome";
import { Bruno } from "./icons/Bruno";
import { Bun } from "./icons/Bun";
import { Chocolatey } from "./icons/Chocolatey";
import { ClaudeCode } from "./icons/ClaudeCode";
import { CloudflareWorkers } from "./icons/CloudflareWorkers";
import { Cmake } from "./icons/Cmake";
import { Cocoapods } from "./icons/Cocoapods";
import { Codesandbox } from "./icons/Codesandbox";
import { Commitlint } from "./icons/Commitlint";
import { Console } from "./icons/Console";
import { Copilot } from "./icons/Copilot";
import { Curl } from "./icons/Curl";
import { CursorAi } from "./icons/CursorAi";
import { Databricks } from "./icons/Databricks";
import { Dbt } from "./icons/Dbt";
import { Deno } from "./icons/Deno";
import { Dependabot } from "./icons/Dependabot";
import { Docker } from "./icons/Docker";
import { Dotenv } from "./icons/Dotenv";
import { Dotnet } from "./icons/Dotnet";
import { Drizzle } from "./icons/Drizzle";
import { Esbuild } from "./icons/Esbuild";
import { Eslint } from "./icons/Eslint";
import { Expo } from "./icons/Expo";
import { Flathub } from "./icons/Flathub";
import { FlyIo } from "./icons/FlyIo";
import { Fossa } from "./icons/Fossa";
import { Gemini } from "./icons/Gemini";
import { Git } from "./icons/Git";
import { Github } from "./icons/Github";
import { GithubSponsors } from "./icons/GithubSponsors";
import { GnuBash } from "./icons/GnuBash";
import { Graphql } from "./icons/Graphql";
import { Helm } from "./icons/Helm";
import { Heroku } from "./icons/Heroku";
import { Homebrew } from "./icons/Homebrew";
import { I18next } from "./icons/I18next";
import { Jest } from "./icons/Jest";
import { Jsr } from "./icons/Jsr";
import { Kubernetes } from "./icons/Kubernetes";
import { LanguageGo } from "./icons/LanguageGo";
import { LanguageJava } from "./icons/LanguageJava";
import { LanguageJavascript } from "./icons/LanguageJavascript";
import { LanguagePhp } from "./icons/LanguagePhp";
import { LanguagePython } from "./icons/LanguagePython";
import { LanguageRust } from "./icons/LanguageRust";
import { LanguageTypescript } from "./icons/LanguageTypescript";
import { Laravel } from "./icons/Laravel";
import { Lefthook } from "./icons/Lefthook";
import { Leptos } from "./icons/Leptos";
import { LibreofficeBase } from "./icons/LibreofficeBase";
import { LibreofficeCalc } from "./icons/LibreofficeCalc";
import { LibreofficeDraw } from "./icons/LibreofficeDraw";
import { LibreofficeImpress } from "./icons/LibreofficeImpress";
import { LibreofficeMath } from "./icons/LibreofficeMath";
import { LibreofficeWriter } from "./icons/LibreofficeWriter";
import { Librewolf } from "./icons/Librewolf";
import { License } from "./icons/License";
import { Lighthouse } from "./icons/Lighthouse";
import { Llvm } from "./icons/Llvm";
import { Macos } from "./icons/Macos";
import { Make } from "./icons/Make";
import { Mdbook } from "./icons/Mdbook";
import { Mdx } from "./icons/Mdx";
import { Microfrontends } from "./icons/Microfrontends";
import { MicrosoftExcel } from "./icons/MicrosoftExcel";
import { MicrosoftPowerpoint } from "./icons/MicrosoftPowerpoint";
import { MicrosoftSqlServer } from "./icons/MicrosoftSqlServer";
import { MicrosoftWord } from "./icons/MicrosoftWord";
import { ModelContextProtocol } from "./icons/ModelContextProtocol";
import { Netlify } from "./icons/Netlify";
import { Nextjs } from "./icons/Nextjs";
import { Nix } from "./icons/Nix";
import { Nodejs } from "./icons/Nodejs";
import { Npmjs } from "./icons/Npmjs";
import { Nuget } from "./icons/Nuget";
import { Nuxt } from "./icons/Nuxt";
import { Nx } from "./icons/Nx";
import { OpenapiInitiative } from "./icons/OpenapiInitiative";
import { Opencode } from "./icons/Opencode";
import { Oxc } from "./icons/Oxc";
import { Playwright } from "./icons/Playwright";
import { Pnpm } from "./icons/Pnpm";
import { Postcss } from "./icons/Postcss";
import { Postgresql } from "./icons/Postgresql";
import { Postman } from "./icons/Postman";
import { Prettier } from "./icons/Prettier";
import { Prisma } from "./icons/Prisma";
import { Prometheus } from "./icons/Prometheus";
import { Pulumi } from "./icons/Pulumi";
import { Puppet } from "./icons/Puppet";
import { Puppeteer } from "./icons/Puppeteer";
import { Pwa } from "./icons/Pwa";
import { Pypi } from "./icons/Pypi";
import { Pyup } from "./icons/Pyup";
import { Railway } from "./icons/Railway";
import { Render } from "./icons/Render";
import { Renovate } from "./icons/Renovate";
import { Robot } from "./icons/Robot";
import { Rolldown } from "./icons/Rolldown";
import { Rollup } from "./icons/Rollup";
import { Security } from "./icons/Security";
import { SemanticRelease } from "./icons/SemanticRelease";
import { Sentry } from "./icons/Sentry";
import { Snapcraft } from "./icons/Snapcraft";
import { Sqlite } from "./icons/Sqlite";
import { Storybook } from "./icons/Storybook";
import { Stylelint } from "./icons/Stylelint";
import { Swagger } from "./icons/Swagger";
import { Swc } from "./icons/Swc";
import { Tailwind } from "./icons/Tailwind";
import { Tanstack } from "./icons/Tanstack";
import { Tauri } from "./icons/Tauri";
import { Terraform } from "./icons/Terraform";
import { Tor } from "./icons/Tor";
import { Turborepo } from "./icons/Turborepo";
import { Uv } from "./icons/Uv";
import { Vercel } from "./icons/Vercel";
import { Vite } from "./icons/Vite";
import { Vitest } from "./icons/Vitest";
import { Vlt } from "./icons/Vlt";
import { Webpack } from "./icons/Webpack";
import { Windows } from "./icons/Windows";
import { Yarn } from "./icons/Yarn";
import type { IconComponent, IconProps } from "./types";

/**
 * Lower-case file names, or the leading part of one (`vite.config` matches `vite.config.ts`, `.env` matches `.env.local`). In a pattern with `*`, the `*` matches any characters and the pattern must match the whole name (`*.stories.*` matches `Button.stories.tsx`).
 */
const FILE_NAMES = (
  [
    // Package managers
    [Npmjs, "package.json package-lock.json npm-shrinkwrap.json"],
    [Pnpm, "pnpm-lock pnpm-workspace .pnpmfile"],
    [Yarn, "yarn.lock .yarnrc .pnp"],
    [Bun, "bun.lock bun.lockb bunfig.toml"],
    [Vlt, "vlt.json vlt-lock.json"],
    [Deno, "deno.json deno.jsonc deno.lock"],
    [Jsr, "jsr.json jsr.jsonc"],
    [Nodejs, ".nvmrc .node-version"],
    [Uv, "uv.lock uv.toml"],
    [
      LanguagePython,
      "pyproject.toml poetry.lock requirements*.txt requirements*.in pipfile .python-version"
    ],
    [Pypi, "setup.py setup.cfg .pypirc"],
    [Pyup, ".pyup"],
    [
      LanguageRust,
      "cargo.toml cargo.lock rust-toolchain rustfmt.toml .rustfmt.toml clippy.toml"
    ],
    [LanguageGo, "go.sum go.work"],
    [LanguageJava, "pom.xml build.gradle settings.gradle gradlew mvnw"],
    [LanguagePhp, "composer.json composer.lock"],
    [Laravel, "artisan"],
    [Cocoapods, "podfile"],
    [Homebrew, "brewfile"],
    [Chocolatey, "chocolateyinstall.ps1 chocolateyuninstall.ps1"],
    [Nuget, "nuget.config"],
    [Dotnet, "global.json directory.build.props directory.packages.props"],
    [Nix, "flake.lock devenv.yaml devenv.lock devenv.local.*"],
    [AlpineLinux, "apkbuild"],
    [ArchLinux, "pkgbuild .srcinfo"],
    [Snapcraft, "snapcraft"],
    [Flathub, "flathub.json"],
    [Android, "androidmanifest.xml"],
    // Build tools and frameworks
    [LanguageTypescript, "tsconfig tsconfig*.json"],
    [LanguageJavascript, "jsconfig jsconfig*.json"],
    [Vite, "vite.config vite.*.config.*"],
    [
      Vitest,
      "vitest.config vitest.workspace vitest.setup vitest.*.config.* vitest-setup.*"
    ],
    [Jest, "jest.config jest.setup jest.*.config.* jest-setup.*"],
    [Playwright, "playwright.config playwright*.config.*"],
    [Puppeteer, "puppeteer.config .puppeteerrc"],
    [Webpack, "webpack.config webpack.*.js webpack.*.ts"],
    [Rollup, "rollup.config rollup.*.config.*"],
    [Rolldown, "rolldown.config"],
    [Esbuild, "esbuild.config"],
    [Swc, ".swcrc"],
    [Babel, "babel.config .babelrc"],
    [Nextjs, "next.config next-env.d.ts"],
    [Nuxt, "nuxt.config"],
    [Tailwind, "tailwind.config tailwind.*.config.*"],
    [Postcss, "postcss.config .postcssrc"],
    [Lighthouse, "lighthouserc .lighthouserc"],
    [Leptos, "leptosfmt.toml"],
    [Pwa, "*.webmanifest"],
    [Tauri, "tauri.conf"],
    [Expo, "eas.json"],
    [Tanstack, "tsr.config.json"],
    [Drizzle, "drizzle.config"],
    [Prisma, "prisma.config"],
    [Graphql, "graphql.config .graphqlrc"],
    [I18next, "i18next.config i18next-parser.config"],
    [Storybook, "*.stories.* *.story.*"],
    [Microfrontends, "microfrontends.json"],
    [Nx, "nx.json project.json"],
    [Turborepo, "turbo.json turbo.jsonc"],
    [Make, "makefile* gnumakefile"],
    [Cmake, "cmakelists.txt *.cmake.in"],
    [Mdbook, "book.toml"],
    [Mdx, "*.mdx"],
    // Linters, formatters and hooks
    [Eslint, "eslint.config .eslintrc"],
    [Prettier, "prettier.config .prettierrc"],
    [Stylelint, "stylelint.config .stylelintrc"],
    [Biome, "biome.json biome.jsonc"],
    [Oxc, ".oxlintrc .oxfmtrc"],
    [Llvm, ".clang-format .clang-tidy .clangd"],
    [Commitlint, "commitlint.config .commitlintrc"],
    [Lefthook, "lefthook* .lefthook*"],
    [SemanticRelease, "release.config .releaserc"],
    // Repository
    [Git, ".git*"],
    [Github, "codeowners"],
    [GithubSponsors, "funding.yml funding.yaml"],
    [Dependabot, "dependabot"],
    [Renovate, "renovate .renovaterc"],
    [Fossa, ".fossa"],
    [License, "license* licence* copying*"],
    [Security, "security.md security.txt"],
    [Robot, "robots.txt"],
    // AI agents
    [AiAgent, "agents*.md"],
    [ClaudeCode, "claude*.md"],
    [Gemini, "gemini.md"],
    [Copilot, "copilot-instructions.md *.instructions.md *.prompt.md"],
    [CursorAi, ".cursor* *.mdc"],
    [Opencode, "opencode"],
    [ModelContextProtocol, "mcp.json .mcp.json"],
    [Ai, "llms.txt llms-full.txt"],
    // Infrastructure and hosting
    [
      Docker,
      "dockerfile* containerfile* docker-compose* compose*.yaml compose*.yml"
    ],
    [Kubernetes, "kustomization *.k8s.*"],
    [Helm, "chart.yaml chart.lock values*.yaml helmfile* .helmignore"],
    [Puppet, "puppetfile hiera.yaml *.pp"],
    [Ansible, "ansible.cfg .ansible-lint playbook*.yml playbook*.yaml"],
    [Terraform, ".terraform *.tfstate* *.tf.json"],
    [Pulumi, "pulumi"],
    [Aws, "buildspec.yml appspec.yml samconfig.toml cdk.json"],
    [Vercel, "vercel.json .vercelignore"],
    [Netlify, "netlify.toml"],
    [CloudflareWorkers, "wrangler"],
    [Railway, "railway"],
    [Render, "render.yaml"],
    [FlyIo, "fly.toml"],
    [Heroku, "procfile"],
    [Prometheus, "prometheus alertmanager"],
    [Sentry, ".sentryclirc sentry.properties sentry.*.config.*"],
    [Backstage, "catalog-info"],
    [Databricks, "databricks.yml"],
    [Dbt, "dbt_project.yml"],
    [Codesandbox, "sandbox.config.json"],
    [Bruno, "bruno.json *.bru"],
    [Postman, "*.postman_collection.json *.postman_environment.json"],
    [OpenapiInitiative, "openapi*"],
    [Swagger, "swagger*"],
    // Documents and databases
    [MicrosoftWord, "*.doc *.docx *.docm *.dot *.dotx"],
    [MicrosoftExcel, "*.xls *.xlsx *.xlsm *.xlt *.xltx"],
    [MicrosoftPowerpoint, "*.ppt *.pptx *.pps *.ppsx *.pot *.potx"],
    [LibreofficeWriter, "*.odt *.ott *.fodt"],
    [LibreofficeCalc, "*.ods *.ots *.fods"],
    [LibreofficeImpress, "*.odp *.otp *.fodp"],
    [LibreofficeDraw, "*.odg *.otg *.fodg"],
    [LibreofficeMath, "*.odf"],
    [LibreofficeBase, "*.odb"],
    [Sqlite, "*.sqlite *.sqlite3 *.db3"],
    [MicrosoftSqlServer, "*.mdf *.ndf *.ldf"],
    // Shells and operating systems
    [GnuBash, ".bash* .profile"],
    [Console, ".zsh* .zprofile .zlogin .zlogout"],
    [Dotenv, ".env*"],
    [Curl, ".curlrc"],
    [Postgresql, ".psqlrc"],
    [Tor, "torrc"],
    [Librewolf, "librewolf.overrides.cfg"],
    [Macos, ".ds_store"],
    [Windows, "desktop.ini"]
  ] as const
).flatMap(([icon, names]) =>
  // Annotated: a bare `[name, icon]` infers as an array, not a pair.
  names.split(" ").map((name): [string, IconComponent] => [name, icon])
);

const FILE_NAME_ICONS = new Map(
  FILE_NAMES.filter(([name]) => !name.includes("*"))
);

const FILE_NAME_PATTERNS = FILE_NAMES.filter(([name]) =>
  name.includes("*")
).map(
  ([pattern, icon]) =>
    [
      new RegExp(
        `^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`
      ),
      icon
    ] as const
);

/**
 * Get the icon that represents a file, from its name or, when the name is not recognized, its extension.
 *
 * @param fileName - A file name or path (`"package.json"`, `"apps/web/vite.config.ts"`).
 * @returns The icon for the file (`Npmjs` for `"package.json"`), the icon for its extension (`Json` for `"data.json"`), or the generic `File` icon.
 */
export const getFileIcon = (fileName: string): IconComponent => {
  const name = fileName.trim().toLowerCase().split(/[/\\]/).pop() ?? "";
  const parts = name.split(".");

  // The longest leading part first: `tsconfig.app.json`, `tsconfig.app`, `tsconfig`
  for (let end = parts.length; end > 0; end--) {
    const icon = FILE_NAME_ICONS.get(parts.slice(0, end).join("."));
    if (icon) {
      return icon;
    }
  }

  // Then the `*` patterns, in list order: `Button.stories.tsx` matches `*.stories.*`
  const match = FILE_NAME_PATTERNS.find(([pattern]) => pattern.test(name));
  if (match) {
    return match[1];
  }

  return getFileExtensionIcon(fileName);
};

const FileIconFrame = styled(View, {
  transition: "200ms",
  alignItems: "center",
  opacity: "enter:0 exit:0",
  scale: "enter:0.5 exit:0.5"
});

interface FileIconExtraProps {
  /**
   * A file name or path (`"package.json"`, `"apps/web/vite.config.ts"`).
   */
  fileName: string;
}

type FileIconRenderProps = GetProps<typeof FileIconFrame> &
  Pick<
    IconProps,
    "color" | "size" | "variant" | "animated" | "mirrored" | "brandColor"
  > &
  FileIconExtraProps;

export const getIconByFileName = ({
  fileName,
  ...props
}: IconProps & FileIconExtraProps) => {
  const Icon = getFileIcon(fileName);

  return <Icon {...props} />;
};

/**
 * An icon for a file. It recognizes well-known file names (`package.json`, `Dockerfile.dev`, `vite.config.ts`), and falls back to the {@link FileExtensionIcon} icon for the file's extension.
 */
export const FileIcon = createStyledHOC(
  FileIconFrame,
  (
    {
      fileName,
      color,
      size,
      variant,
      animated,
      mirrored = false,
      brandColor,
      ...props
    }: FileIconRenderProps,
    forwardedRef
  ) => {
    return (
      <FileIconFrame ref={forwardedRef} {...props}>
        {getIconByFileName({
          fileName,
          size,
          color,
          variant,
          animated,
          mirrored,
          brandColor
        })}
      </FileIconFrame>
    );
  }
);

export type FileIconProps = GetProps<typeof FileIcon>;

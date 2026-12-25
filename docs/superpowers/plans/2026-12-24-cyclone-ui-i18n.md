# Cyclone UI i18n Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans or superpowers:subagent-driven-development to implement the checked tasks in order.

**Goal:** Ship an x18n wrapper, localize all Cyclone-owned component copy, and support catalog management through `@cyclone-ui/cli`.

**Architecture:** Use x18n for discovery, analysis and edits. Provide a small React and server runtime that reads the same catalogs. Keep framework adapters optional and deliver English defaults alongside each component's message definitions.

**Tech stack:** TypeScript, React, Intl, intl-messageformat, x18n, Shell Shock, Nx, Vitest and Storybook.

**Spec:** The requested package, component migration and CLI integration are specified below. Proposed defaults are US English, opt-in additional languages and app-controlled locale selection. Ship a translated test fixture, with no claim of complete support for a second language.

## Global constraints

- [Upstream x18n](https://github.com/x18n-dev/x18n#packages) documents management and analysis. Its [Node host](https://github.com/x18n-dev/x18n/blob/main/packages/node/src/index.ts) exposes `loadWorkspace`, `defineConfig` and plugin APIs. The [manifest reviewed](https://github.com/x18n-dev/x18n/blob/main/packages/node/package.json) says 0.3.2 and Node >=22. Verify published versions and engines before pinning a matching set in `pnpm-workspace.yaml`. Keep the host optional for runtime consumers and load it lazily in CLI i18n commands. Check a clear version error only when invoking tooling.
- Use [FormatJS intl-messageformat](https://github.com/formatjs/formatjs/blob/main/docs/src/docs/intl-messageformat.mdx) for ICU plurals and interpolation. Measure its cost on a single translated control and check native Intl capability before broad migration. Use plain strings for static messages. Never render translated HTML.
- Keep existing public props, English copy, accessible names, server boundaries and styling behavior. No required provider, global mutable locale, implicit browser detection during hydration or network fetch during render.
- Run each shell command below inside `devenv shell`. Edit owned sources only. Leave generated Shell Shock and Razorwind files alone. Preserve concurrent Storybook edits. Commit each passing task independently during implementation.

## Review focus

| Failure to catch | Required proof |
| --- | --- |
| Two simultaneous SSR requests share messages | Interleaved locale renders and hydration in tasks 2 and 4 |
| A copied component loses its translation import | Packed registry install with and without config in task 5 |
| A translated label changes layout or accessible name | Long labels, keyboard and screen reader assertions in task 6 |
| A partial translation or malformed plural breaks a control | Runtime fallback plus failing strict checks in tasks 2 and 3 |
| A refresh erases translator work or scans another workspace | Scoped, repeatable CLI fixtures in task 5 |

## 1. Establish the inventory and message contract

- [ ] Create `packages/i18n/{package.json,project.json,powerlines.config.ts,tsconfig.json,tsconfig.spec.json,vitest.config.mts}` following `packages/helpers`. Wire workspace paths, builds, release metadata and lockfile. Give the project the name `i18n` and include `tests/**/*.test.{ts,tsx}`. Use explicit public subpaths below, with no tooling re-exports from the root.
- [ ] In `packages/i18n/tests/inventory.test.ts` write fixtures for JSX text, ARIA and native accessibility attributes, prop defaults, conditional text, templates, arrays, validation messages, toasts and locale literals. Include negative cases for roles, key names, CSS, protocols, identifiers, developer-only exceptions and caller data. Run `pnpm exec vitest run --config packages/i18n/vitest.config.mts` and confirm missing scanner failure.
- [ ] Implement `packages/i18n/src/tooling/inventory.ts` using TypeScript syntax traversal and an x18n scanner adapter. Walk all `components/*/src` runtime TS/JS variants, including native, Tailwind, helpers and re-exported data. Separate tests, stories and documentation. Follow referenced constants and inspect user-visible errors manually. Record path, location, text, category, disposition and stable key in a review report. Require reasons for narrow exclusions in `packages/i18n/audit-exceptions.json`.
- [ ] Re-run tests and review the report against this starting sample. A regex pass over 1,794 TS/TSX files in 200 component directories excluding story/spec/test filenames found 245 quoted English-looking attributes in 63 directories, 294 JSX text candidates in 49 and 17 en-US/en-GB occurrences in nine. These overlap and omit computed text. Reconcile every directory, including ones with zero hits.
- [ ] Store canonical English in `packages/i18n/locales/en-US/<component>.json`. Use flat semantic IDs such as `field.optional` and `fileManager.selectionCount`. Each file owns one component namespace. Generate typed per-component exports at `@cyclone-ui/i18n/messages/<component>` and a tooling manifest of keys, source hashes and argument types. No aggregate catalog import in components. Test deterministic generation, duplicate IDs, invalid ICU and missing arguments. Build with `pnpm nx run i18n:build` and inspect packed exports.

## 2. Prove English compatibility and locale changes on Field

- [ ] Add `packages/i18n/tests/runtime.test.tsx` and a Field rendering test. Verify the following contract first fails against the empty runtime. Run the package test command from task 1 before and after implementation.

```ts
expect(createI18n({ locale: "fr-CA", messages: {
  fr: { "field.optional": "(Facultatif)" }
}}).t(field.optional)).toBe("(Facultatif)")
expect(createI18n({}).t(field.optional)).toBe("(Optional)")
```

- [ ] Implement `src/index.ts` and `src/runtime.ts` under `packages/i18n`. Expose `createI18n({ locale?, fallbackLocale?, messages?, timeZone? }): I18n`, where messages map locale to flat key/string pairs. Return immutable locale, `t(descriptor, values?)` typed by generated arguments, `formatDate` and `formatNumber`. Resolve canonical exact locale, language parent chain, configured fallback chain, then descriptor English. Use the selected message's locale for plural grammar. Validate overrides and fall back on format errors with development diagnostics. Test zero/one/many, apostrophes, invalid locale, partial maps, simultaneous requests and explicit time zones.
- [ ] Add `src/react.tsx` as a client entry exposing `I18nProvider` with serializable options and children, and `useI18n(): I18n`. Memoize per provider and react to catalog changes. Pure server components use explicit options or a scoped translator passed within the server tree. Never pass functions across the client boundary. Test provider-free rendering, nested providers, switching locales without remounting and server-only imports.
- [ ] Replace the full `(Optional)` in `components/field/src/Field.tsx` with `t(field.optional)`. Recalculate overflow on message changes. Add the runtime dependency to `components/field/package.json`. Verify narrow/wide floating labels, focus, explicit caller content and a longer French translation in Storybook before expanding migration.

## 3. Wrap x18n once for the repository and consumers

- [ ] Add `packages/i18n/tests/tooling.test.ts` with temporary projects. Assert a real x18n workspace finds a descriptor usage, reports a missing key, unused key and incompatible placeholder, and ignores adjacent workspaces. Verify the tests fail before the adapter exists.
- [ ] Implement `packages/i18n/src/tooling/{index,config,scanner,check,sync}.ts` exported through `/tooling`. Use `@x18n/node` with matching core and builtins, an explicit root and upward discovery disabled. Supply a Cyclone preset and scanner mapping imported descriptors, including aliases, to literal IDs. Verify built-in checks against ICU fixtures and supplement gaps using parsed ICU arguments. Report unresolved dynamic keys explicitly. Add root `x18n.config.ts` for repository use.
- [ ] Expose `analyze(options): Promise<Report>` and `planSync(options): Promise<Change[]>`. Report diagnostics with code, severity, locale, key and source location. Each change contains a relative path and before/after contents. Use the published English manifest for copied components and the source tree for maintainers. Track stale translations by source hash. Never mark an unchanged translation reviewed automatically.
- [ ] Re-run the package suite. Add `i18n:check` and `i18n:inventory` Nx targets. Gate new unclassified copy from the first batch, shrink the reviewed migration baseline with each batch and remove it at completion. Run `pnpm nx run i18n:check` against a deliberately broken fixture and confirm a nonzero result, then restore the fixture and verify success.

## 4. Integrate builds without changing app routing

- [ ] Create `packages/i18n/tests/fixtures/{vite,nextjs,plain}` with the same Field and two locales. First reproduce missing adapters. Use packed artifacts for the final runs. Give each fixture a `build` script and run `pnpm --dir packages/i18n/tests/fixtures/<fixture> run build` for each.
- [ ] Add `src/loaders.ts` and `src/vite.ts` under the package. Expose `loadMessages(locale, loaders)` for explicit async import maps and `cycloneI18n(options)` from `/vite` to generate a virtual locale loader map and invalidate changed catalogs during development. Compose alongside `cycloneUI()` from `packages/vite/src/index.ts`. Verify editing JSON refreshes the label, lazy locale chunks and production tree shaking.
- [ ] Add `src/nextjs.ts` exporting `getI18n(options)` from `/nextjs` for request-local loading via the same explicit import map. Return the server translator and serializable provider props separately. Compose with `withCycloneUI` and the existing `packages/nextjs/src/provider.tsx`. Demonstrate static locale params and request-selected locales. Test App Router initial HTML, hydration, navigation, concurrent requests, Webpack and Turbopack production builds. Keep static routes free of forced request reads.
- [ ] Use `/react` and explicit bundled maps in plain React, Storybook and Expo. Test SSR and native imports with no framework plugins. Inspect emitted graphs for Node, scanners, unrelated defaults or duplicated React contexts. Record compressed baseline and delta. Run `pnpm nx run storybook-native:export` and exercise the translated story in on-device Storybook using the mobile profile.

## 5. Add CLI configuration and commands

- [ ] Extend `packages/cli/tests/utilities/config.test.ts` and create `packages/cli/tests/commands/i18n/command.test.ts`. Assert legacy config round trips unchanged, malformed locale/path errors, dry-run purity, preservation of custom files, stable JSON, failed checks and repeat runs. Run `pnpm exec vitest run --config packages/cli/vitest.config.mts` and confirm the new expectations fail.
- [ ] Extend `CycloneConfig`, `createConfig`, read/write validation in `packages/cli/src/utilities/config.ts` and the existing init and info commands. Proposed optional block in `components.json` follows. Absent config means English defaults and no catalog writes. Locale choice at runtime stays with the app.

```json
{
  "i18n": {
    "sourceLocale": "en-US",
    "locales": ["en-US", "fr"],
    "directory": "locales/cyclone",
    "adapter": "vite"
  }
}
```

- [ ] Implement `packages/cli/src/utilities/i18n.ts` to normalize unique locales, require the source locale, resolve project-relative output safely including symlinks, and select `vite | nextjs | react | native`. Keep the shipped source fixed to en-US for v1. Treat this block as the Cyclone settings authority. Generate a thin x18n config referencing those settings only when requested and preserve existing app config. Add CLI tooling dependencies in `packages/cli/package.json`.
- [ ] Follow `src/commands/registry/validate/command.ts` under `packages/cli` for nested discovery. Add `src/commands/i18n/{init,extract,sync,check}/command.ts`. Verify built CLI help lists each command.

| Command | Behavior |
| --- | --- |
| `cyclone-ui i18n init --adapter vite --locales en-US,fr` | Write the block, starter catalogs and adapter example. Print provider wiring. Preserve unrelated config and never rewrite app entrypoints. |
| `cyclone-ui i18n extract` | Report literals and suggested keys with locations. Require review before changing source. |
| `cyclone-ui i18n sync` | Reconcile installed namespaces and dependencies, refresh managed source defaults, report stale and orphan keys, preserve custom translations and leave missing translations visible. |
| `cyclone-ui i18n check --strict --json` | Read-only checks. Fail invalid messages, collisions and unknown references. Strict also fails missing, stale, unused and unclassified copy. Return 0 for success, 1 for findings and 2 for usage/config errors. |

- [ ] Support `--json` throughout and `--dry-run` for both writers. Stage changes, detect intervening edits and restore prior files on failed writes. Reuse the sync planner after successful add/update-components/gc operations when configured, including previews. Keep orphan removal manual. Exercise interrupted writes, edited components and a second identical sync with zero changes.
- [ ] Extend `tools/nx/src/executors/component-publish/executor.spec.ts` and `packages/cli/tests/utilities/components.test.ts`. Mirror the helpers dependency fixture. Ensure `@cyclone-ui/i18n` gets a publishable semver range and its subpath imports survive `utilities/imports.ts`. Test registry and local installs, both RSC settings and both styles. Build the CLI, install Field in clean consumers with and without the block, typecheck and render. Re-run the CLI suite and `pnpm exec vitest run --config tools/nx/vitest.config.mts component-publish`.

## 6. Complete migration and release

- [ ] For each batch, add failing English parity and translated rendering tests, replace owned strings with typed descriptors, declare the workspace dependency in every importing component, regenerate descriptors and run the affected suites. Preserve caller overrides including intentional empty strings where supported. Translate whole sentences with variables. Keep stored enum values and user content stable.
- [ ] Batch A covers accessible names, form defaults and navigation, including `components/phone-number-input/src/PhoneNumberInput.tsx` and `components/workflow-controls/src/WorkflowControls.tsx`. Test keyboard navigation, live announcements and accessible queries in two locales.
- [ ] Batch B covers formatting and counts, including `components/calendar/src/CalendarImpl.tsx`, schedule, charts and file manager. Replace fixed formatting locales with explicit prop then active locale, preserving existing date/time semantics. Test locale changes, plural counts and server/client agreement.
- [ ] Batch C covers dense interfaces including ChatClient, ScheduleEventModal, FileManager, incident, GraphQL docs and every remaining inventory entry. Check native and Tailwind variants, helper-generated text, empty/error states and labels hidden behind interactions. Run inventory again and require zero unresolved candidates and zero temporary exemptions.
- [ ] Register a locale selector in `apps/storybook/.storybook/preview.tsx` and wrap stories in `apps/storybook/.storybook/preview-decorators.tsx` with English, a translated fixture and expanded pseudo-localized text. Render representative stories including constrained widths, open menus, dialogs and RTL direction supplied by the host. Check clipping, focus and accessible names. If local rendering fails, run `pnpm build-storybook` and record browser verification as outstanding.
- [ ] Document package exports and examples in `docs/packages/{i18n,index,vite,nextjs,cli}.md`, `docs/configuration.md`, package READMEs and shared `skills/cyclone-ui-setup/SKILL.md`. Document catalog ownership, fallback, migration, CI and rollback. Create `.github/workflows/i18n.yml` for pull requests with read-only permissions, a frozen install, the strict repository check and the package, CLI and registry tests. Use Node 22 or newer.
- [ ] Run `pnpm nx run i18n:check`, `pnpm nx affected -t test build` against the full change base, all consumer fixtures and `git diff --check`. Publish the compatible runtime before dependent CLI and registry releases. Smoke-test the published dependency range in a clean install. If a batch regresses, revert its component references first, retain prior descriptors for installed consumers and preserve app catalogs.

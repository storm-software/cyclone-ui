# Static initial rendering implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show non-looping icons and ordinary screen content in their final visual state on first paint, eliminating decorative startup work while retaining feedback during use.

**Architecture:** Make the decision at the component that owns the animation. Treat the first render of each mounted instance as initial, including navigation, streamed content and recycled rows that remount. A persistent parent that opens a menu or inserts feedback after interaction owns that transition.

**Tech stack:** React, Tamagui v3, React Native SVG, Motion, Vitest and Storybook.

**Spec:** The request for default-off initial animations on icon-heavy screens. The following behavior is proposed.

## Global constraints

- No screen timer, hydration flag, per-icon wake-up render or delayed batch of animations. Server markup and the first client render must agree.
- When `animated` is omitted, start playback on mount if the icon has exactly one available variant and it is `loop` or `filled-loop`, or if the caller passes either looping name as `variant`. Otherwise render the final frame. Apply this rule on remount too. Later changes of resolved variant still animate.
- Check the requested variant before fallback. A requested loop enables playback even if the available artwork only draws once. An implicit fallback to a loop on a multi-variant icon does not enable initial playback.
- Explicit `animated={true}` restores drawing and repeats. Explicit `false` always freezes, including both loop variants. Reduced motion overrides playback. Forward omitted props unchanged through wrappers.
- Keep hover, focus, press, color transitions, exits and user-triggered state changes. Leave generated icons, tokens and external dependencies untouched.

## Review focus

1. Gallery passes each variant explicitly, so both loop variants should play unless disabled.
2. Final SVGs must retain masks, mirroring and complete strokes through hydration.
3. A themed status icon can animate both its wrapper and its artwork.
4. An already checked control should appear checked immediately and still animate after a toggle.
5. A pending operation needs recognizable feedback even with reduced motion.

---

### Task 1 — Establish the load-time baseline

- [ ] In `components/icons/src/Icons.stories.tsx`, remove the inherited `animated: true` from default and Gallery coverage. Set it explicitly on playback demos. Add a fixed 500-icon story with stable keys, repeated Bell and Heart icons, and an otherwise identical forced-playback control. Keep Gallery for the full variant mix with a separate `animated={false}` comparison. Include bare Loading and CoffeeHalfEmpty in a small default-playback story.
- [ ] Run `devenv shell -- pnpm nx run storybook:serve`. Open each story directly in the preview iframe. Capture five fresh loads per case with the same browser, viewport, CPU throttle, warmed asset cache and build mode. Record the icon count and median time from mount start to first complete grid paint using trace screenshots. Also record main-thread work and long tasks over the first two seconds.
- [ ] Attribute frame callbacks to `useAnimationTime` in the trace. Record the baseline before changing runtime code. Separate SVG creation and module loading costs from playback. Commit the reproducible stories.

### Task 2 — Skip decorative draws and preserve loop defaults

- [ ] Add `components/icons/src/create-icon.spec.tsx` with a controlled frame clock and mocked accessibility checks. Test every row below with omitted `animated`, then repeat with true, false and reduced motion.

| Icon and requested variant | Expected initial playback with omitted `animated` |
| --- | --- |
| Bell with omitted, regular, bold or filled | Static |
| Loading, LoadingAlt or WeatherCloudy with no variant | Play the sole loop |
| CoffeeHalfEmpty with no variant | Play the sole filled-loop |
| Bell or StarPulsating with explicit loop or filled-loop | Play the requested loop |
| StarPulsating with no variant | Static because both variants exist |
| Heart with explicit loop or filled-loop | Play available fallback once |

- [ ] Assert zero scheduled frames, zero duration scans and zero preference queries for static mounts. Compare server and hydrated output to the explicit static case, including two masked icons with distinct IDs and a mirrored icon.
- [ ] Run `devenv shell -- pnpm exec vitest run --config components/icons/vitest.config.mts`. Confirm the current default and forced-loop cases fail. Use a DOM test environment for hydration or verify hydration in the web fixture if unavailable.
- [ ] In `components/icons/src/create-icon.tsx`, remove the true default and forced loop override. Compute `soleLoop` once in the factory from the available variant names. Set `requestedLoop` when the incoming variant equals `"loop"` or `"filled-loop"`. Track resolved variant changes for icons with multiple variants above the keyed body. Resolve playback as `animated ?? (soleLoop || requestedLoop || hasChangedVariant)`, where the flag stays true after the first actual variant change. Use no change tracking for single-variant icons. Equal resolved variants keep the same key. Reevaluate playback when the requested variant changes even if the resolved artwork stays the same, such as StarPulsating switching from omitted to explicit loop and back. Split static rendering from the playing body so only playback mounts the clock. Reuse `renderElements(elements, Infinity, idPrefix)` and the existing ID scoping. Keep `animate.ts` final-frame semantics.
- [ ] Test A → B → A, unrelated rerenders, false → true → false, unmount and reduced motion. Ensure opt-in starts once, stops cleanly and respects reduced motion before scheduling frames. In `components/icons/src/{DeviceIcon,FileIcon,FileExtensionIcon}.tsx`, remove the `animated = false` defaults so omission reaches the factory. Test each wrapper with ordinary, requested loop, requested filled-loop and explicit false cases.
- [ ] Audit `rg -n '<Loading\b|variant="(filled-)?loop"|\banimated\b' components -g '*.tsx' -g '!*.stories.*'` plus aliases and icon maps. Verify automatic playback without redundant animated props for active Uploading in attachment/file, AudioLines in prompt-input, typing dots in chat-client and active Loading consumers. Loading has only a loop variant, so include bare uses in task, run-log, terminal and other status maps. Verify fallback artwork and pending-to-complete transitions. Keep idle rows static and preserve accessible status text. Leave the ActivityIndicator in `components/spinner/src/Spinner.tsx` intact.
- [ ] Rerun the icons suite and affected consumer tests. Require zero playback callbacks for the fixed default grid. In Gallery verify that only eligible loops run by default and explicit false stops all of them. Commit the factory, wrappers and tests together.

### Task 3 — Cover wrappers, custom vectors and component entrances

- [ ] Add initial versus subsequent state tests in `components/icons/src/ThemeableIcon.spec.tsx` and the corresponding component suites. Cover nested ThemedIcon, a completed CheckCircle, checked Checkbox, populated Field, visible Alert and an initially open dialog. Confirm which animate today with Storybook traces.
- [ ] In `components/icons/src/ThemeableIcon.tsx`, remove default frame entrance opacity and scale while retaining exits. Offer `animateOnMount?: boolean` defaulting to false for wrapper entrance, consumed once on the outer frame. Keep child SVG playback independent. In `components/icons/src/vectors/`, inspect each Motion import, particularly the five status circles. Initialize values from current props and skip initial playback unless requested. Verify incomplete → complete, toggle and reverse transitions still work.
- [ ] Inventory `rg -n 'enterStyle|\benter:|AnimatePresence|motion/react|requestAnimationFrame|@keyframes' components -g '!*.stories.*' -g '!*.spec.*'`. Classify each match as decorative entrance, interaction, ongoing feedback or unrelated work. Include illustrations and CSS. Start with `components/{checkbox,field,input,alert}/src/` and check overlay, dialog, sheet, popover and tooltip separately.
- [ ] At persistent [Tamagui AnimatePresence](https://github.com/tamagui/tamagui/blob/main/code/tamagui.dev/data/docs/core/animate-presence.mdx) boundaries use `initial={false}` by default. For direct enter styles move the entrance decision to the owner of the state change. Expose `animateOnMount` on owners losing an intentional entrance and consume it before prop forwarding. Keep interaction-only entrances where the boundary itself mounts on demand.
- [ ] Run `devenv shell -- pnpm nx run-many -t test -p icons checkbox field input alert` and extend the project list to all changed owners. Verify toggle, validation, open, dismiss and reopen in Storybook, including reduced motion. Commit each tested group independently.

### Task 4 — Verify performance and document migration

- [ ] Repeat Task 1 on the same setup. Report before/after medians, ranges and frame counts. Require complete static artwork on first paint, zero default playback in the ordinary grid, expected loop activity measured separately and no delayed burst. If timing differences fall within run-to-run variation, extend the sample and profile SVG construction before claiming a speedup.
- [ ] Check the same stories on Android using `apps/storybook-native/README.md`. Record platform results separately. If web rendering is unavailable run `devenv shell -- pnpm build-storybook` and mark visual and performance verification outstanding.
- [ ] Update `components/icons/src/types.ts`, `components/icons/README.md`, `components/icons/package.json`, affected component docs and release notes. Show `<Bell />`, `<Bell animated />`, `<Loading />`, `<CoffeeHalfEmpty />`, `<Bell variant="loop" />`, `<Bell variant="filled-loop" />` and `<Loading animated={false} />`. Document the two automatic playback rules and explicit opt-out. Commit documentation with the measured results.

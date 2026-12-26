# Cyclone UI Storybook (native)

An Expo app that runs [Storybook for React Native](https://github.com/storybookjs/react-native) on a phone or emulator, so you can check how each component in [`components/`](../../components) renders on mobile. It loads the same `*.stories.tsx` files as the web Storybook ([`apps/storybook`](../storybook)) and bundles the component sources directly, so you don't need to build anything first.

## Run it on the Android emulator

The Android SDK, emulator and JDK 17 come from the devenv `mobile` profile ([`devenv.nix`](../../devenv.nix)). Run everything inside that shell:

```bash
devenv --profile mobile shell

storybook-avd        # once: creates the "cyclone" emulator (API 36, x86_64, KVM)
storybook-emulator & # boots it (wait for the home screen)

pnpm nx run storybook-native:android
```

`android` starts Metro and opens the app in **Expo Go**, installing Expo Go on the emulator the first time. The first bundle takes several minutes because it covers every story; reloads after that are quick.

On a physical device, install Expo Go and scan the QR code that `pnpm nx run storybook-native:start` prints.

| Target                         | What it does                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| `storybook-native:start`       | Starts Metro only                                                                           |
| `storybook-native:android`     | Starts Metro and opens the app on the running emulator or device in Expo Go                 |
| `storybook-native:run-android` | Builds and installs a native dev build with Gradle (uses the profile's build tools and NDK) |
| `storybook-native:export`      | Bundles for Android without a device. Use it as a quick check that every story bundles      |

## Light and dark mode

Stories follow the device's color scheme. To switch it on the emulator:

```bash
adb shell cmd uimode night yes # dark
adb shell cmd uimode night no  # light
```

## Stories that fail to load

Storybook loads every story file at startup. When a component throws on import (for example, it touches a DOM API at module scope), it doesn't take down the whole app: that story file shows up under **Native load errors** in the sidebar with its stack trace, and Metro logs `[storybook-native] <package>/<story> failed to load`. Fix these in the component, usually with a `.native.tsx` sibling (see `components/number-text/src/NumberText.native.tsx`).

Stories that load but fail while rendering show the error in the story itself, like they would on web.

To open one story directly, for example to screenshot it from a script:

```bash
adb shell "am start -a android.intent.action.VIEW -d 'exp://127.0.0.1:8081/--/?STORYBOOK_STORY_ID=containers-dialog--base' host.exp.exponent"
```

If the app keeps showing old code (usually after a `pnpm install`), restart Metro.

## Components that only work on the web

These draw with browser-only libraries. In a native app they show a short "only on the web" message instead: the Recharts charts, `TradingViewChart`, `Workflow` and its parts, and `FileViewer`.

Others work with less than on the web:

- `RichTextEditor` edits plain text. It takes and reports the same HTML, with a paragraph per line, but editing the text drops its formatting.
- `EmailClient` shows an email's text and links, without its images, styles and layout, and a reply's quoted email shows under the editor.
- The panels of `EmailClient` and `ChatClient` have no resize handles.
- `Chat` opens at the end and follows it, instead of scrolling each new turn near the top.
- In `PromptInput`, and everything built on it, return adds a line and the button sends.
- Cards of `KanbanBoard` don't drag. Open one and pick a lane under **Move to**.
- Files are picked with the system's file picker; there is no drag and drop or pasting.

## How it works

- [`metro.config.js`](./metro.config.js) resolves `@cyclone-ui/*` to `src` (the same as the web Storybook), forces one copy of React, React Native and Tamagui, and replaces Node built-ins with empty modules when web-only code imports them.
- [`transformer.js`](./transformer.js) rewrites `oklch()` colors to sRGB, which React Native accepts, and wraps the generated story loader with [`safeContext`](./.rnstorybook/safe-context.tsx).
- [`.rnstorybook/preview.tsx`](./.rnstorybook/preview.tsx) wraps each story in the Cyclone `ThemeProvider`, the same as the web Storybook's decorator.
- Versions follow Expo SDK 58. They're pinned in the `mobile` catalog in [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml), separately from the React Native version the component packages use for web.

Fonts aren't loaded yet, so text renders in the system font instead of Storm Sans.

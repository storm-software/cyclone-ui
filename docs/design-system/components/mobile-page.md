---
title: Mobile Page
description: A phone screen with a header (Back button, icon, title, actions), the content, and an optional footer. The header and footer use the floating color, and blocks inside the page make their own top bar its header.
documentType: reference
tags: [component, layout, page, mobile, header, navigation]
component:
  name: mobile-page
  package: "@cyclone-ui/mobile-page"
  stories:
    - title: Containers/MobilePage
      file: components/mobile-page/src/MobilePage.stories.tsx
---

# Mobile Page

`MobilePage` is one screen of a phone app. It is a compound component: a `Header` with a Back button, an `Icon`, a `Title` and `Actions`, then the `Content`, and an optional `Footer`. The header and the footer use the `floating` color, which also covers the status bar and the bottom safe area.

It replaces the header your navigator draws, so hide that one (`headerShown: false` in Expo Router or React Navigation).

A block such as [Notifications](./notifications.md), [Email Client](./email-client.md), [Chat Client](./chat-client.md) or [Agent Threads](./agent-threads.md) already has a top bar. Put directly in a `MobilePage`, the block makes that bar the page's header, so the screen has one header and not two.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add mobile-page
pnpm install
```

- **Files:** `MobilePage.tsx`. The CLI writes it to `<path>/mobile-page/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Icons](../icons/index.md), and [Scroll View](./scroll-view.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tamagui/web`.

## Import

```tsx
import { MobilePage } from "@cyclone-ui/mobile-page"
```

## Usage

A screen with its own header and a footer. On native, pass the safe area from `react-native-safe-area-context`:

```tsx
import { Button } from "@cyclone-ui/button"
import { Account } from "@cyclone-ui/icons"
import { MobilePage } from "@cyclone-ui/mobile-page"
import { useSafeAreaInsets } from "react-native-safe-area-context"

export function AccountScreen({ onBack }: { onBack: () => void }) {
  return (
    <MobilePage onBack={onBack} insets={useSafeAreaInsets()}>
      <MobilePage.Header>
        <MobilePage.Icon>
          <Account variant="filled" />
        </MobilePage.Icon>
        <MobilePage.Title>Account</MobilePage.Title>
      </MobilePage.Header>
      <MobilePage.Content scroll>{/* The screen. */}</MobilePage.Content>
      <MobilePage.Footer>
        <Button variant="primary">
          <Button.Text>Save</Button.Text>
        </Button>
      </MobilePage.Footer>
    </MobilePage>
  )
}
```

A block brings its own header, so the page needs none:

```tsx
<MobilePage onBack={onBack} insets={insets}>
  <Notifications flex={1} fullScreen notifications={items} />
</MobilePage>
```

## Anatomy

```text
MobilePage
├── (status bar area, in the header's color)
├── MobilePage.Header
│   ├── MobilePage.BackButton   added for you when the page has onBack
│   ├── MobilePage.Icon
│   ├── MobilePage.Title
│   └── MobilePage.Actions
├── MobilePage.Content
├── MobilePage.Footer           optional
└── (bottom safe area, in the footer's color when there is one)
```

## Examples

The examples are the stories in [`MobilePage.stories.tsx`](../../../components/mobile-page/src/MobilePage.stories.tsx).

| Stories       | What they show                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Default`     | A header with an icon, a title and two actions, scrolling content, and a footer. The play function presses Back and checks `onBack`. |
| `WithoutBack` | No `onBack`, such as on the app's first screen: the header starts with the icon.                                                     |
| `SafeArea`    | `insets`: the header's color runs up under the status bar and the footer's down over the home indicator.                             |

The blocks have an `InMobilePage` story each: `Blocks/Notifications`, `Blocks/EmailClient`, `Blocks/ChatClient` and `Blocks/AgentThreads`.

## Props

### `MobilePage`

`MobilePageProps` is the `View` props plus the props below. The page fills its parent (`flex: 1`).

| Prop     | Type                                | Default | Description                                                                                                                    |
| -------- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `onBack` | `() => void`                        | —       | Shows a Back button at the start of the header. Leave it out on a screen with nothing to go back to.                           |
| `insets` | `{ top?: number; bottom?: number }` | —       | The safe area in pixels, such as from `useSafeAreaInsets()`. On the web it defaults to the browser's `env(safe-area-inset-*)`. |

### `MobilePage.Header`

A `<header>` row on the `floating` color over a hairline. It renders `MobilePage.BackButton` first, then its children. It takes the `View` props.

### `MobilePage.BackButton`

The page's Back button: a ghost [Button](./button.md) with the label "Back". It renders nothing when there is no `onPress` and no page with `onBack`, so a bar can always put it first. It takes the `Button` props; `onPress` overrides the page's `onBack`.

### `MobilePage.Icon`

Draws its child, a Cyclone [icon](../icons/index.md), at 24px in the `emphasis` color. It is hidden from screen readers, which read the title.

### `MobilePage.Title`

The page's name as an `<h1>` on one line. It fills the header's free space and takes the [Body Text](./body-text.md) props.

### `MobilePage.Actions`

A row for buttons at the end of the header.

### `MobilePage.Content`

A `<main>` that fills the page between the header and the footer.

| Prop     | Type      | Default | Description                                                                                                                                     |
| -------- | --------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `scroll` | `boolean` | `false` | Scrolls the content, with padding around it and a gap between its children. Leave it off for a block that fills the page and scrolls by itself. |

### `MobilePage.Footer`

A `<footer>` column on the `floating` color under a hairline, such as for the page's main action. While a page has one, the bottom safe area takes its color.

## Behavior

### A block as the page's header

`useMobilePage()` returns the page a component is in, or `null`. The blocks use it for two things: their top bar takes the `floating` color, and it starts with `MobilePage.BackButton`.

Inside `MobilePage.Content` the hook returns `null`: the page's own `Header` is above the content and already has the Back button, so a block there keeps its usual bar.

To do the same in your own component:

```tsx
import { MobilePage, useMobilePage } from "@cyclone-ui/mobile-page"

function Toolbar({ children }: { children: ReactNode }) {
  const page = useMobilePage()

  return (
    <View flexDirection="row" backgroundColor={page ? "floating" : "canvas"}>
      <MobilePage.BackButton />
      {children}
    </View>
  )
}
```

### Safe areas

The component doesn't depend on a safe-area library. Pass `insets` on native. Without them the page draws no strips there, and on the web it uses `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.

## Accessibility

- The header, content and footer are `<header>`, `<main>` and `<footer>` landmarks on the web.
- The Back button's accessible name is "Back".
- The title is the page's `<h1>`. A block that is the page's header keeps its own heading.

## Hooks and utilities

| Export                                                                                                                                        | Description                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `useMobilePage()`                                                                                                                             | Returns `{ onBack, setHasFooter }` inside a `MobilePage`, and `null` outside one or inside its `Content`. |
| `MobilePageHeader`, `MobilePageBackButton`, `MobilePageIcon`, `MobilePageTitle`, `MobilePageActions`, `MobilePageContent`, `MobilePageFooter` | The parts as named exports, for React Server Components, which cannot use `MobilePage.Title`.             |

## Related

- [Page](./page.md), the shell of a desktop application page
- [Notifications](./notifications.md), [Email Client](./email-client.md), [Chat Client](./chat-client.md) and [Agent Threads](./agent-threads.md), which become the page's header
- [Scroll View](./scroll-view.md)

## Source

- [`components/mobile-page/src/MobilePage.tsx`](../../../components/mobile-page/src/MobilePage.tsx)
- [`components/mobile-page/src/MobilePage.stories.tsx`](../../../components/mobile-page/src/MobilePage.stories.tsx) (title: `Containers/MobilePage`)

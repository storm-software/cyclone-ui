---
title: OAuth Consent
description: An OAuth consent screen that asks the user to let an app access their account, with a workspace picker, the permissions asked for, and Cancel and Authorize buttons.
documentType: reference
tags: [component, oauth, consent, authorization, integrations, block]
component:
  name: oauth-consent
  package: "@cyclone-ui/oauth-consent"
  stories:
    - title: Blocks/OAuthConsent
      file: components/oauth-consent/src/OAuthConsent.stories.tsx
---

# OAuth Consent

`OAuthConsent` is the screen a user sees when a third-party app asks to connect to their account. It shows the app's and the provider's logos, a heading such as "Northwind wants access to your Halcyon workspace", and the permissions (scopes) the app asks for. A menu picks the workspace to connect, and an optional note reassures the user about what the app can't do. Under the buttons, a line says where the user goes next.

Authorize calls `onAuthorize`. While the promise it returns is pending, the button shows a spinner and is disabled. When the promise resolves, the screen changes to "Northwind is connected". When it rejects, the button shows Try again.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add oauth-consent
pnpm install
```

- **Files:** `OAuthConsent.tsx`. The CLI writes it to `<path>/oauth-consent/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Avatar](./avatar.md), [Body Text](./body-text.md), [Button](./button.md), [Context Menu](./context-menu.md), [Icons](../icons/index.md), and [Submit Button](./submit-button.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tamagui/use-controllable-state`.

## Import

```tsx
import { OAuthConsent } from "@cyclone-ui/oauth-consent";
```

## Usage

```tsx
<OAuthConsent
  app={{ name: "Northwind", logo: "/logos/northwind.svg" }}
  provider={{ name: "Halcyon" }}
  workspaces={[
    { id: "halcyon", name: "Halcyon", role: "Owner", description: "24 seats" },
    { id: "personal", name: "Personal", role: "Owner", description: "1 seat" }
  ]}
  scopes={[
    { title: "Read your profile", description: "Name, email address and avatar." },
    { title: "Trigger deploys", description: "Start a deploy on your behalf and read its result." }
  ]}
  note="Northwind never receives your password, and cannot read billing details or delete projects."
  redirectTo="northwind.dev"
  onAuthorize={async workspace => {
    const { redirectUrl } = await grantAccess({ workspace });
    window.location.assign(redirectUrl);
  }}
  onCancel={() => window.history.back()}
/>
```

Without `workspaces`, the picker is hidden and the heading asks for access to the user's account instead of a workspace. The picked workspace is uncontrolled by default; pass `workspace` and `onWorkspaceChange` to control it.

A logo without an image shows the name's initials in a color picked from the name.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Logos | Two square [Avatars](./avatar.md) joined by three dots | The app and the provider. |
| Heading | An `<h2>` and a line under it | Names the app and what it asks for. |
| Workspace picker | A "Workspace" label and a button that opens a [Context Menu](./context-menu.md) | Shows the picked workspace's logo, name, and role. Each menu item shows a workspace's name and `description`, and the picked one has a check mark. |
| Scopes | A `<ul>` named "Northwind will be able to" | One item per scope, with a check, its title, and its description. |
| Note | A shield and a line of text | Shown when `note` is set. |
| Buttons | An outlined Cancel [Button](./button.md) and an Authorize [Submit Button](./submit-button.md) | Side by side, or stacked with Authorize first on small screens. |
| Redirect | A lock and "Redirects to …" | Shown when `redirectTo` is set. |
| Connected view | A check, "Northwind is connected", and a Back to review button | Replaces the screen once `onAuthorize` resolves. |

## Accessibility

- The workspace picker's name includes the picked workspace, for example "Workspace: Halcyon", and the "Workspace" label describes it.
- The scopes are a list, so screen readers announce how many permissions the app asks for.
- Authorize sets `aria-busy` while `onAuthorize` is pending.
- The connected view has `role="status"`, so screen readers announce it.

## Examples

The examples are the stories in [`OAuthConsent.stories.tsx`](../../../components/oauth-consent/src/OAuthConsent.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Three workspaces and three scopes. The play function picks another workspace, presses Cancel, then Authorize, checks the busy state and the connected view, and goes back to the review. |
| `Failure` | `onAuthorize` rejects, and the button shows Try again. |
| `Account` | No workspaces: the heading asks for access to the account, and the picker is hidden. |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border, rounded corners and max width. |

## Props

`OAuthConsent` accepts the `View` props, such as `width` and `maxWidth` (440px by default), and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `app` | `OAuthConsentParty` | Required | The app asking for access. |
| `provider` | `OAuthConsentParty` | Required | The service whose account the app connects to. |
| `scopes` | `OAuthConsentScope[]` | Required | The permissions the app asks for. |
| `workspaces` | `OAuthConsentWorkspace[]` | `[]` | The workspaces the user can connect. |
| `workspace` | `string` | None | The picked workspace's `id`. Setting it makes the picker controlled. |
| `defaultWorkspace` | `string` | The first workspace | The workspace picked first when uncontrolled. |
| `onWorkspaceChange` | `(id: string) => void` | None | Called with a workspace's `id` when it is picked. |
| `note` | `ReactNode` | None | A line of reassurance by a shield. |
| `redirectTo` | `string` | None | Where the user goes next, such as `northwind.dev`. |
| `onAuthorize` | `(workspace?: string) => void \| Promise<void>` | None | Called with the picked workspace's `id` on Authorize. |
| `onCancel` | `() => void` | None | Called on Cancel. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge, without the outer border, rounded corners and max width. |

### Types

| Type | Fields |
| --- | --- |
| `OAuthConsentParty` | `name` (required) and `logo`, an image URL. |
| `OAuthConsentWorkspace` | `id` and `name` (required), `logo`, `role` (shown in the picker), and `description` (shown in the menu, such as `24 seats`). |
| `OAuthConsentScope` | `title` (required) and `description`. |

## Related

- [Avatar](./avatar.md) for the logos.
- [Submit Button](./submit-button.md) for the Authorize button's states.
- [Model Selector](./model-selector.md) for another menu that picks one option.

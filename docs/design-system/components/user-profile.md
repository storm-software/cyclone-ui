---
title: User Profile
description: A profile card for a person, with a cover image, an avatar, follower counts and actions, their name and job title, and About, Location, Social accounts, Skills, and Experience sections, with optional tabs beside Profile.
documentType: reference
tags: [component, profile, user, account, social, block]
component:
  name: user-profile
  package: "@cyclone-ui/user-profile"
  stories:
    - title: Blocks/UserProfile
      file: components/user-profile/src/UserProfile.stories.tsx
---

# User Profile

`UserProfile` is a card that shows who a person is. A cover image runs across the top, with an optional message button in its corner, and a large avatar overlaps its lower edge. Beside the avatar are counts such as followers and following, and any controls passed as `actions`, such as Follow and Hire me buttons. Under them are the person's name with a `jobTitle` badge, a headline, and a line with their `@username` and when they joined.

The body has a section for each detail that is set: About, Location, Social accounts, Skills, and Experience. Skills shows the first four (`maxSkills`) and a `+N` button that shows the rest. Each Experience item shows the role, the company and location, and its dates and tenure, such as `Jan 2022 to present · 4 yrs 11 mos`. With `tabs`, the sections sit under a Profile tab and each tab's `content` sits under its own tab.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add user-profile
pnpm install
```

- **Files:** `UserProfile.tsx` and `utils.ts`. The CLI writes them to `<path>/user-profile/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Avatar](./avatar.md), [Body Text](./body-text.md), [Button](./button.md), [Heading Text](./heading-text.md), [Icons](../icons/index.md), [Tabs](./tabs.md), and [Tag](./tag.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tamagui/image`.

## Import

```tsx
import { UserProfile } from "@cyclone-ui/user-profile";
```

## Usage

```tsx
import { Button } from "@cyclone-ui/button";
import { Github, Linkedin } from "@cyclone-ui/icons";

<UserProfile
  name="Alex Rivera"
  avatar="/avatars/alex.jpg"
  cover="/covers/alex.jpg"
  jobTitle="Full Stack Developer"
  headline="I specialize in React, Node.js, and building scalable web applications."
  username="alexrivera"
  joined={new Date(2020, 0)}
  stats={[
    { label: "Followers", value: 12099 },
    { label: "Following", value: 378 }
  ]}
  actions={
    <Button variant="primary" rounded={true} onPress={follow}>
      <Button.Text>Follow</Button.Text>
    </Button>
  }
  onMessage={openChat}
  about="I build fast, accessible web apps."
  location="San Francisco, CA"
  socials={[
    { network: "GitHub", href: "https://github.com/alexrivera", icon: Github },
    { network: "LinkedIn", href: "https://linkedin.com/in/alexrivera", icon: Linkedin }
  ]}
  skills={["React", "TypeScript", "Node.js", "PostgreSQL", "GraphQL"]}
  experience={[
    { title: "Senior Full Stack Developer", company: "TechCorp", location: "Remote", start: new Date(2022, 0) }
  ]}
  tabs={[{ value: "posts", label: "Posts", content: <Posts /> }]}
/>
```

Every prop but `name` is optional, and each part shows only when its prop is set. Without `tabs`, the sections show without a tab list. An avatar or company logo without an image shows initials in a color picked from the name.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Cover | An image, or a plain band without `cover` | The top of the card. With `onMessage`, a "Send a message" button sits in its top right corner. |
| Avatar | A large circular [Avatar](./avatar.md) with a ring in the card's color | Overlaps the cover's lower edge. |
| Stats | A `<dl>` of counts with their labels | Numbers get thousands separators, such as `12,099`. |
| Actions | The `actions` nodes in a row | Wraps under the stats on narrow cards. |
| Name | An `<h2>` and a [Tag](./tag.md) with `jobTitle` | Who the person is. |
| Headline and handle | A line of text, then `@username · Joined Jan 2020` | |
| Tabs | [Tabs](./tabs.md) named "Profile sections", underlined | Shown with `tabs`: Profile first, then each tab. |
| Sections | A `<section>` per detail, named by its `<h3>` | About, Location, Social accounts, Skills, and Experience. Location and Social accounts sit side by side, and stack on small screens. |
| Social accounts | A round icon link per account, opening in a new tab | Each link's name and tooltip are the `network`. |
| Skills | A `<ul>` of pills and a `+N` button | The button shows the rest, then Show less. |
| Experience | A `<ul>` of roles with a square logo | Each shows the title, company and location, and dates with the tenure. |

## Accessibility

- Each section is a region named by its heading, such as "Skills", so screen reader users can jump between them.
- The stats are a description list, so each count is read with its label.
- The `+N` skills button is named "Show 3 more skills" and sets `aria-expanded`.
- The message and social buttons are icon-only, so each has an `aria-label` and a tooltip.
- The cover image is decorative and has an empty `alt`.
- Give icon-only `actions` an `aria-label`, such as "Add to favorites".

## Examples

The examples are the stories in [`UserProfile.stories.tsx`](../../../components/user-profile/src/UserProfile.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | A full profile with Follow, Hire me, and favorite actions, and Posts, Comments, and Images tabs. The play function sends a message, follows, shows the hidden skills, checks the experience dates, and switches tabs. |
| `Minimal` | Only a name, headline, handle, About, Location, and two skills: no cover image, actions, or tabs. |
| `FullScreen` | `fullScreen`: edge to edge, with the cover running to the edges. |

## Props

`UserProfile` accepts the `View` props, such as `width` and `maxWidth` (720px by default), and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | Required | The person's name. |
| `avatar` | `string` | None | The avatar's image URL. |
| `cover` | `string` | None | The cover image's URL. |
| `jobTitle` | `string` | None | A badge by the name, such as `Full Stack Developer`. |
| `headline` | `string` | None | A line under the name. |
| `username` | `string` | None | Shown as `@username`. |
| `joined` | `Date` | None | Shown as `Joined Jan 2020`. |
| `stats` | `UserProfileStat[]` | None | Counts beside the avatar, such as followers. |
| `actions` | `ReactNode` | None | Controls after the stats, such as Follow and Hire me buttons. |
| `onMessage` | `() => void` | None | Shows a message button on the cover that calls it. |
| `about` | `ReactNode` | None | The About section's text. |
| `location` | `string` | None | The Location section's text. |
| `socials` | `UserProfileSocial[]` | None | Links to the person's accounts on other sites. |
| `skills` | `string[]` | `[]` | The Skills section's pills. |
| `maxSkills` | `number` | `4` | How many skills show before the `+N` button. |
| `experience` | `UserProfileExperience[]` | None | The roles in the Experience section, newest first. |
| `tabs` | `UserProfileTab[]` | None | Tabs after Profile. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge, without the outer border, rounded corners and max width; the cover runs to the edges. |

### Types

| Type | Fields |
| --- | --- |
| `UserProfileStat` | `label` and `value` (required). A number `value` gets thousands separators. |
| `UserProfileSocial` | `network`, such as `LinkedIn`, `href`, and `icon`, an icon component from [Icons](../icons/index.md) (all required). |
| `UserProfileExperience` | `title`, `company`, and `start` (required), `location`, `logo`, an image URL, and `end`. Without `end`, the role reads `present` and its tenure runs to today. |
| `UserProfileTab` | `value`, `label`, and `content` (all required). |

The package also exports `formatMonthYear(date)`, which returns `Jan 2020`, and `formatTenure(start, end)`, which returns the whole months between them, such as `4 yrs 11 mos`.

## Related

- [Avatar](./avatar.md) for the avatar and company logos, and its details card for a smaller hover card about a person.
- [Tabs](./tabs.md) for the tab list.
- [Tag](./tag.md) for the job title and skill pills.

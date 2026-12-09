---
title: Avatar
description: Reference for the Avatar component, an image of a person at a fixed size with an initials or icon fallback, a status dot, an optional hover card of details about the person, and an optional crop-and-upload flow, and an AvatarGroup that overlaps several avatars.
documentType: reference
tags: [component, display, avatar, image, upload, hover-card]
component:
  name: avatar
  package: "@cyclone-ui/avatar"
  stories:
    - title: Display/Avatar
      file: components/avatar/src/Avatar.stories.tsx
---

# Avatar

`Avatar` shows an image of a person or an account at a fixed size. It is round, or has rounded corners. While the image loads, or when it is missing or fails, it shows the initials of `name` or a person icon.

Use it to identify a person next to their content, for example in a comment, a list row, or an account menu. Set `status` to show a presence dot. Set `details` to show a card about the person when the avatar is hovered: a status message, the username, a bio, facts such as the teams they belong to, and an action such as Follow. Set `editable` to let the user upload a new, cropped image. To show a count or a dot on a different element, use [Badge](./badge.md). To let the user attach files to a form, use [File Picker](./file-picker.md).

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add avatar
pnpm install
```

- **Files:** `Avatar.tsx`, `AvatarCropModal.tsx`, `AvatarDetailsCard.tsx`, and `utilities.ts`. The CLI writes them to `<path>/avatar/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Badge](./badge.md), [Body Text](./body-text.md), [Button](./button.md), [Container](./container.md), [Dialog](./dialog.md), [Heading Text](./heading-text.md), [Icons](../icons/index.md), [Modal](./modal.md), [Overlay](./overlay.md), [Popover](./popover.md), [Ripple Animation](./ripple-animation.md), [Scroll View](./scroll-view.md), [Sheet](./sheet.md), [Slider](./slider.md), [Spinner](./spinner.md), and [Tooltip](./tooltip.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/avatar`, `@tamagui/core`, and `@tamagui/popper`.

## Import

```tsx
import type { AvatarDetails } from "@cyclone-ui/avatar"
import { Avatar, AvatarGroup } from "@cyclone-ui/avatar"
```

## Usage

```tsx
<Avatar src={user.photoUrl} name="Ada Lovelace" />

<Avatar
  src={user.photoUrl}
  name="Ada Lovelace"
  size="xs"
  showName={true}
  description="Mathematician"
  onClick={() => router.push(`/people/${user.id}`)}
/>

<Avatar name="Ada Lovelace" size="lg" status="success" statusLabel="Online" />

<Avatar src={src} name={name} size="2xl" editable={true} onUpload={uploadAvatar} />

<Avatar
  src={user.photoUrl}
  name="Ada Lovelace"
  size="sm"
  details={{
    statusEmoji: "🧮",
    statusMessage: "Annotating the Analytical Engine",
    username: "ada",
    description: "Mathematician and writer.",
    action: (
      <Button variant="outlined" size="sm" flexGrow={0}>
        <Button.Text>Follow</Button.Text>
      </Button>
    ),
    items: [
      { icon: MapMarker, label: "London, England" },
      { icon: OrganizationChart, label: <>Member of <Link href="/teams/notes">notes</Link></> }
    ]
  }}
/>

<AvatarGroup size="sm" max={4} spacing="sm" spacingOnHover="md">
  {team.map(person => (
    <Avatar key={person.id} src={person.photoUrl} name={person.name} />
  ))}
</AvatarGroup>
```

## Anatomy

```tsx
<Avatar />
```

| Part           | Renders                                                                                                                                                                                                                               | Purpose                                                                                                                                                                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Avatar`       | The `@tamagui/avatar` `Avatar` frame (a Tamagui `Square`)                                                                                                                                                                             | The frame. It sets the size and the shape. It does not clip, so the status dot can sit over its edge.                                                                                                                                                                                                  |
| Image layer    | `Avatar.Image` from `@tamagui/avatar`, an `<img>` on web with `alt` set to the name and status label                                                                                                                                  | Shows `src`, or the uploaded image while the upload runs. It is hidden when the image fails to load.                                                                                                                                                                                                   |
| Fallback layer | `Avatar.Fallback` from `@tamagui/avatar`. It has `role="img"` and an `aria-label` when there is a name, and `aria-hidden` when there is none.                                                                                         | Shows `fallback`, the initials in a [Body Text](./body-text.md) `<span>`, or an `Account` icon until the image loads.                                                                                                                                                                                  |
| Upload button  | A Tamagui `View` as `<button type="button">` with `aria-label="Upload image"`, and a hidden `<input type="file" accept="image/*">`. Only when `editable`.                                                                             | Covers the avatar and shows a camera icon on hover and keyboard focus. It opens the file dialog. It shows a [Spinner](./spinner.md) during an upload.                                                                                                                                                  |
| Crop modal     | A [Modal](./modal.md) with a crop area, a [Slider](./slider.md) for zoom, and [Button](./button.md) controls. Only when `editable`.                                                                                                   | Opens after the user picks a file. The user moves and zooms the image, then saves the cropped square.                                                                                                                                                                                                  |
| Status dot     | A [Badge](./badge.md) with `variant="dot"`, which is `aria-hidden`. Only when `status` is set.                                                                                                                                        | Shows the status color on the bottom-right edge. A CSS mask cuts a transparent ring around it out of the avatar layers.                                                                                                                                                                                |
| Name           | A row of the frame and a [Body Text](./body-text.md) name (with an `AiGenerate2Alt` icon for an `agent`) over an optional muted `description` line. Only when `showName` is set and there is a `name`. The other props go to the row. | Names the person beside the avatar at a matching size. With `onClick`, the name is a `<button type="button">` that turns `emphasis-hovered` on hover. With `details`, hovering or focusing the name opens the card too.                                                                                |
| Details card   | A hoverable [Popover](./popover.md) with an arrow. The `Avatar` frame becomes its trigger, a `<button type="button">`. Only when `details` is set and the avatar is not `editable`.                                                   | Shows, from top to bottom: the status row (`statusEmoji` and `statusMessage`, over a hairline border), an `xl` copy of the avatar with `action` at the top right, the `username` in bold and the `name`, the `description`, and the `items` as a list of icon and label rows. The card is 320 px wide. |

## Examples

The examples are the stories in [`Avatar.stories.tsx`](../../../components/avatar/src/Avatar.stories.tsx). The stories use a photo, the name "Ada Lovelace", and the `lg` size unless they set other values.

| Stories                       | What they show                                                                                                                                                                                                                                                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Base`                        | A round photo avatar.                                                                                                                                                                                                                                                                                                                       |
| `Initials`, `Icon`            | No `src`: the initials "AL". The play function finds the fallback by its role and name. With no `name` either, the person icon shows.                                                                                                                                                                                                       |
| `BrokenImage`                 | A `src` that fails to load. The fallback shows without the browser's broken-image icon.                                                                                                                                                                                                                                                     |
| `Sizes`, `Rounded`            | All six sizes with a photo and with initials, round and then with rounded corners (`circular={false}`).                                                                                                                                                                                                                                     |
| `Status`                      | The `success`, `warning`, `error`, and `default` status dots with the labels Online, Away, Busy, and Offline, at all six sizes and on editable avatars. A striped backdrop shows through the ring.                                                                                                                                          |
| `Group`                       | Groups of photos and initials with a `+3` count at the `xs` to `xl` sizes, a group with rounded corners, and a group on an elevated card with `ringColor="elevated"`. The play function checks that `md` avatars overlap by 8 px and that the rings do not add to the group's height.                                                       |
| `GroupMax`                    | Seven people with `max={4}`: three avatars and `+4`. The play function checks the count's name, "4 more", and that the fourth person is left out.                                                                                                                                                                                           |
| `GroupSpacing`                | The `sm`, `md`, and `lg` spacings. The play function checks overlaps of 15, 8, and 4 px.                                                                                                                                                                                                                                                    |
| `GroupSpacingOnHover`         | An `sm` group of `details` avatars that spreads to `lg` on hover. The play function hovers, unhovers, and tabs into it, and checks the overlaps.                                                                                                                                                                                            |
| `Details`                     | An `lg` avatar with an Online status and a full details card: a status message, the username "ada", a bio, a Follow button, and four items with icons and links. The play function hovers to open the card, then opens it with keyboard focus, presses `Enter` to move focus to Follow, and presses `Escape` to return focus to the avatar. |
| `WithName`                    | `showName` at every size, with a `description`, for an `agent`, and with `details` and `onClick`. The play function hovers the name to open the card and presses it to call `onClick`.                                                                                                                                                      |
| `DetailsMinimal`              | A small avatar with initials whose card has only the username and name.                                                                                                                                                                                                                                                                     |
| `Editable`, `EditableRounded` | A `2xl` editable avatar with a 1-second simulated upload. The play function uploads a 400 × 200 PNG, saves the default crop, and checks that `onUpload` gets a 200 × 200 image. `EditableRounded` has rounded corners and no photo.                                                                                                         |

## Props

`Avatar` also accepts the props of the `@tamagui/avatar` `Avatar` frame (except `size` and `children`).

| Prop          | Type                                                     | Default | Description                                                                                                                                                                                                                                                |
| ------------- | -------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`         | `string \| null`                                         | -       | The image URL. The fallback shows while it loads, and when it is missing or fails. A new `src` replaces the image of an earlier upload.                                                                                                                    |
| `name`        | `string`                                                 | -       | The name of the person. It is the alt text of the image, and the source of the initials (the first letters of the first and last words).                                                                                                                   |
| `size`        | `"2xs" \| "xs" \| "sm" \| "md" \| "lg" \| "xl" \| "2xl"` | `"md"`  | The size of the avatar. See [Sizes](#sizes).                                                                                                                                                                                                               |
| `circular`    | `boolean`                                                | `true`  | Makes the avatar, and its crop window, round. `false` gives rounded corners.                                                                                                                                                                               |
| `fallback`    | `ReactNode`                                              | -       | Replaces the default fallback (the initials, or a person icon).                                                                                                                                                                                            |
| `status`      | `BadgeColor`                                             | -       | Shows a status dot in this [Badge](./badge.md) color, such as `"success"` for online, on the bottom-right edge.                                                                                                                                            |
| `statusLabel` | `string`                                                 | -       | Describes the status to screen readers, such as `"Online"`. The dot itself is hidden from them.                                                                                                                                                            |
| `editable`    | `boolean`                                                | `false` | Adds an upload button that picks an image, crops it, and passes the result to `onUpload`. Web only.                                                                                                                                                        |
| `onUpload`    | `(file: File) => void \| Promise<void>`                  | -       | Called with the cropped, square image. The avatar shows the image immediately. While a returned promise is pending, it shows a spinner. A rejected promise restores the previous image.                                                                    |
| `showName`    | `boolean`                                                | `false` | Shows `name` beside the avatar, sized to match it. Hovering the name opens the `details` card too. The other props (such as margins) then go to the row of both. See [Sizes](#sizes).                                                                      |
| `description` | `ReactNode`                                              | -       | A second, muted line under the shown name, such as an email address or a role.                                                                                                                                                                             |
| `onClick`     | `() => void`                                             | -       | Called when the shown name is pressed, such as to open the person's profile. The name becomes a button that turns `emphasis-hovered` on hover. The avatar itself still opens the `details` card.                                                           |
| `details`     | `AvatarDetails`                                          | -       | Shows a card of details about the person when the avatar is hovered, focused, or pressed. The avatar becomes a button that opens it. Ignored when `editable` is set, because hovering an editable avatar shows its upload button. See [Details](#details). |

The package also exports the `AvatarProps`, `AvatarGroupProps`, `AvatarGroupSpacing`, `AvatarSize`, `AvatarDetails`, `AvatarDetailsItem`, `AvatarDetailsCardProps`, and `AvatarDetailsCardTriggerProps` types.

### Details

Every field of `AvatarDetails` is optional. A row or section without a value does not render.

| Field           | Type                  | Description                                                                                        |
| --------------- | --------------------- | -------------------------------------------------------------------------------------------------- |
| `statusEmoji`   | `string`              | An emoji before the status message, such as `"🤖"`.                                                |
| `statusMessage` | `string`              | The status of the person, in a row across the top of the card.                                     |
| `username`      | `string`              | The username or ID of the person. It shows in bold before the avatar's `name`, and names the card. |
| `description`   | `ReactNode`           | A short bio under the name. It can hold links.                                                     |
| `action`        | `ReactNode`           | A control at the top right of the card, such as a Follow [Button](./button.md).                    |
| `items`         | `AvatarDetailsItem[]` | Facts about the person, one per row, such as the teams they belong to.                             |

Each `AvatarDetailsItem` has a `label` (`ReactNode`, which can hold a [Link](./link.md)) and an optional `icon` (`ComponentType<IconProps>`, such as `OrganizationChart` from [Icons](../icons/index.md)). The icon renders at 16 px in the `subtle` color, the same color as the label.

### Other triggers

`AvatarDetailsCard` opens the same card from another element, such as an `@` mention of the person in a message ([Chat Client](./chat-client.md) does this). Pass `details`, the person's `name`, the `avatar` to show at the top of the card (an `xl` `Avatar` with `aria-hidden`), and its triggers, each wrapped in an `AvatarDetailsCard.Trigger`. A card can have several triggers; it opens next to the one hovered or focused. Make a trigger a `<button type="button">`: it opens the card on hover, keyboard focus, or press, like the avatar. Pass `opens={false}` for a trigger whose press does something else (hovering and focusing it still open the card), as the name of a `showName` avatar with `onClick` does.

```tsx
import { Avatar, AvatarDetailsCard } from "@cyclone-ui/avatar"

;<AvatarDetailsCard
  details={details}
  name="Ada Lovelace"
  avatar={<Avatar aria-hidden name="Ada Lovelace" size="xl" />}>
  <AvatarDetailsCard.Trigger>
    <BodyText render="button" type="button">
      @Ada Lovelace
    </BodyText>
  </AvatarDetailsCard.Trigger>
</AvatarDetailsCard>
```

### AvatarGroup

`AvatarGroup` lays its children out in a row, each overlapping the one before it (by a fifth of the size at the default `spacing`), with the later ones on top. Each child gets a ring in `ringColor`, drawn outside its box, so the group is as tall as one avatar. The group sets the `size` and `circular` of the avatars in it, and an avatar's own props override them. Its children can be avatars or buttons that wrap avatars. It also accepts the `View` props, such as `role` and `aria-label`.

| Prop             | Type                                       | Default    | Description                                                                                                                  |
| ---------------- | ------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `size`           | `AvatarSize`                               | `"md"`     | The size of every avatar in the group (unless an avatar sets its own) and of the count.                                      |
| `circular`       | `boolean`                                  | `true`     | Round the avatars and the count. `false` gives rounded corners.                                                              |
| `ringColor`      | `GetProps<typeof View>["backgroundColor"]` | `"canvas"` | The ring around each avatar that separates it from the one it overlaps. Use the color behind the group.                      |
| `max`            | `number`                                   | -          | The most items to show, the count included. Past it, the group shows `max - 1` children and a count of the rest. At least 2. |
| `spacing`        | `"sm" \| "md" \| "lg"`                     | `"md"`     | How far apart the avatars are: `sm` overlaps them more, `lg` less.                                                           |
| `spacingOnHover` | `"sm" \| "md" \| "lg"`                     | -          | The spacing to animate to while the group is hovered or has keyboard focus. Without it the spacing doesn't change.           |

With `max`, the group shows `max - 1` children and an `AvatarGroup.Count` of the rest, named "N more" for screen readers. As in MUI, `max` counts the count, is at least 2, and doesn't cut a list that fits: 4 children with `max={4}` all show, and 5 show 3 and `+2`.

| Spacing | Overlap | `md` avatars |
| ------- | ------- | ------------ |
| `sm`    | 35%     | 15 px        |
| `md`    | 20%     | 8 px         |
| `lg`    | 10%     | 4 px         |

`spacingOnHover` animates the overlap to another spacing over 200 ms while the pointer is over the group or keyboard focus is in it (a clicked avatar doesn't hold it), and back after. [Chat Widget](./chat-widget.md)'s taskbar spreads from `sm` to `md`.

`AvatarGroup.Count` is a muted circle at the group's size for the people left out. Pass it text, such as `+3`, which it shows at the size of the initials, or another element, such as an icon. To make it open a list of everyone, wrap it in a button, as `ChatWidget` does.

## Sizes

| Size  | Frame  | Status dot | Name (`showName`) | Description |
| ----- | ------ | ---------- | ----------------- | ----------- |
| `2xs` | 18 px  | 8 px       | `sm`              | `xs`        |
| `xs`  | 24 px  | 8 px       | `sm`              | `xs`        |
| `sm`  | 32 px  | 10 px      | `sm`              | `xs`        |
| `md`  | 42 px  | 12 px      | `md`              | `sm`        |
| `lg`  | 62 px  | 16 px      | `lg`              | `sm`        |
| `xl`  | 92 px  | 20 px      | `xl`              | `md`        |
| `2xl` | 132 px | 26 px      | `2xl`             | `lg`        |

The size also sets the corner radius (when `circular={false}`), the initials font size, the fallback icon, the camera icon, and the width of the ring around the status dot.

## Behavior

- **Fallback.** The fallback shows until the image loads. When the image fails, the component hides it, so the browser's broken-image icon and alt text do not show over the fallback.
- **Upload.** When `editable`, the upload button opens the file dialog. After the user picks an image, the crop modal opens. The user can pick the same file again.
- **Crop.** The crop window is 80% of the crop area. A grid with stronger center lines shows over the image, and the area outside the window is dimmed. Drag the image, or use the arrow keys, to move it. The slider zooms from 1× to 3×. The image always covers the window.
- **Result.** Save draws the square under the window to a new file of at most 512 × 512 px. A JPEG photo stays a JPEG. Other images become a PNG, which keeps transparency. The file name follows the picked file.
- **Errors.** When the picked file cannot be opened, the modal shows "This image can't be opened. Try another one." and Save stays disabled.
- **Cancel.** Cancel, or closing the modal, discards the picked file.
- **Details card.** Hovering the avatar opens the card after 300 ms, so a pointer that crosses a row of avatars does not open each card. The card stays open while the pointer moves to it, and closes shortly after the pointer leaves both. Keyboard focus opens it immediately. A press (for example, a tap) opens it and keeps it open when the pointer leaves. A press outside, `Escape`, or focus moving away closes it. The card opens below the avatar, aligned to its start, and flips above when there is no room below. It does not turn into a bottom sheet on small screens.

## Accessibility

- With a `name`, the image has that name as its `alt` text, and the fallback has `role="img"` with the same `aria-label`. With a `status` and a `statusLabel`, the label is added, for example "Ada Lovelace, Online".
- Without a `name` and a status label, the image has an empty `alt` and the fallback is hidden from screen readers. The avatar is then decorative.
- The initials and the status dot are hidden from screen readers. Use `statusLabel` to describe the status.
- `AvatarGroup` has no role of its own. Give it `role="group"` and an `aria-label`, such as "Team", when the avatars are a meaningful set. A focused child, such as a button or a `details` avatar, rises above its neighbors so its focus ring is not covered.
- The upload button is a `<button type="button">` named "Upload image". It is in the tab order and shows on keyboard focus. During an upload it has `aria-busy` and is disabled.
- The file input is not in the tab order.
- With `details`, the avatar is a `<button type="button">` with `aria-expanded`. Its accessible name is the name and status label, the `username` when there is no name, or "Profile" when there is neither. It shows a focus ring on keyboard focus.
- With `showName`, the picture is hidden from screen readers when the name beside it reads it (unless it is the `details` button or shows a status). With `details` and no `onClick`, the name is a hover target only, hidden from screen readers, since the avatar button reads it. With `onClick`, the name is a separate button in the tab order; focusing it also opens the card, so it has `aria-expanded` too.
- Hovering or focusing the avatar opens the card but leaves focus on the avatar. Press `Enter` or `Space` on the avatar to move focus to the first link or button in the card. `Escape` then closes the card and returns focus to the avatar.
- The card is not modal and does not trap focus. It is named by the `username`, or by the name. The avatar copy in the card is hidden from screen readers because the name follows it, and the item icons are hidden because their labels describe them.
- The crop modal has the title "Crop image" and a description of the controls. The crop area is a focusable `role="group"` named "Image position". The arrow keys move the image. Hold `Shift` to move it 5 times farther. The zoom slider is named "Zoom".

## Related

- [Badge](./badge.md)
- [File Picker](./file-picker.md)
- [Modal](./modal.md)
- [Popover](./popover.md)
- [Slider](./slider.md)

## Source

- [`components/avatar/src/Avatar.tsx`](../../../components/avatar/src/Avatar.tsx)
- [`components/avatar/src/AvatarCropModal.tsx`](../../../components/avatar/src/AvatarCropModal.tsx)
- [`components/avatar/src/AvatarDetailsCard.tsx`](../../../components/avatar/src/AvatarDetailsCard.tsx)
- [`components/avatar/src/utilities.ts`](../../../components/avatar/src/utilities.ts)
- [`components/avatar/src/Avatar.stories.tsx`](../../../components/avatar/src/Avatar.stories.tsx) (title: `Display/Avatar`)

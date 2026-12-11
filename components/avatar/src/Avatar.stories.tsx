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

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import {
  Briefcase,
  Clock,
  MapMarker,
  OrganizationChart
} from "@cyclone-ui/icons";
import { Link } from "@cyclone-ui/link";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import type { AvatarDetails, AvatarProps, AvatarSize } from "./Avatar";
import { Avatar, AvatarGroup } from "./Avatar";
import { AVATAR_COLORS } from "./utilities";

const PHOTO = "https://i.pravatar.cc/300?img=47";
const SIZES: AvatarSize[] = ["2xs", "xs", "sm", "md", "lg", "xl", "2xl"];

const Row = ({ children }: { children: React.ReactNode }) => (
  <View flexDirection="row" flexWrap="wrap" alignItems="center" gap="6xl">
    {children}
  </View>
);

const meta: Meta<typeof Avatar> = {
  title: "Display/Avatar",
  component: Avatar,
  tags: ["autodocs"],
  args: {
    src: PHOTO,
    name: "Ada Lovelace",
    size: "lg"
  }
} satisfies Meta<typeof Avatar>;

export default meta;

type Story = StoryObj<typeof Avatar>;

export const Base: Story = {};

export const Initials: Story = {
  args: { src: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("img", { name: "Ada Lovelace" })
    ).toHaveTextContent("AL");
  }
};

// cspell:ignore Wirth
const NAMES = [
  "Ada Lovelace",
  "Alan Turing",
  "Grace Hopper",
  "Linus Torvalds",
  "Margaret Hamilton",
  "Ken Thompson",
  "Katherine Johnson",
  "Niklaus Wirth"
];

/** Each name always gets the same color from the avatar palette. */
export const Colored: Story = {
  args: { src: undefined, color: true },
  render: (args: AvatarProps) => (
    <Row>
      {NAMES.map(name => (
        <Avatar key={name} {...args} name={name} />
      ))}
    </Row>
  )
};

/** Every color `color={true}` can pick from a name, with its hex value. */
export const AllColors: Story = {
  args: { src: undefined },
  render: (args: AvatarProps) => (
    <Row>
      {AVATAR_COLORS.map(color => (
        <View key={color} alignItems="center" gap="md">
          <Avatar {...args} color={color} />
          <BodyText size="xs" color="subtle">
            {color}
          </BodyText>
        </View>
      ))}
    </Row>
  )
};

/** A `color` value replaces the palette pick. */
export const CustomColor: Story = {
  args: { src: undefined, color: "#14B8A6" }
};

export const Icon: Story = {
  args: { src: undefined, name: undefined }
};

/** A picture has no fallback, or its color, behind its transparent parts. */
export const TransparentImage: Story = {
  args: {
    src: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="50"/><path d="M55 15 25 55h22l-4 30 32-42H52z" fill="#fff"/></svg>')}`,
    circular: false
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("img", { name: "Ada Lovelace" }).tagName
    ).toBe("IMG");
  }
};

export const BrokenImage: Story = {
  args: { src: "https://example.invalid/missing.png" }
};

export const Sizes: Story = {
  render: (args: AvatarProps) => (
    <View gap="6xl">
      <Row>
        {SIZES.map(size => (
          <Avatar key={size} {...args} size={size} />
        ))}
      </Row>
      <Row>
        {SIZES.map(size => (
          <Avatar key={size} {...args} src={undefined} size={size} />
        ))}
      </Row>
    </View>
  )
};

export const Rounded: Story = {
  args: { circular: false },
  render: Sizes.render
};

const STATUSES = [
  { status: "success", statusLabel: "Online" },
  { status: "warning", statusLabel: "Away" },
  { status: "error", statusLabel: "Busy" },
  { status: "default", statusLabel: "Offline" }
] as const;

/**
 * A status dot on the bottom-right edge, cut out of the avatar by a
 * transparent ring (the striped backdrop shows through it).
 */
export const Status: Story = {
  args: { status: "success", statusLabel: "Online" },
  render: (args: AvatarProps) => (
    <View
      gap="6xl"
      padding="6xl"
      backgroundImage="repeating-linear-gradient(45deg, var(--subtle) 0 6px, transparent 6px 12px)">
      <Row>
        {SIZES.map(size => (
          <Avatar key={size} {...args} size={size} />
        ))}
      </Row>
      <Row>
        {STATUSES.map(status => (
          <Avatar key={status.status} {...args} {...status} src={undefined} />
        ))}
        {STATUSES.map(status => (
          <Avatar
            key={status.status}
            {...args}
            {...status}
            circular={false}
            editable={true}
          />
        ))}
      </Row>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      (await canvas.findAllByRole("img", { name: "Ada Lovelace, Away" }))[0]
    ).toHaveTextContent("AL");
    const image = canvas.getAllByRole("img", {
      name: "Ada Lovelace, Online"
    })[0]!;
    await expect(getComputedStyle(image).maskImage).toContain(
      "radial-gradient"
    );
  }
};

const TEAM = [
  { name: "Ada Lovelace", src: PHOTO },
  { name: "Alan Turing", src: "https://i.pravatar.cc/300?img=12" },
  { name: "Grace Hopper", src: "https://i.pravatar.cc/300?img=44" },
  { name: "Linus Torvalds", src: undefined }
];

// The gap from each avatar's right edge to the next one's left edge.
const getOverlaps = (group: HTMLElement) => {
  const rects = [...group.children].map(item =>
    item.firstElementChild!.getBoundingClientRect()
  );

  return rects
    .slice(1)
    .map((rect, index) => Math.round(rects[index]!.right - rect.left));
};

/**
 * Overlapping avatars, each ringed in the color behind the group, and a count
 * of the people left out. The group sets every avatar's size and shape. Each
 * status dot sits over its own avatar.
 */
export const Group: Story = {
  render: () => (
    <View gap="6xl">
      {(["xs", "sm", "md", "lg", "xl"] as const).map(size => (
        <AvatarGroup key={size} size={size} role="group" aria-label="Team">
          {TEAM.map(person => (
            <Avatar key={person.name} {...person} />
          ))}
          <AvatarGroup.Count>+3</AvatarGroup.Count>
        </AvatarGroup>
      ))}
      <AvatarGroup size="lg" circular={false}>
        {TEAM.map(person => (
          <Avatar key={person.name} {...person} />
        ))}
        <AvatarGroup.Count>+3</AvatarGroup.Count>
      </AvatarGroup>
      <View
        alignSelf="flex-start"
        padding="4xl"
        borderRadius="container"
        backgroundColor="elevated">
        <AvatarGroup size="lg" ringColor="elevated">
          {TEAM.map((person, index) => (
            <Avatar
              key={person.name}
              {...person}
              status={index % 2 ? "success" : "warning"}
            />
          ))}
        </AvatarGroup>
      </View>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getAllByRole("group", { name: "Team" })[2]!;
    const [first, second] = [...group.children].map(item =>
      item.firstElementChild!.getBoundingClientRect()
    );

    // `md`: 42px avatars, overlapping by 8px, and the rings don't add to the
    // height.
    await expect(first!.width).toBe(42);
    await expect(first!.right - second!.left).toBe(8);
    await expect(group.getBoundingClientRect().height).toBe(42);
    await expect(within(group).getByText("+3")).toBeVisible();
  }
};

/**
 * `max` (as in MUI) caps the items, the count included: seven people with
 * `max={4}` show three avatars and `+4`.
 */
export const GroupMax: Story = {
  render: () => (
    <AvatarGroup max={4} role="group" aria-label="Team">
      {[
        ...TEAM,
        { name: "Margaret Hamilton" },
        { name: "Ken Thompson" },
        { name: "Katherine Johnson" }
      ].map(person => (
        <Avatar key={person.name} {...person} />
      ))}
    </AvatarGroup>
  ),
  play: async ({ canvasElement }) => {
    const group = within(
      within(canvasElement).getByRole("group", { name: "Team" })
    );
    await expect(group.getByRole("img", { name: "4 more" })).toHaveTextContent(
      "+4"
    );
    await expect(
      group.getByRole("img", { name: "Grace Hopper" })
    ).toBeVisible();
    await expect(
      group.queryAllByRole("img", { name: "Linus Torvalds" })
    ).toHaveLength(0);
  }
};

/** `spacing`: `sm` overlaps the avatars more than the default `md`, and `lg` less. */
export const GroupSpacing: Story = {
  render: () => (
    <View gap="6xl">
      {(["sm", "md", "lg"] as const).map(spacing => (
        <AvatarGroup
          key={spacing}
          spacing={spacing}
          role="group"
          aria-label={`Spacing ${spacing}`}>
          {TEAM.map(person => (
            <Avatar key={person.name} {...person} />
          ))}
          <AvatarGroup.Count>+3</AvatarGroup.Count>
        </AvatarGroup>
      ))}
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // 35%, 20% and 10% of the 42px `md` avatars.
    for (const [spacing, overlap] of [
      ["sm", 15],
      ["md", 8],
      ["lg", 4]
    ] as const) {
      await expect(
        getOverlaps(canvas.getByRole("group", { name: `Spacing ${spacing}` }))
      ).toEqual([overlap, overlap, overlap, overlap]);
    }
  }
};

/** `spacingOnHover`: a tight group spreads out while hovered or focused. */
export const GroupSpacingOnHover: Story = {
  render: () => (
    <AvatarGroup
      spacing="sm"
      spacingOnHover="lg"
      role="group"
      aria-label="Team">
      {TEAM.map(person => (
        <Avatar
          key={person.name}
          {...person}
          details={{ username: person.name.split(" ")[0]!.toLowerCase() }}
        />
      ))}
    </AvatarGroup>
  ),
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole("group", { name: "Team" });
    await expect(getOverlaps(group)).toEqual([15, 15, 15]);

    await userEvent.hover(group);
    await waitFor(async () => expect(getOverlaps(group)).toEqual([4, 4, 4]));
    await userEvent.unhover(group);
    await waitFor(async () => expect(getOverlaps(group)).toEqual([15, 15, 15]));

    // Keyboard focus spreads it too.
    await userEvent.tab();
    await waitFor(async () => expect(getOverlaps(group)).toEqual([4, 4, 4]));
  }
};

/** Creates a 400×200 PNG: blue on the left half, orange on the right. */
const createTestImage = async () => {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 200;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#2563eb";
  context.fillRect(0, 0, 200, 200);
  context.fillStyle = "#f97316";
  context.fillRect(200, 0, 200, 200);
  const blob = await new Promise<Blob | null>(resolve => {
    canvas.toBlob(resolve, "image/png");
  });

  return new File([blob!], "landscape.png", { type: "image/png" });
};

const EditableAvatar = ({ onUpload, ...args }: AvatarProps) => {
  const [src, setSrc] = useState(args.src);

  return (
    <Avatar
      {...args}
      src={src}
      editable={true}
      onUpload={async file => {
        await onUpload?.(file);
        // Stands in for a real upload.
        await new Promise(resolve => {
          setTimeout(resolve, 1000);
        });
        setSrc(URL.createObjectURL(file));
      }}
    />
  );
};

/** Hover the avatar and press the camera button to pick, crop and upload an image. */
export const Editable: Story = {
  args: { size: "2xl", onUpload: fn() },
  render: (args: AvatarProps) => <EditableAvatar {...args} />,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await expect(
      canvas.getByRole("button", { name: "Upload image" })
    ).toBeInTheDocument();

    await userEvent.upload(
      canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!,
      await createTestImage()
    );
    const save = await body.findByRole("button", { name: "Save" });
    await waitFor(async () => expect(save).toBeEnabled());
    await userEvent.click(save);

    await waitFor(async () => expect(args.onUpload).toHaveBeenCalledTimes(1));
    const cropped = (args.onUpload as ReturnType<typeof fn>).mock
      .calls[0]![0] as File;
    await expect(cropped.name).toBe("landscape.png");
    // The default crop is the centered square, which straddles both halves.
    const bitmap = await createImageBitmap(cropped);
    await expect([bitmap.width, bitmap.height]).toEqual([200, 200]);
    await waitFor(async () =>
      expect(
        canvas.getByRole("button", { name: "Upload image" })
      ).not.toHaveAttribute("aria-busy", "true")
    );
  }
};

export const EditableRounded: Story = {
  args: { size: "2xl", circular: false, src: undefined },
  render: (args: AvatarProps) => <EditableAvatar {...args} />
};

const DETAILS: AvatarDetails = {
  statusEmoji: "🧮",
  statusMessage: "Annotating the Analytical Engine",
  username: "ada",
  description:
    "Mathematician and writer. Published the first algorithm meant to be carried out by a machine.",
  action: (
    <Button variant="outlined" size="sm" flexGrow={0}>
      <Button.Text>Follow</Button.Text>
    </Button>
  ),
  items: [
    { icon: MapMarker, label: "London, England" },
    { icon: Clock, label: "9:41 AM local time" },
    {
      icon: OrganizationChart,
      label: (
        <>
          Member of{" "}
          <Link href="#engine" variant="subtle" size="sm">
            analytical-engine/notes
          </Link>
        </>
      )
    },
    {
      icon: Briefcase,
      label: (
        <>
          Member of{" "}
          <Link href="#society" variant="subtle" size="sm">
            Analytical Society
          </Link>
        </>
      )
    }
  ]
};

/**
 * Hover, focus or press the avatar to show a card of details about the
 * person: a status message, the username and name, a bio, facts with icons
 * and an action. With the keyboard, `Enter` moves into the card.
 */
export const Details: Story = {
  args: { details: DETAILS, status: "success", statusLabel: "Online" },
  render: (args: AvatarProps) => (
    <View minHeight={420}>
      <Avatar {...args} />
    </View>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", {
      name: "Ada Lovelace, Online"
    });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await step("Hover opens the card", async () => {
      await userEvent.hover(trigger);
      await waitFor(async () =>
        expect(
          screen.getByText("Annotating the Analytical Engine")
        ).toBeVisible()
      );
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(screen.getByText("ada")).toBeVisible();
      await expect(
        screen.getByRole("link", { name: "Analytical Society" })
      ).toBeVisible();
      // Hovering doesn't move focus.
      await expect(document.body).toHaveFocus();
      await userEvent.unhover(trigger);
      await waitFor(
        async () =>
          expect(
            screen.queryByText("Annotating the Analytical Engine")
          ).toBeNull(),
        { timeout: 3000 }
      );
    });

    await step(
      "Keyboard focus opens it, Enter moves in, Escape returns",
      async () => {
        await userEvent.tab();
        await expect(trigger).toHaveFocus();
        await waitFor(async () =>
          expect(screen.getByRole("button", { name: "Follow" })).toBeVisible()
        );
        await userEvent.keyboard("{Enter}");
        await waitFor(async () =>
          expect(screen.getByRole("button", { name: "Follow" })).toHaveFocus()
        );
        await userEvent.keyboard("{Escape}");
        await waitFor(async () =>
          expect(screen.queryByRole("button", { name: "Follow" })).toBeNull()
        );
        await expect(trigger).toHaveFocus();
      }
    );
  }
};

/** A card with only a name and username, on an avatar with initials. */
export const DetailsMinimal: Story = {
  args: { src: undefined, size: "sm", details: { username: "ada" } },
  render: Details.render
};

/**
 * `showName` puts the name beside the avatar at a matching size, with an
 * optional `description` line. Hovering the name opens the `details` card
 * too, and an `onClick` (such as opening the person's profile) makes the name
 * a button that turns `emphasis-hovered` on hover.
 */
export const WithName: Story = {
  args: { src: undefined, showName: true, onClick: fn() },
  render: (args: AvatarProps) => (
    <View minHeight={480} gap="5xl" alignItems="flex-start">
      {SIZES.map(size => (
        <Avatar
          key={size}
          {...args}
          size={size}
          details={undefined}
          onClick={undefined}
        />
      ))}
      <Avatar
        {...args}
        size="sm"
        name="Grace Hopper"
        description="Rear admiral"
        details={undefined}
        onClick={undefined}
      />
      <Avatar
        {...args}
        size="sm"
        name="Stormie"
        description="AI agent"
        agent={true}
        details={undefined}
        onClick={undefined}
      />
      <Avatar {...args} size="xs" details={DETAILS} />
    </View>
  ),
  play: async ({ args, canvasElement, step }) => {
    const canvas = within(canvasElement);
    // The avatar is still the card's button; the name beside it opens the
    // profile instead.
    const [avatar, name] = canvas.getAllByRole("button", {
      name: "Ada Lovelace"
    }) as [HTMLElement, HTMLElement];
    await expect(avatar).toHaveTextContent("AL");

    await step("Hovering the name opens the card", async () => {
      await userEvent.hover(name);
      await waitFor(async () =>
        expect(
          screen.getByText("Annotating the Analytical Engine")
        ).toBeVisible()
      );
      await userEvent.unhover(name);
      await waitFor(
        async () =>
          expect(
            screen.queryByText("Annotating the Analytical Engine")
          ).toBeNull(),
        { timeout: 3000 }
      );
    });

    await step("Pressing the name calls onClick", async () => {
      await userEvent.click(name);
      await expect(args.onClick).toHaveBeenCalledTimes(1);
    });
  }
};

/**
 * An AI agent's avatar:a `discovery` status dot, and an AI icon in the
 * top right corner of its details card.
 */
export const Agent: Story = {
  args: {
    src: undefined,
    name: "Stormie",
    agent: true,
    details: {
      username: "stormie",
      description:
        "Reads your inbox, searches conversations and drafts replies."
    }
  },
  render: (args: AvatarProps) => (
    <View minHeight={320} gap="6xl">
      <Row>
        {SIZES.map(size => (
          <Avatar key={size} {...args} size={size} details={undefined} />
        ))}
      </Row>
      <Row>
        <Avatar {...args} />
        <Avatar {...args} src={PHOTO} name="Ada Lovelace" details={undefined} />
      </Row>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(
      canvas.getByRole("button", { name: "Stormie, AI agent" })
    );
    await waitFor(async () =>
      expect(screen.getByRole("img", { name: "AI agent" })).toBeVisible()
    );
  }
};

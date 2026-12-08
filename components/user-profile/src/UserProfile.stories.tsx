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

import { Button } from "@cyclone-ui/button";
import { Empty } from "@cyclone-ui/empty";
import {
  ChatRound,
  Facebook,
  Heart,
  Image,
  Instagram,
  Linkedin
} from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import type { UserProfileProps } from "./UserProfile";
import { UserProfile } from "./UserProfile";

const Actions = ({ onHire }: { onHire?: () => void }) => {
  const [following, setFollowing] = useState(false);
  const [favorite, setFavorite] = useState(false);

  return (
    <>
      <Button
        variant={following ? "outlined" : "primary"}
        rounded={true}
        flexGrow={0}
        onPress={() => setFollowing(value => !value)}>
        <Button.Text>{following ? "Following" : "Follow"}</Button.Text>
      </Button>
      <Button variant="outlined" rounded={true} flexGrow={0} onPress={onHire}>
        <Button.Text>Hire me</Button.Text>
      </Button>
      <Button
        variant="outlined"
        circular={true}
        flexGrow={0}
        aria-label="Add to favorites"
        aria-pressed={favorite}
        onPress={() => setFavorite(value => !value)}>
        <Button.Icon>
          <Heart
            aria-hidden={true}
            variant={favorite ? "filled" : "regular"}
            animated={false}
          />
        </Button.Icon>
      </Button>
    </>
  );
};

const Placeholder = ({
  icon: Icon,
  title
}: {
  icon: ComponentType<{ "aria-hidden"?: boolean }>;
  title: string;
}) => (
  <Empty padding="7xl">
    <Empty.Header>
      <Empty.Media variant="icon">
        <Icon aria-hidden={true} />
      </Empty.Media>
      <Empty.Title>{title}</Empty.Title>
    </Empty.Header>
  </Empty>
);

const onHire = fn();

const meta: Meta<UserProfileProps> = {
  title: "Blocks/UserProfile",
  component: UserProfile,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  args: {
    name: "Alex Rivera",
    avatar: "https://i.pravatar.cc/280?img=12",
    cover:
      "https://images.unsplash.com/photo-1476108621677-3c620901b5e7?w=1300&h=320&q=80&auto=format&fit=crop",
    jobTitle: "Full Stack Developer",
    headline:
      "I specialize in React, Node.js, and building scalable web applications.",
    username: "alexrivera",
    joined: new Date(2020, 0, 14),
    stats: [
      { label: "Followers", value: 12_099 },
      { label: "Following", value: 378 }
    ],
    actions: <Actions onHire={onHire} />,
    onMessage: fn(),
    about:
      "I'm Alex Rivera, a full stack developer who builds fast, accessible web apps. Lately that means React Server Components, Postgres tuning and design systems that teams keep using. Outside work I maintain two open source form libraries.",
    location: "San Francisco, CA",
    socials: [
      {
        network: "Facebook",
        href: "https://facebook.com",
        icon: Facebook
      },
      {
        network: "LinkedIn",
        href: "https://linkedin.com",
        icon: Linkedin
      },
      {
        network: "Instagram",
        href: "https://instagram.com",
        icon: Instagram
      }
    ],
    skills: [
      "React",
      "TypeScript",
      "Node.js",
      "PostgreSQL",
      "GraphQL",
      "Docker",
      "AWS"
    ],
    experience: [
      {
        title: "Senior Full Stack Developer",
        company: "TechCorp",
        location: "Remote",
        start: new Date(2022, 0)
      },
      {
        title: "Frontend Developer",
        company: "Brightline",
        location: "Oakland, CA",
        start: new Date(2019, 4),
        end: new Date(2021, 11)
      }
    ],
    tabs: [
      {
        value: "posts",
        label: "Posts",
        content: <Placeholder icon={ChatRound} title="No posts yet" />
      },
      {
        value: "comments",
        label: "Comments",
        content: <Placeholder icon={ChatRound} title="No comments yet" />
      },
      {
        value: "images",
        label: "Images",
        content: <Placeholder icon={Image} title="No images yet" />
      }
    ]
  }
} satisfies Meta<UserProfileProps>;

export default meta;

type Story = StoryObj<UserProfileProps>;

export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "Alex Rivera" })
    ).toBeVisible();
    await expect(canvas.getByText("12,099")).toBeVisible();
    await expect(
      canvas.getByText("@alexrivera · Joined Jan 2020")
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "LinkedIn" })
    ).toHaveAttribute("href", "https://linkedin.com");

    await userEvent.click(
      canvas.getByRole("button", { name: "Send a message" })
    );
    await expect(args.onMessage).toHaveBeenCalledOnce();

    await userEvent.click(canvas.getByRole("button", { name: "Follow" }));
    await expect(
      canvas.getByRole("button", { name: "Following" })
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Hire me" }));
    await expect(onHire).toHaveBeenCalled();

    // Skills past the first four sit behind a button.
    const skills = within(canvas.getByRole("region", { name: "Skills" }));
    await expect(skills.queryByText("Docker")).toBeNull();
    await userEvent.click(
      skills.getByRole("button", { name: "Show 3 more skills" })
    );
    await expect(skills.getByText("Docker")).toBeVisible();
    await expect(skills.getAllByRole("listitem")).toHaveLength(7);

    await expect(
      canvas.getByText("Jan 2022 to present", { exact: false })
    ).toBeVisible();
    await expect(
      canvas.getByText("May 2019 to Dec 2021 · 2 yrs 7 mos")
    ).toBeVisible();

    await userEvent.click(canvas.getByRole("tab", { name: "Posts" }));
    await expect(await canvas.findByText("No posts yet")).toBeVisible();
    await userEvent.click(canvas.getByRole("tab", { name: "Profile" }));
    await expect(
      await canvas.findByRole("region", { name: "About" })
    ).toBeVisible();
  }
};

/** Only the profile, without tabs, a cover or actions. */
export const Minimal: Story = {
  args: {
    avatar: undefined,
    cover: undefined,
    jobTitle: undefined,
    stats: undefined,
    actions: undefined,
    onMessage: undefined,
    socials: undefined,
    skills: ["React", "TypeScript"],
    experience: undefined,
    tabs: undefined
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByRole("tablist")).toBeNull();
    await expect(canvas.getByText("AR")).toBeVisible();
    await expect(
      canvas.getByRole("region", { name: "Location" })
    ).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  }
};

/** Hovering the cover reveals a button that uploads a new one. */
export const EditableCover: Story = {
  render: function Render(args) {
    const [cover, setCover] = useState(args.cover);

    return (
      <UserProfile
        {...args}
        cover={cover}
        onCoverUpload={async file => {
          await args.onCoverUpload?.(file);
          setCover(URL.createObjectURL(file));
        }}
      />
    );
  },
  args: { onCoverUpload: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvasElement.querySelector<HTMLInputElement>(
      'input[type="file"]'
    )!;
    const file = new File(["cover"], "cover.png", { type: "image/png" });

    await expect(
      canvas.getByRole("button", { name: "Upload cover image" })
    ).toBeInTheDocument();
    await userEvent.upload(input, file);
    await expect(args.onCoverUpload).toHaveBeenCalledWith(file);
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border, rounded corners
 * and the max width, for a profile page.
 */
export const FullScreen: Story = {
  args: { fullScreen: true },
  parameters: { layout: "fullscreen" }
};

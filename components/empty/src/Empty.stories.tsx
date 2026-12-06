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

import { Avatar } from "@cyclone-ui/avatar";
import { Button } from "@cyclone-ui/button";
import { Bell, CloudUp, Folder, Plus, Update } from "@cyclone-ui/icons";
import { Link } from "@cyclone-ui/link";
import { SearchInput } from "@cyclone-ui/search-input";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { XStack } from "@tamagui/stacks";
import { expect, within } from "storybook/test";
import { Empty } from "./Empty";

const meta = {
  title: "Containers/Empty",
  component: Empty,
  tags: ["autodocs"]
} satisfies Meta<typeof Empty>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <Empty {...args}>
      <Empty.Header>
        <Empty.Media variant="icon">
          <Folder />
        </Empty.Media>
        <Empty.Title>No Projects Yet</Empty.Title>
        <Empty.Description>
          You haven&apos;t created any projects yet. Get started by creating
          your first project.
        </Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <XStack gap="xl" flexWrap="wrap" justifyContent="center">
          <Button size="sm">
            <Button.Text>Create Project</Button.Text>
          </Button>
          <Button variant="outlined" size="sm">
            <Button.Text>Import Project</Button.Text>
          </Button>
        </XStack>
      </Empty.Content>
      <Link
        href="https://docs.stormsoftware.com/projects/cyclone-ui"
        variant="ink"
        size="sm"
        external={true}>
        Learn More
      </Link>
    </Empty>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { level: 3, name: "No Projects Yet" })
    ).toBeVisible();
    await expect(
      canvas.getByText(/haven't created any projects yet/)
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Create Project" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Import Project" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: /Learn More/ })
    ).toBeVisible();
  }
};

/** A dashed outline, from `borderWidth`. */
export const Outline: Story = {
  args: {
    borderWidth: 1
  },
  render: args => (
    <Empty {...args}>
      <Empty.Header>
        <Empty.Media variant="icon">
          <CloudUp />
        </Empty.Media>
        <Empty.Title>Cloud Storage Empty</Empty.Title>
        <Empty.Description>
          Upload files to your cloud storage to access them anywhere.
        </Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <Button variant="outlined" size="sm">
          <Button.Text>Upload Files</Button.Text>
        </Button>
      </Empty.Content>
    </Empty>
  )
};

/** A gradient behind the frame (web only: a CSS `backgroundImage`). */
export const Background: Story = {
  args: {
    backgroundImage:
      "linear-gradient(to bottom, color-mix(in oklab, var(--sunken) 50%, transparent) 30%, var(--canvas))"
  },
  render: args => (
    <Empty {...args}>
      <Empty.Header>
        <Empty.Media variant="icon">
          <Bell />
        </Empty.Media>
        <Empty.Title>No Notifications</Empty.Title>
        <Empty.Description>
          You&apos;re all caught up. New notifications will appear here.
        </Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <Button variant="outlined" size="sm">
          <Button.Icon>
            <Update />
          </Button.Icon>
          <Button.Text>Refresh</Button.Text>
        </Button>
      </Empty.Content>
    </Empty>
  )
};

/** An avatar in place of an icon, with the default `Empty.Media` variant. */
export const WithAvatar: Story = {
  render: args => (
    <Empty {...args}>
      <Empty.Header>
        <Empty.Media>
          <Avatar name="Lena Ruiz" colored={true} size="md" />
        </Empty.Media>
        <Empty.Title>User Offline</Empty.Title>
        <Empty.Description>
          This user is currently offline. You can leave a message to notify them
          or try again later.
        </Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <Button size="sm">
          <Button.Text>Leave Message</Button.Text>
        </Button>
      </Empty.Content>
    </Empty>
  )
};

const team = ["Chris Nguyen", "Lena Ruiz", "Evan Reed"];

/** Overlapping avatars, each ringed in the page color. */
export const WithAvatarGroup: Story = {
  render: args => (
    <Empty {...args}>
      <Empty.Header>
        <Empty.Media>
          <XStack>
            {team.map((name, index) => (
              <View
                key={name}
                marginLeft={index === 0 ? 0 : -8}
                borderRadius="full"
                borderWidth={2}
                borderColor="canvas">
                <Avatar name={name} colored={true} size="md" />
              </View>
            ))}
          </XStack>
        </Empty.Media>
        <Empty.Title>No Team Members</Empty.Title>
        <Empty.Description>
          Invite your team to collaborate on this project.
        </Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <Button size="sm">
          <Button.Icon>
            <Plus />
          </Button.Icon>
          <Button.Text>Invite Members</Button.Text>
        </Button>
      </Empty.Content>
    </Empty>
  )
};

/** No media, and a search field and a second description in the content. */
export const WithSearch: Story = {
  render: args => (
    <Empty {...args}>
      <Empty.Header>
        <Empty.Title>404 - Not Found</Empty.Title>
        <Empty.Description>
          The page you&apos;re looking for does not exist. Try searching for
          what you need below.
        </Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <View width="100%">
          <SearchInput>
            <SearchInput.TextBox
              aria-label="Search pages"
              placeholder="Try searching for pages..."
            />
          </SearchInput>
        </View>
        <Empty.Description>
          Need help?{" "}
          <Link href="https://stormsoftware.com/contact" size="sm">
            Contact support
          </Link>
        </Empty.Description>
      </Empty.Content>
    </Empty>
  )
};

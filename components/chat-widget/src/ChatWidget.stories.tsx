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
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { ChatWidgetProps } from "./ChatWidget";
import { ChatWidget } from "./ChatWidget";
import type { ChatWidgetChat } from "./utils";

const at = (hours: number, minutes: number) =>
  new Date(2026, 11, 7, hours, minutes);

const MOCKUP =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='100'%3E%3Crect width='160' height='100' fill='%23424264'/%3E%3Crect x='16' y='20' width='96' height='12' rx='2' fill='%23e8a33d'/%3E%3Crect x='16' y='42' width='64' height='8' rx='2' fill='%23ffffff'/%3E%3Crect x='16' y='66' width='40' height='14' rx='7' fill='%2380c8c1'/%3E%3C/svg%3E";

const CHATS: ChatWidgetChat[] = [
  {
    id: "emma",
    name: "Emma Hughes",
    description: "Online",
    messages: [
      {
        id: "emma-1",
        from: "user",
        text: "Are the homepage mockups ready for review?",
        sentAt: at(10, 3)
      },
      {
        id: "emma-2",
        from: "contact",
        text: "Almost. I reworked the hero so the headline fits on one line at every breakpoint, and moved pricing up under it.\n\nThe latest mockup is attached, so you can check the spacing before tomorrow's review.",
        files: [
          {
            type: "file",
            mediaType: "image/svg+xml",
            filename: "homepage-mockup.svg",
            url: MOCKUP
          }
        ],
        sentAt: at(10, 5),
        suggestions: [
          "Looks great, ship it",
          "Can we walk through it today?",
          "I'll review it tonight"
        ]
      }
    ]
  },
  {
    id: "marcus",
    name: "Marcus Bell",
    description: "Away until 2 PM",
    defaultUnreadCount: 2,
    messages: [
      {
        id: "marcus-1",
        from: "contact",
        text: "The staging deploy finished.",
        sentAt: at(9, 41)
      },
      {
        id: "marcus-2",
        from: "contact",
        text: "Can you check the checkout flow when you get a minute?",
        sentAt: at(9, 42)
      }
    ]
  },
  {
    id: "design",
    name: "Design team",
    description: "6 members",
    messages: [
      {
        id: "design-1",
        from: "contact",
        author: "Lena Ortiz",
        text: "New icon set is in the library.",
        sentAt: at(8, 15)
      }
    ]
  },
  {
    id: "sofia",
    name: "Sofia Alvarez",
    description: "Online",
    messages: [
      {
        id: "sofia-1",
        from: "user",
        text: "Thanks for the notes yesterday!",
        sentAt: at(17, 20)
      }
    ]
  },
  {
    id: "bot",
    name: "Release bot",
    description: "Replies instantly",
    messages: []
  }
];

let nextId = 0;

const REPLIES = [
  "Got it, thanks!",
  "On it now.",
  "Can you send me the link?",
  "Sounds good to me."
];

/** Holds the chats, and adds messages as if they arrived. */
const Demo = (args: ChatWidgetProps) => {
  const [chats, setChats] = useState(args.chats);

  const add = (chatId: string, message: ChatWidgetChat["messages"][number]) =>
    setChats(current =>
      current.map(chat =>
        chat.id === chatId
          ? { ...chat, messages: [...chat.messages, message] }
          : chat
      )
    );

  return (
    <View
      padding="4xl"
      minHeight="100vh"
      backgroundColor="canvas"
      flexDirection="row"
      flexWrap="wrap"
      alignContent="flex-start"
      gap="2xl">
      {chats.map(chat => (
        <Button
          key={chat.id}
          size="sm"
          flexGrow={0}
          onPress={() =>
            add(chat.id, {
              id: `new-${nextId++}`,
              from: "contact",
              text: REPLIES[nextId % REPLIES.length]!,
              sentAt: new Date()
            })
          }>
          <Button.Text>New message from {chat.name}</Button.Text>
        </Button>
      ))}
      <ChatWidget
        {...args}
        chats={chats}
        onSend={(chatId, message) => {
          void args.onSend(chatId, message);
          add(chatId, {
            id: `new-${nextId++}`,
            from: "user",
            text: message.text,
            files: message.files,
            sentAt: new Date()
          });
        }}
        onClose={chatId => {
          args.onClose?.(chatId);
          setChats(current => current.filter(chat => chat.id !== chatId));
        }}
      />
    </View>
  );
};

const meta = {
  title: "Blocks/ChatWidget",
  component: ChatWidget,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    chats: CHATS,
    onSend: fn(),
    onClose: fn(),
    onOpenChatChange: fn()
  },
  render: args => <Demo {...args} />
} satisfies Meta<ChatWidgetProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Minimized to a taskbar: with five chats, three and a count of the rest that opens the menu. */
export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const screen = within(document.body);
    const taskbar = within(canvas.getByRole("group", { name: "Chats" }));
    const first = () => taskbar.getAllByRole("button")[0]!;

    await expect(taskbar.getAllByRole("button")).toHaveLength(4);
    // Once the dock has animated in.
    await waitFor(() =>
      expect(
        taskbar.getByRole("button", { name: "Marcus Bell, 2 unread messages" })
      ).toBeVisible()
    );
    // Only while the dock is hovered or focused.
    await expect(
      canvas.queryByRole("button", { name: "Close all chats" })
    ).toBeNull();
    await expect(first()).toHaveAccessibleName("Emma Hughes");
    // A count of the chats left out opens the menu.
    await expect(
      taskbar.getByRole("button", { name: "All chats" })
    ).toHaveTextContent("+2");

    // A new message counts as unread and moves its chat to the front.
    await userEvent.click(
      canvas.getByRole("button", { name: "New message from Sofia Alvarez" })
    );
    await expect(first()).toHaveAccessibleName(
      "Sofia Alvarez, 1 unread message"
    );
    await expect(
      taskbar.queryByRole("button", { name: /^Design team/ })
    ).toBeNull();

    // The menu lists every chat.
    await userEvent.click(taskbar.getByRole("button", { name: "All chats" }));
    // Waits for the menu to fade in.
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Design team" })).toBeVisible()
    );
    await userEvent.click(screen.getByRole("button", { name: "Release bot" }));

    // Opening it from the menu brings it to the front.
    const panel = within(
      await canvas.findByRole("region", { name: "Release bot" })
    );
    await expect(first()).toHaveAccessibleName("Release bot");
    await expect(first()).toHaveAttribute("aria-expanded", "true");
    await expect(args.onOpenChatChange).toHaveBeenLastCalledWith("bot");

    const composer = panel.getByRole("textbox", { name: "Message" });
    await waitFor(() => expect(composer).toHaveFocus());
    await userEvent.type(composer, "Is the release out?{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith("bot", {
      text: "Is the release out?",
      files: []
    });
    await expect(await panel.findByText("Is the release out?")).toBeVisible();

    // A message in the open chat isn't unread.
    await userEvent.click(
      canvas.getByRole("button", { name: "New message from Release bot" })
    );
    await expect(first()).toHaveAccessibleName("Release bot");

    await userEvent.click(panel.getByRole("button", { name: "Minimize" }));
    await expect(first()).toHaveFocus();
    // Gone once it has animated out.
    await waitFor(() =>
      expect(canvas.queryByRole("region", { name: "Release bot" })).toBeNull()
    );

    // Hovering the dock shows its close button, which closes every chat.
    // (Focus moved back to the dock after a real mouse click doesn't show it,
    // but user-event's clicks leave keyboard-style `:focus-visible` focus.)
    await userEvent.hover(canvas.getByRole("group", { name: "Chats" }));
    await userEvent.click(
      await canvas.findByRole("button", { name: "Close all chats" })
    );
    await expect(args.onClose).toHaveBeenCalledTimes(5);
    await waitFor(() =>
      expect(canvas.queryByRole("group", { name: "Chats" })).toBeNull()
    );
  }
};

/** A chat expanded above the taskbar, with a file and quick replies. */
export const Open: Story = {
  args: { defaultOpenChatId: "emma" },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const panel = within(canvas.getByRole("region", { name: "Emma Hughes" }));

    // Once it has animated in.
    await waitFor(() =>
      expect(
        panel.getByRole("button", { name: "Open homepage-mockup.svg" })
      ).toBeVisible()
    );
    // Not focused on the first render.
    await expect(
      panel.getByRole("textbox", { name: "Message" })
    ).not.toHaveFocus();

    await userEvent.click(
      panel.getByRole("button", { name: "Can we walk through it today?" })
    );
    await expect(args.onSend).toHaveBeenCalledWith("emma", {
      text: "Can we walk through it today?",
      files: []
    });
    // Quick replies only show under the last message.
    await expect(
      panel.queryByRole("group", { name: "Quick replies" })
    ).toBeNull();

    await userEvent.click(panel.getByRole("button", { name: "Close chat" }));
    await expect(args.onClose).toHaveBeenCalledWith("emma");
    await expect(
      canvas.queryByRole("button", { name: /^Emma Hughes/ })
    ).toBeNull();
    // Four chats show as four avatars, not three and a "+1".
    const taskbar = within(canvas.getByRole("group", { name: "Chats" }));
    await expect(taskbar.getAllByRole("button")).toHaveLength(4);
    await expect(
      taskbar.queryByRole("button", { name: /^All chats/ })
    ).toBeNull();
    await expect(
      taskbar.getByRole("button", { name: "Release bot" })
    ).toBeVisible();
  }
};

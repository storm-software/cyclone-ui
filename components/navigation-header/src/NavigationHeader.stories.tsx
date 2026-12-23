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

import { Banner } from "@cyclone-ui/banner";
import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { Account, Discord, Github, Logout } from "@cyclone-ui/icons";
import { StormLogoIcon, StormLogoText } from "@cyclone-ui/icons/vectors";
import { useThemeMode } from "@cyclone-ui/state/theme";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { styled, Theme, View } from "@tamagui/core";
import { SizableText } from "@tamagui/text";
import type { ReactNode } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { NavigationHeader } from "./NavigationHeader";

const StoryCanvas = styled(View, {
  minHeight: "100vh",
  backgroundColor: "canvas"
});

const StoryContent = styled(View, {
  width: "100%",
  maxWidth: 1200,
  marginHorizontal: "auto",
  paddingHorizontal: "4xl max-md:2xl",
  paddingVertical: "10xl",
  gap: "10xl"
});

const StorySection = styled(View, {
  minHeight: 320,
  padding: "7xl",
  justifyContent: "center",
  gap: "xl",
  backgroundColor: "canvas",
  borderRadius: "lg",
  borderWidth: 1,
  borderColor: "hairline",
  variants: {
    light: {
      true: {
        backgroundColor: "primary"
      }
    }
  }
});

// Storybook pins stories to the toolbar mode. Follow the Cyclone theme state,
// which `NavigationHeader.ThemeToggler` changes, like an app's root provider.
const StoryPage = ({ children }: { children: ReactNode }) => (
  <Theme name={`${useThemeMode() === "light" ? "light" : "dark"}_base`}>
    <StoryCanvas>
      {children}
      <StoryContent>
        <StorySection id="hero">
          <SizableText color="primary" fontSize="4xl" fontWeight="bold">
            Build what matters
          </SizableText>
          <SizableText color="ink" fontSize="lg" maxWidth={640}>
            Explore ideas, tools, and practical guidance for creating useful
            products with a thoughtful approach.
          </SizableText>
        </StorySection>
        <StorySection id="research" light={true}>
          <SizableText color="primary" fontSize="4xl" fontWeight="bold">
            Research and discovery
          </SizableText>
          <SizableText color="ink" fontSize="md" maxWidth={640}>
            Learn from new perspectives and turn early questions into clear
            directions through careful research and experimentation.
          </SizableText>
        </StorySection>
        <StorySection id="products">
          <SizableText color="primary" fontSize="4xl" fontWeight="bold">
            Products for every team
          </SizableText>
          <SizableText color="ink" fontSize="md" maxWidth={640}>
            Flexible tools help teams move from a first sketch to a finished
            experience while keeping the important details in view.
          </SizableText>
        </StorySection>
        <StorySection id="company">
          <SizableText color="primary" fontSize="4xl" fontWeight="bold">
            A long-term perspective
          </SizableText>
          <SizableText color="ink" fontSize="md" maxWidth={640}>
            We share what we learn, listen to the people who use our work, and
            keep improving the systems that support them.
          </SizableText>
        </StorySection>
      </StoryContent>
    </StoryCanvas>
  </Theme>
);

const StoryLogo = () => (
  <View alignItems="center" flexDirection="row" gap="xl">
    {/* Heights follow each SVG's viewBox aspect ratio (≈0.845 and ≈7.385). */}
    <StormLogoIcon width={34} height={30} />
    <StormLogoText width={140} />
  </View>
);

const storyActions = (
  <>
    <Button
      variant="outlined"
      rounded={true}
      flexGrow={0}
      width={96}
      size="10xl">
      <Button.Text>Log in</Button.Text>
    </Button>
    <Button
      variant="primary"
      rounded={true}
      flexGrow={0}
      width={100}
      size="10xl">
      <Button.Text>Get started</Button.Text>
    </Button>
  </>
);

const storyNavigation = (
  <NavigationHeader.Navigation>
    <NavigationHeader.Navigation.Item href="#research">
      Research
      <NavigationHeader.Navigation.Item.Group
        label="Explore Research"
        featured={true}>
        <NavigationHeader.Navigation.Item.Link href="#research-overview">
          Overview
        </NavigationHeader.Navigation.Item.Link>
        <NavigationHeader.Navigation.Item.Link href="#research-index">
          Research index
        </NavigationHeader.Navigation.Item.Link>
      </NavigationHeader.Navigation.Item.Group>
      <NavigationHeader.Navigation.Item.Group label="Latest advances">
        <NavigationHeader.Navigation.Item.Link href="#gpt-5">
          GPT-5
        </NavigationHeader.Navigation.Item.Link>
        <NavigationHeader.Navigation.Item.Link href="#reasoning">
          Reasoning
        </NavigationHeader.Navigation.Item.Link>
      </NavigationHeader.Navigation.Item.Group>
      <NavigationHeader.Navigation.Item.Group label="Safety">
        <NavigationHeader.Navigation.Item.Link href="#safety">
          Safety approach
        </NavigationHeader.Navigation.Item.Link>
        <NavigationHeader.Navigation.Item.Link href="#preparedness">
          Preparedness
        </NavigationHeader.Navigation.Item.Link>
      </NavigationHeader.Navigation.Item.Group>
    </NavigationHeader.Navigation.Item>
    <NavigationHeader.Navigation.Item href="#products">
      Products
      <NavigationHeader.Navigation.Item.Group
        label="Explore Products"
        featured={true}>
        <NavigationHeader.Navigation.Item.Link href="#products-overview">
          Overview
        </NavigationHeader.Navigation.Item.Link>
        <NavigationHeader.Navigation.Item.Link href="#chatgpt" active={true}>
          ChatGPT
        </NavigationHeader.Navigation.Item.Link>
        <NavigationHeader.Navigation.Item.Link href="#sora">
          Sora
        </NavigationHeader.Navigation.Item.Link>
      </NavigationHeader.Navigation.Item.Group>
      <NavigationHeader.Navigation.Item.Group label="Products">
        <NavigationHeader.Navigation.Item.Link href="#chatgpt-product">
          ChatGPT
        </NavigationHeader.Navigation.Item.Link>
        <NavigationHeader.Navigation.Item.Link href="#codex">
          Codex
        </NavigationHeader.Navigation.Item.Link>
        <NavigationHeader.Navigation.Item.Link href="#api-platform">
          API platform
        </NavigationHeader.Navigation.Item.Link>
      </NavigationHeader.Navigation.Item.Group>
      <NavigationHeader.Navigation.Item.Group label="Solutions">
        <NavigationHeader.Navigation.Item.Link href="#enterprise">
          Enterprise
        </NavigationHeader.Navigation.Item.Link>
        <NavigationHeader.Navigation.Item.Link href="#education">
          Education
        </NavigationHeader.Navigation.Item.Link>
        <NavigationHeader.Navigation.Item.Link href="#startups">
          Startups
        </NavigationHeader.Navigation.Item.Link>
      </NavigationHeader.Navigation.Item.Group>
    </NavigationHeader.Navigation.Item>
    <NavigationHeader.Navigation.Item href="#business">
      Business
    </NavigationHeader.Navigation.Item>
    <NavigationHeader.Navigation.Item href="#developers">
      Developers
    </NavigationHeader.Navigation.Item>
    <NavigationHeader.Navigation.Item href="#company">
      Company
    </NavigationHeader.Navigation.Item>
  </NavigationHeader.Navigation>
);

const storySocial = (
  <NavigationHeader.Social>
    <NavigationHeader.Social.Link
      href="https://github.com/storm-software"
      label="GitHub"
      icon={Github}
    />
    <NavigationHeader.Social.Link
      href="https://discord.gg/MQ6YVzakM5"
      label="Discord"
      icon={Discord}
    />
  </NavigationHeader.Social>
);

const storySections = [
  { id: "hero", content: "Build what matters" },
  { id: "research", content: "Research and discovery" },
  { id: "products", content: "Products for every team" },
  { id: "company", content: "A long-term perspective" }
];

const storySearch = (
  <NavigationHeader.Search
    search={(query: string) =>
      storySections
        .filter(section =>
          section.content.toLocaleLowerCase().includes(query.toLowerCase())
        )
        .map(section => ({ ...section, url: `#${section.id}` }))
    }
    defaultResults={storySections.map(section => ({
      ...section,
      url: `#${section.id}`
    }))}
  />
);

const meta = {
  title: "Blocks/NavigationHeader",
  component: NavigationHeader,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen"
  },
  args: {
    children: null
  },
  render: args => (
    <StoryPage>
      <NavigationHeader {...args}>
        <NavigationHeader.Logo>
          <StoryLogo />
        </NavigationHeader.Logo>
        {storyNavigation}
        {storySearch}
        <NavigationHeader.ThemeToggler />
        <NavigationHeader.Actions>{storyActions}</NavigationHeader.Actions>
        {storySocial}
      </NavigationHeader>
    </StoryPage>
  )
} satisfies Meta<typeof NavigationHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

/** The avatar opens Account, Sign out and the notification center; its dot marks unread notifications. */
export const SignedIn: Story = {
  render: args => (
    <StoryPage>
      <NavigationHeader {...args}>
        <NavigationHeader.Logo>
          <StoryLogo />
        </NavigationHeader.Logo>
        {storyNavigation}
        {storySearch}
        <NavigationHeader.ThemeToggler />
        <NavigationHeader.Account
          name="Dana Mireles"
          description="dana@northwind.com"
          notifications={{
            defaultNotifications: [
              {
                id: "1",
                type: "mention",
                actor: "Ana Reyes",
                action: "mentioned you in",
                target: "Q3 rollout plan",
                date: minutesAgo(12)
              },
              {
                id: "2",
                type: "review",
                actor: "Wei Chen",
                action: "requested review on",
                target: "Billing usage meter",
                date: minutesAgo(48)
              },
              {
                id: "3",
                type: "join",
                actor: "Maya Brooks",
                action: "joined",
                target: "Cedar Labs",
                date: minutesAgo(60 * 30),
                read: true
              }
            ]
          }}>
          <ContextMenu.Item value="account" onPress={fn()}>
            <ContextMenu.Item.Icon display="flex" alignItems="center">
              <Account size="2xl" color="currentColor" animated={true} />
            </ContextMenu.Item.Icon>
            <ContextMenu.Item.Label>Account</ContextMenu.Item.Label>
          </ContextMenu.Item>
          <ContextMenu.Item value="sign-out" theme="danger" onPress={fn()}>
            <ContextMenu.Item.Icon display="flex" alignItems="center">
              <Logout size="2xl" color="currentColor" animated={true} />
            </ContextMenu.Item.Icon>
            <ContextMenu.Item.Label>Sign out</ContextMenu.Item.Label>
          </ContextMenu.Item>
        </NavigationHeader.Account>
        {storySocial}
      </NavigationHeader>
    </StoryPage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The account menu loads lazily, and its content is portalled.
    const trigger = await canvas.findByRole(
      "button",
      { name: "Account, 2 unread notifications" },
      { timeout: 5000 }
    );

    await userEvent.click(trigger);
    await userEvent.click(
      await screen.findByRole("button", { name: "Sign out" })
    );
    await waitFor(async () =>
      expect(screen.queryByText("dana@northwind.com")).not.toBeInTheDocument()
    );

    await userEvent.click(trigger);
    await userEvent.click(
      await screen.findByRole("button", { name: "Notifications, 2 unread" })
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Mark all read" })
    );
    // The avatar's dot and count clear.
    await waitFor(async () =>
      expect(trigger).toHaveAttribute("aria-label", "Account")
    );

    // Back closes the notifications and reopens the account menu.
    await userEvent.click(await screen.findByRole("button", { name: "Back" }));
    await waitFor(async () =>
      expect(
        screen.queryByRole("button", { name: "Mark all read" })
      ).not.toBeInTheDocument()
    );
    await waitFor(async () =>
      expect(screen.getByText("dana@northwind.com")).toBeVisible()
    );
  }
};

export const Transparent: Story = {
  args: {
    variant: "transparent"
  }
};

export const Dotted: Story = {
  args: {
    variant: "dotted"
  }
};

export const TransparentAtTop: Story = {
  args: {
    transparentAtTop: true
  }
};

/** Sits at the top of the page and scrolls away with it. */
export const NotFixed: Story = {
  args: {
    fixed: false
  },
  play: async ({ canvasElement }) => {
    // Story tsconfigs have no DOM lib.
    const header = (
      canvasElement as unknown as {
        querySelector: (selector: string) => {
          getBoundingClientRect: () => { top: number };
        };
      }
    ).querySelector("header");
    const page = globalThis as unknown as {
      scrollTo: (x: number, y: number) => void;
    };

    page.scrollTo(0, 200);
    await waitFor(async () =>
      expect(header.getBoundingClientRect().top).toBe(-200)
    );
    page.scrollTo(0, 0);
  }
};

/** A banner above the bar, cut off from the top as the page scrolls down. */
export const WithBanner: Story = {
  render: args => (
    <StoryPage>
      <NavigationHeader {...args}>
        <NavigationHeader.Banner type="brand">
          <Banner.Icon />
          <Banner.Message>
            <Banner.Message.Title>Fernhill 4.0 is here.</Banner.Message.Title>
            Faster builds and a new theme editor.
          </Banner.Message>
          <Banner.Link href="#">Read the release</Banner.Link>
          <Banner.Close />
        </NavigationHeader.Banner>
        <NavigationHeader.Logo>
          <StoryLogo />
        </NavigationHeader.Logo>
        {storyNavigation}
        {storySearch}
        <NavigationHeader.ThemeToggler />
        <NavigationHeader.Actions>{storyActions}</NavigationHeader.Actions>
      </NavigationHeader>
    </StoryPage>
  ),
  play: async ({ canvasElement }) => {
    // Story tsconfigs have no DOM lib.
    type Box = {
      getBoundingClientRect: () => {
        top: number;
        bottom: number;
        height: number;
      };
    };
    const header = (
      canvasElement as unknown as { querySelector: (selector: string) => Box }
    ).querySelector("header");
    const link = within(canvasElement).getByText(
      "Read the release"
    ) as unknown as Box;
    const page = globalThis as unknown as {
      scrollTo: (x: number, y: number) => void;
    };
    // The header slides up with the page, up to the banner's height.
    page.scrollTo(0, 10);
    await waitFor(async () =>
      expect(header.getBoundingClientRect().top).toBeCloseTo(-10, 0)
    );
    page.scrollTo(0, 1000);
    await waitFor(async () => {
      expect(header.getBoundingClientRect().top).toBeLessThan(-10);
      expect(link.getBoundingClientRect().bottom).toBeLessThanOrEqual(0);
    });
    page.scrollTo(0, 0);
  }
};

export const Compact: Story = {
  parameters: {
    viewport: {
      defaultViewport: "mobile2"
    }
  }
};

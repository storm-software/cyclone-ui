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
import { HeadingLargeText, HeadingSmallText } from "@cyclone-ui/heading-text";
import {
  Account,
  AlertCircle,
  BackupRestore,
  Bell,
  Close,
  Cog,
  DocumentReport,
  Email,
  Folder,
  Grid3,
  Home,
  Lightning,
  Plus,
  QuestionCircle,
  Search
} from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { styled, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useId } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AdminPage, useAdminPagePanel, useAdminPageSideNav, useAdminPageSkipLink } from "./AdminPage";

const StoryNavItemFrame = styled(View, {
  render: "a",
  flexDirection: "row",
  alignItems: "center",
  gap: "2xl",
  paddingHorizontal: "2xl",
  paddingVertical: "xl",
  borderRadius: "md",
  backgroundColor: "transparent hover:canvas",
  variants: {
    active: {
      true: {
        backgroundColor: "canvas"
      }
    }
  } as const
});

const StoryNavItem = ({
  icon,
  active,
  children
}: {
  icon: ReactNode;
  active?: boolean;
  children: ReactNode;
}) => (
  <StoryNavItemFrame
    {...{ href: `#${String(children).toLowerCase().replace(/\s+/g, "-")}` }}
    style={{ textDecorationLine: "none" }}
    active={active}
    aria-current={active ? "page" : undefined}>
    {icon}
    <BodyText
      render="span"
      size="sm"
      color={active ? "emphasis" : "ink"}
      fontWeight={active ? "600" : undefined}>
      {children}
    </BodyText>
  </StoryNavItemFrame>
);

const StoryNavGroupLabel = styled(BodyText, {
  render: "span",
  size: "sm",
  color: "subtle",
  paddingHorizontal: "2xl",
  paddingTop: "4xl",
  paddingBottom: "lg"
});

const StoryIconButton = ({
  label,
  children,
  onPress
}: {
  label: string;
  children: ReactNode;
  onPress?: () => void;
}) => (
  <Button
    aria-label={label}
    variant="ghost"
    circular={true}
    flexGrow={0}
    size="9xl"
    onPress={onPress}>
    <Button.Icon>{children}</Button.Icon>
  </Button>
);

const StoryLogo = () => (
  <View alignItems="center" flexDirection="row" gap="xl">
    <View
      width={28}
      height={28}
      alignItems="center"
      justifyContent="center"
      backgroundColor="primary"
      borderRadius="full">
      <Lightning size={14} color="on-primary" variant="filled" />
    </View>
    <BodyText render="span" color="emphasis" fontWeight="700">
      Storm
    </BodyText>
  </View>
);

const StorySearch = () => (
  <View
    width="100%"
    maxWidth={520}
    height={36}
    alignItems="center"
    flexDirection="row"
    gap="xl"
    paddingHorizontal="3xl"
    backgroundColor="canvas"
    borderWidth={1}
    borderColor="hairline"
    borderRadius={1000}
    display="flex max-md:none">
    <Search aria-hidden={true} size={16} color="subtle" />
    <BodyText render="span" size="sm" color="subtle">
      Search
    </BodyText>
  </View>
);

const StoryPanelToggle = () => {
  const panel = useAdminPagePanel();

  return (
    <StoryIconButton
      label={panel.open ? "Close details" : "Open details"}
      onPress={panel.toggle}>
      <AlertCircle aria-hidden={true} animated={true} />
    </StoryIconButton>
  );
};

const StoryTopNav = ({ panelToggle = false }: { panelToggle?: boolean }) => (
  <AdminPage.TopNav>
    <AdminPage.TopNav.Start>
      <AdminPage.SideNavToggle />
      <StoryLogo />
    </AdminPage.TopNav.Start>
    <AdminPage.TopNav.Middle>
      <StorySearch />
      <View display="flex max-md:none">
        <Button size="9xl" rounded={true} flexGrow={0}>
          <Button.Icon>
            <Plus aria-hidden={true} />
          </Button.Icon>
          <Button.Text>Create</Button.Text>
        </Button>
      </View>
      <View display="none max-md:flex">
        <StoryIconButton label="Create">
          <Plus aria-hidden={true} />
        </StoryIconButton>
      </View>
    </AdminPage.TopNav.Middle>
    <AdminPage.TopNav.End>
      {panelToggle ? <StoryPanelToggle /> : null}
      <StoryIconButton label="Notifications">
        <Bell aria-hidden={true} />
      </StoryIconButton>
      <StoryIconButton label="Help">
        <QuestionCircle aria-hidden={true} />
      </StoryIconButton>
      <StoryIconButton label="Your profile">
        <Account aria-hidden={true} />
      </StoryIconButton>
    </AdminPage.TopNav.End>
  </AdminPage.TopNav>
);

const storyProjects = [
  "Cyclone UI",
  "Storm Stack",
  "Acidic",
  "Power Plant",
  "Razorwind",
  "Shell Shock",
  "Mindctl",
  "Storm Ops"
];

const StorySideNav = () => (
  <AdminPage.SideNav>
    <AdminPage.SideNav.Header>
      <View alignItems="center" flexDirection="row" gap="2xl">
        <View
          width={32}
          height={32}
          alignItems="center"
          justifyContent="center"
          backgroundColor="secondary"
          borderRadius="md">
          <Grid3 aria-hidden={true} size={18} color="primary" />
        </View>
        <View>
          <BodyText render="span" size="sm" color="emphasis" fontWeight="600">
            Cyclone UI
          </BodyText>
          <BodyText render="span" size="sm" color="subtle">
            Design system
          </BodyText>
        </View>
      </View>
    </AdminPage.SideNav.Header>
    <AdminPage.SideNav.Body>
      <StoryNavItem icon={<Home aria-hidden={true} size={18} />} active={true}>
        Overview
      </StoryNavItem>
      <StoryNavItem icon={<Email aria-hidden={true} size={18} />}>
        Inbox
      </StoryNavItem>
      <StoryNavItem icon={<DocumentReport aria-hidden={true} size={18} />}>
        Reports
      </StoryNavItem>
      <StoryNavItem icon={<BackupRestore aria-hidden={true} size={18} />}>
        Recent
      </StoryNavItem>
      <StoryNavGroupLabel>Projects</StoryNavGroupLabel>
      {storyProjects.map(project => (
        <StoryNavItem
          key={project}
          icon={<Folder aria-hidden={true} size={18} />}>
          {project}
        </StoryNavItem>
      ))}
    </AdminPage.SideNav.Body>
    <AdminPage.SideNav.Footer>
      <StoryNavItem icon={<Cog aria-hidden={true} size={18} />}>
        Settings
      </StoryNavItem>
    </AdminPage.SideNav.Footer>
    <AdminPage.SideNav.Splitter />
  </AdminPage.SideNav>
);

const StorySection = styled(View, {
  flexDirection: "column",
  gap: "2xl",
  padding: "7xl max-md:4xl",
  backgroundColor: "surface",
  borderWidth: 1,
  borderColor: "hairline",
  borderRadius: "container"
});

const storySections = [
  {
    title: "Release readiness",
    body: "Track the components that are ready to publish, the ones still in review, and anything blocked on an upstream fix."
  },
  {
    title: "Design tokens",
    body: "Colors, typography and spacing come from the shared token set, so every application built on this layout looks and feels the same."
  },
  {
    title: "Accessibility",
    body: "Every layout area is a landmark, and the skip links at the top of the page jump straight to each one. Press Tab to see them."
  },
  {
    title: "Responsive behavior",
    body: "Below 1024px the side nav and panel become overlays, and main always scrolls with the document."
  },
  {
    title: "Resizing",
    body: "Drag the edge of the side nav or panel, or focus the edge and use the arrow keys. Double-click the side nav's edge to collapse it."
  },
  {
    title: "Recent activity",
    body: "Pull requests, releases and comments from across the workspace appear here as they happen."
  }
];

const StoryMain = ({
  fixed,
  children
}: {
  fixed?: boolean;
  children?: ReactNode;
}) => (
  <AdminPage.Main fixed={fixed}>
    <AdminPage.Main.Header>
      <HeadingLargeText flexGrow={1}>Overview</HeadingLargeText>
      <Button variant="ghost" size="9xl" flexGrow={0}>
        <Button.Text>Share</Button.Text>
      </Button>
    </AdminPage.Main.Header>
    <AdminPage.Main.Content>
      {children}
      {storySections.map(section => (
        <StorySection key={section.title}>
          <HeadingSmallText>{section.title}</HeadingSmallText>
          <BodyText>{section.body}</BodyText>
        </StorySection>
      ))}
    </AdminPage.Main.Content>
  </AdminPage.Main>
);

const StoryPanel = () => {
  const panel = useAdminPagePanel();

  return (
    <AdminPage.Panel label="Details">
      <AdminPage.Panel.Header>
        <View alignItems="center" flexDirection="row" gap="2xl">
          <HeadingSmallText flexGrow={1}>Details</HeadingSmallText>
          <StoryIconButton
            label="Close details"
            onPress={() => panel.setOpen(false)}>
            <Close aria-hidden={true} />
          </StoryIconButton>
        </View>
      </AdminPage.Panel.Header>
      <AdminPage.Panel.Body>
        <BodyText size="sm">
          The panel sits beside main on desktop and over it on smaller screens.
          Drag its edge to resize it.
        </BodyText>
        {storySections.map(section => (
          <View key={section.title} gap="md" paddingTop="4xl">
            <BodyText size="sm" color="emphasis" fontWeight="600">
              {section.title}
            </BodyText>
            <BodyText size="sm">{section.body}</BodyText>
          </View>
        ))}
      </AdminPage.Panel.Body>
      <AdminPage.Panel.Splitter />
    </AdminPage.Panel>
  );
};

const StoryBanner = () => (
  <AdminPage.Banner>
    <BodyText render="span" size="sm" color="on-primary">
      Scheduled maintenance starts Saturday at 02:00 UTC.
    </BodyText>
  </AdminPage.Banner>
);

const meta = {
  title: "Blocks/AdminPage",
  component: AdminPage,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    // The layout is fixed to the viewport, so each docs example needs its own frame.
    docs: {
      story: {
        inline: false,
        iframeHeight: 640
      }
    }
  },
  args: {
    children: null
  },
  render: args => (
    <AdminPage {...args}>
      <StoryTopNav />
      <StorySideNav />
      <StoryMain />
    </AdminPage>
  )
} satisfies Meta<typeof AdminPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The side nav starts expanded on desktop and collapsed below 1024px.
const isDesktopCanvas = () =>
  (
    globalThis as unknown as {
      matchMedia: (query: string) => { matches: boolean };
    }
  ).matchMedia("(min-width: 1024px)").matches;

const expectSideNavExpanded = async (
  canvasElement: HTMLElement,
  expanded: boolean
) => {
  const canvas = within(canvasElement);

  // `useMedia` reports mobile on the first render, so the toggle settles
  // into the desktop state just after mount.
  await waitFor(async () =>
    expect(canvas.getByRole("button", { name: /sidebar$/ })).toHaveAttribute(
      "aria-expanded",
      String(expanded)
    )
  );
  // A hidden element has no accessible name, so the collapsed side nav can
  // only be found without one.
  await waitFor(async () =>
    expanded
      ? expect(
          canvas.getByRole("navigation", { name: "Sidebar" })
        ).toBeVisible()
      : expect(
          canvas.getByRole("navigation", { hidden: true })
        ).not.toBeVisible()
  );
};

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const expanded = isDesktopCanvas();

    await expectSideNavExpanded(canvasElement, expanded);

    const toggle = within(canvasElement).getByRole("button", {
      name: /sidebar$/
    });

    await expect(toggle).toHaveAccessibleName(
      expanded ? "Collapse sidebar" : "Expand sidebar"
    );

    await userEvent.click(toggle);
    await expectSideNavExpanded(canvasElement, !expanded);
    await expect(toggle).toHaveAccessibleName(
      expanded ? "Expand sidebar" : "Collapse sidebar"
    );

    await userEvent.click(toggle);
    await expectSideNavExpanded(canvasElement, expanded);
  }
};

export const WithBanner: Story = {
  render: args => (
    <AdminPage {...args}>
      <StoryBanner />
      <StoryTopNav />
      <StorySideNav />
      <StoryMain />
    </AdminPage>
  )
};

export const WithPanel: Story = {
  render: args => (
    <AdminPage {...args}>
      <StoryTopNav panelToggle={true} />
      <StorySideNav />
      <StoryMain />
      <StoryPanel />
    </AdminPage>
  )
};

/** Hover the toggle button to open the collapsed side nav as a flyout. */
export const CollapsedSideNav: Story = {
  args: {
    defaultSideNavCollapsed: true
  }
};

/** Press `Ctrl` + `[` to toggle the side nav. */
export const KeyboardShortcut: Story = {
  args: {
    sideNavShortcutEnabled: true
  },
  play: async ({ canvasElement }) => {
    const expanded = isDesktopCanvas();

    await expectSideNavExpanded(canvasElement, expanded);

    // `[[` types a literal `[`; a single one opens a key code descriptor.
    await userEvent.keyboard("{Control>}[[{/Control}");
    await expectSideNavExpanded(canvasElement, !expanded);

    await userEvent.keyboard("{Control>}[[{/Control}");
    await expectSideNavExpanded(canvasElement, expanded);
  }
};

/** On desktop, main has its own scroll container instead of scrolling the document. */
export const FixedMain: Story = {
  render: args => (
    <AdminPage {...args}>
      <StoryTopNav />
      <StorySideNav />
      <StoryMain fixed={true} />
    </AdminPage>
  )
};

const StoryCustomSkipLink = () => {
  const id = useId();

  useAdminPageSkipLink(id, "Release checklist");

  return (
    <StorySection id={id}>
      <HeadingSmallText>Release checklist</HeadingSmallText>
      <BodyText>
        This section registered its own skip link. Press Tab to see it at the
        end of the list.
      </BodyText>
    </StorySection>
  );
};

export const CustomSkipLink: Story = {
  render: args => (
    <AdminPage {...args}>
      <StoryTopNav />
      <StorySideNav />
      <StoryMain>
        <StoryCustomSkipLink />
      </StoryMain>
    </AdminPage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.tab();
    await expect(
      await canvas.findByRole("link", { name: "Main content" })
    ).toHaveFocus();
    await expect(
      canvas.getByRole("link", { name: "Release checklist" })
    ).toBeVisible();
  }
};

const StoryExpandSideNavButton = () => {
  const sideNav = useAdminPageSideNav();

  return (
    <StorySection>
      <HeadingSmallText>Take the tour</HeadingSmallText>
      <BodyText>
        Starting the tour expands the side nav first, so its first step can
        point at it.
      </BodyText>
      <Button flexGrow={0} alignSelf="flex-start" onPress={sideNav.expand}>
        <Button.Text>Start tour</Button.Text>
      </Button>
    </StorySection>
  );
};

/** `useAdminPageSideNav` controls the side nav from anywhere inside `<AdminPage>`. */
export const ExpandSideNavFromHook: Story = {
  args: {
    defaultSideNavCollapsed: true
  },
  render: args => (
    <AdminPage {...args}>
      <StoryTopNav />
      <StorySideNav />
      <StoryMain>
        <StoryExpandSideNavButton />
      </StoryMain>
    </AdminPage>
  )
};

/** Below 1024px the side nav and panel open over main. */
export const Mobile: Story = {
  parameters: {
    viewport: {
      defaultViewport: "mobile2"
    }
  },
  render: args => (
    <AdminPage {...args}>
      <StoryTopNav panelToggle={true} />
      <StorySideNav />
      <StoryMain />
      <StoryPanel />
    </AdminPage>
  ),
  args: {
    defaultPanelOpen: false
  }
};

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
import { Card } from "@cyclone-ui/card";
import { Container } from "@cyclone-ui/container";
import type { DataTableProps } from "@cyclone-ui/data-table";
import {
  DataTable,
  DataTableCell,
  DataTableHeader
} from "@cyclone-ui/data-table";
import { HeadingText } from "@cyclone-ui/heading-text";
import {
  Account,
  Bell,
  Cog,
  Document,
  Folder,
  Grid3,
  Mailbox
} from "@cyclone-ui/icons";
import { NavigationSidebar } from "@cyclone-ui/navigation-sidebar";
import { Tag } from "@cyclone-ui/tag";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { XStack, YStack } from "@tamagui/stacks";
import type { ReactNode } from "react";

/**
 * The compositions that are too large to render in a guideline. Each story is
 * captured to `assets/guidelines/<story>.webp` by `pnpm guideline-images`.
 */
const meta: Meta = {
  title: "Docs/GuidelineImages",
  // Only the capture script reads these stories.
  tags: ["!dev", "!autodocs", "!test"],
  parameters: { layout: "fullscreen" }
};

export default meta;

type Story = StoryObj;

const Frame = ({ children }: { children: ReactNode }) => (
  <YStack
    data-guideline-image={true}
    width={960}
    padding="8xl"
    gap="8xl"
    backgroundColor="canvas">
    {children}
  </YStack>
);

const Action = ({
  children,
  primary
}: {
  children: string;
  primary?: boolean;
}) => (
  <Button flexGrow={0} variant={primary ? "primary" : undefined}>
    <Button.Text>{children}</Button.Text>
  </Button>
);

const Summary = ({
  title,
  children,
  ...rest
}: {
  title: string;
  children: string;
  width?: number;
  marginLeft?: number;
}) => (
  <YStack {...rest}>
    <Card>
      <Card.Header>
        <Card.Header.Heading>{title}</Card.Header.Heading>
      </Card.Header>
      <Card.Body>{children}</Card.Body>
    </Card>
  </YStack>
);

export const LayoutPrefer: Story = {
  render: () => (
    <Frame>
      <XStack justifyContent="space-between" alignItems="center" gap="6xl">
        <YStack gap="sm" flex={1}>
          <HeadingText level={2}>Atlas</HeadingText>
          <BodyText color="subtle">The storefront for the Atlas team.</BodyText>
        </YStack>
        <Action primary={true}>Deploy</Action>
      </XStack>
      <XStack gap="4xl">
        <Summary width={284} title="Production">
          Deployed 2 hours ago.
        </Summary>
        <Summary width={284} title="Preview">
          3 open branches.
        </Summary>
        <Summary width={284} title="Usage">
          42% of the plan.
        </Summary>
      </XStack>
    </Frame>
  )
};

export const LayoutAvoid: Story = {
  render: () => (
    <Frame>
      <XStack gap="lg" flexWrap="wrap">
        <Action primary={true}>Deploy</Action>
        <Action primary={true}>Invite</Action>
        <Action primary={true}>Upgrade</Action>
        <Action primary={true}>Share</Action>
      </XStack>
      <YStack gap="sm">
        <Summary width={520} title="Production">
          Deployed 2 hours ago.
        </Summary>
        <XStack gap="10xl" marginLeft={90}>
          <Summary width={260} title="Preview">
            3 open branches.
          </Summary>
          <Summary width={380} title="Usage">
            42% of the plan.
          </Summary>
        </XStack>
      </YStack>
    </Frame>
  )
};

const DialogSurface = ({
  heading,
  body,
  actions
}: {
  heading: string;
  body: string;
  actions: ReactNode;
}) => (
  <Frame>
    <Container
      variant="elevated"
      shadowStyle="elevated"
      alignSelf="center"
      width={480}
      padding="8xl"
      gap="4xl">
      <HeadingText level={4}>{heading}</HeadingText>
      <BodyText color="subtle">{body}</BodyText>
      <XStack gap="xl" justifyContent="flex-end">
        {actions}
      </XStack>
    </Container>
  </Frame>
);

export const DialogsPrefer: Story = {
  render: () => (
    <DialogSurface
      heading="Remove Dana from Atlas?"
      body="Dana can no longer open the project. You can invite them again later."
      actions={
        <>
          <Action>Cancel</Action>
          <Button flexGrow={0} variant="primary" theme="danger">
            <Button.Text>Remove member</Button.Text>
          </Button>
        </>
      }
    />
  )
};

export const DialogsAvoid: Story = {
  render: () => (
    <DialogSurface
      heading="Are you sure?"
      body="This action will be performed."
      actions={
        <>
          <Action>No</Action>
          <Action primary={true}>Yes</Action>
        </>
      }
    />
  )
};

interface Invoice {
  id: string;
  customer: string;
  status: "Paid" | "Due" | "Overdue";
  due: string;
  timestamp: string;
  amount: string;
  raw: string;
}

const STATUS_THEMES = {
  Paid: "success",
  Due: "info",
  Overdue: "danger"
} as const;

const invoices: Invoice[] = [
  {
    id: "in_9f3a71c2",
    customer: "Northwind",
    status: "Paid",
    due: "May 2",
    timestamp: "2026-05-02T00:00:00Z",
    amount: "$1,200.00",
    raw: "1200"
  },
  {
    id: "in_1b7de004",
    customer: "Contoso",
    status: "Due",
    due: "May 14",
    timestamp: "2026-05-14T00:00:00Z",
    amount: "$86.50",
    raw: "86.5"
  },
  {
    id: "in_c55e9d18",
    customer: "Fabrikam",
    status: "Overdue",
    due: "Apr 20",
    timestamp: "2026-04-20T00:00:00Z",
    amount: "$940.00",
    raw: "940"
  },
  {
    id: "in_7aa20f6b",
    customer: "Tailspin",
    status: "Paid",
    due: "Apr 11",
    timestamp: "2026-04-11T00:00:00Z",
    amount: "$15,310.25",
    raw: "15310.25"
  }
];

type InvoiceColumns = DataTableProps<Invoice>["options"]["columns"];

const preferColumns: InvoiceColumns = [
  { accessorKey: "customer", header: DataTableHeader, cell: DataTableCell },
  {
    accessorKey: "status",
    header: DataTableHeader,
    cell: info => (
      <Tag theme={STATUS_THEMES[info.getValue() as Invoice["status"]]}>
        <Tag.Text>{info.getValue() as string}</Tag.Text>
      </Tag>
    )
  },
  { accessorKey: "due", header: DataTableHeader, cell: DataTableCell },
  {
    accessorKey: "amount",
    header: context => (
      <XStack width="100%" justifyContent="flex-end">
        <DataTableHeader {...context} />
      </XStack>
    ),
    cell: info => (
      <XStack width="100%" justifyContent="flex-end">
        <BodyText size="sm">{info.getValue() as string}</BodyText>
      </XStack>
    )
  }
];

const avoidColumns: InvoiceColumns = [
  { accessorKey: "id", header: DataTableHeader, cell: DataTableCell },
  { accessorKey: "timestamp", header: DataTableHeader, cell: DataTableCell },
  {
    accessorKey: "raw",
    id: "amount",
    header: DataTableHeader,
    cell: DataTableCell
  },
  {
    id: "actions",
    header: DataTableHeader,
    cell: () => (
      <XStack gap="xs">
        {["View", "Edit", "Delete"].map(label => (
          <Button key={label} size="sm" variant="primary" flexGrow={0}>
            <Button.Text>{label}</Button.Text>
          </Button>
        ))}
      </XStack>
    )
  }
];

export const TablesPrefer: Story = {
  render: () => (
    <Frame>
      <DataTable<Invoice>
        options={{ data: invoices, columns: preferColumns }}
      />
    </Frame>
  )
};

export const TablesAvoid: Story = {
  render: () => (
    <Frame>
      <DataTable<Invoice> options={{ data: invoices, columns: avoidColumns }} />
    </Frame>
  )
};

const icon = (Icon: typeof Document) => (
  <Icon aria-hidden={true} size={16} color="currentColor" />
);

export const NavigationPrefer: Story = {
  render: () => (
    <Frame>
      <YStack alignSelf="center" width={280} height={380}>
        <NavigationSidebar bordered={true} aria-label="Product">
          <NavigationSidebar.Body>
            <NavigationSidebar.Group label="Workspace">
              <NavigationSidebar.Item
                href="#boards"
                icon={icon(Grid3)}
                active={true}>
                Boards
              </NavigationSidebar.Item>
              <NavigationSidebar.Item href="#inbox" icon={icon(Mailbox)}>
                Inbox
              </NavigationSidebar.Item>
              <NavigationSidebar.Item href="#files" icon={icon(Folder)}>
                Files
              </NavigationSidebar.Item>
            </NavigationSidebar.Group>
            <NavigationSidebar.Group label="Account">
              <NavigationSidebar.Item href="#profile" icon={icon(Account)}>
                Profile
              </NavigationSidebar.Item>
              <NavigationSidebar.Item href="#alerts" icon={icon(Bell)}>
                Alerts
              </NavigationSidebar.Item>
              <NavigationSidebar.Item href="#settings" icon={icon(Cog)}>
                Settings
              </NavigationSidebar.Item>
            </NavigationSidebar.Group>
          </NavigationSidebar.Body>
        </NavigationSidebar>
      </YStack>
    </Frame>
  )
};

const UNCLEAR_ITEMS = [
  "Home",
  "Dashboard",
  "Main board",
  "Boards (new)",
  "Items",
  "Other items",
  "Data",
  "Misc",
  "Config",
  "Options",
  "Preferences"
];

export const NavigationAvoid: Story = {
  render: () => (
    <Frame>
      <YStack alignSelf="center" width={280} height={520}>
        <NavigationSidebar bordered={true} aria-label="Product">
          <NavigationSidebar.Body>
            <NavigationSidebar.Group label="Menu">
              {UNCLEAR_ITEMS.map(label => (
                <NavigationSidebar.Item
                  key={label}
                  href={`#${label}`}
                  icon={icon(Document)}>
                  {label}
                </NavigationSidebar.Item>
              ))}
            </NavigationSidebar.Group>
          </NavigationSidebar.Body>
        </NavigationSidebar>
      </YStack>
    </Frame>
  )
};

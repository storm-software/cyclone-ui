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
import {
  Briefcase,
  CloseSquare,
  ConfirmCircle,
  Download,
  EmailArrowRight,
  Pause
} from "@cyclone-ui/icons";
import { TableCellText, TableTagsCell } from "@cyclone-ui/table";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { createColumnHelper } from "@tanstack/react-table";
import type { ComponentType } from "react";
import {
  expect,
  fireEvent,
  fn,
  screen,
  userEvent,
  waitFor,
  within
} from "storybook/test";
import type { DataTableOptions, DataTableProps } from "./DataTable";
import {
  createDataTableExpandColumn,
  DataTable,
  DataTableCell,
  DataTableHeader
} from "./DataTable";
import { DataTableAvatarCell } from "./DataTableCells";

// Stories only pass `data`; the custom `render` below supplies `columns`.
type DataTableStoryArgs = Omit<DataTableProps<Person>, "options"> & {
  options: Partial<DataTableOptions<Person>>;
};

const meta: Meta<DataTableStoryArgs> = {
  title: "Tables/DataTable",
  component: DataTable as unknown as ComponentType<DataTableStoryArgs>,
  tags: ["autodocs"],
  render: ({ options, ...props }: any) => {
    return (
      <DataTable<Person>
        alignCells={{ x: "start", y: "center" }}
        alignHeaderCells={{ x: "start", y: "center" }}
        marginBottom="20px"
        options={{
          ...options,
          columns
        }}
        {...props}
      />
    );
  }
} satisfies Meta<DataTableStoryArgs>;

export default meta;

type Story = StoryObj<DataTableStoryArgs>;

interface Person {
  fullName: string;
  userName: string;
  age: number;
  visits: number;
  status: string;
  role: string;
  avatar?: string;
}

const defaultData: Person[] = [
  {
    fullName: "Sara Smith",
    userName: "@harry",
    age: 24,
    visits: 100,
    status: "Offline",
    role: "Admin"
  },
  {
    fullName: "Andy loren",
    userName: "@andy_dev",
    age: 40,
    visits: 40,
    status: "Active",
    role: "Member"
  },
  {
    fullName: "Bob marley",
    userName: "@massouddd",
    age: 45,
    visits: 20,
    status: "Active",
    role: "Admin"
  },
  {
    fullName: "Adam henry",
    userName: "@john",
    age: 24,
    visits: 100,
    status: "Active",
    role: "Admin"
  },
  {
    fullName: "Andy loren",
    userName: "@andy",
    age: 40,
    visits: 40,
    status: "Offline",
    role: "Member"
  },
  {
    fullName: "Massoud karimi",
    userName: "@massoud",
    age: 45,
    visits: 20,
    status: "Active",
    role: "Member"
  },
  {
    fullName: "John",
    userName: "@john",
    age: 24,
    visits: 100,
    status: "Active",
    role: "Admin"
  },
  {
    fullName: "Andy Doe",
    userName: "@andy",
    age: 40,
    visits: 40,
    status: "Offline",
    role: "Admin"
  },
  {
    fullName: "Preston bennet",
    userName: "@outworld",
    age: 45,
    visits: 20,
    status: "Active",
    role: "Admin"
  },
  {
    fullName: "Jack anderson",
    userName: "@j_anderson",
    age: 45,
    visits: 20,
    status: "Offline",
    role: "Member"
  },
  {
    fullName: "John peterson",
    userName: "@john",
    age: 24,
    visits: 100,
    status: "Active",
    role: "Member"
  },
  {
    fullName: "Tommy resse",
    userName: "@tommy",
    age: 40,
    visits: 40,
    status: "Offline",
    role: "Member"
  },
  {
    fullName: "Manuel loren",
    userName: "@manuel",
    age: 40,
    visits: 40,
    status: "Offline",
    role: "Admin"
  }
].map((row, index) => ({
  ...row,
  avatar: `https://i.pravatar.cc/150?img=${index + 1}`
}));

const columnHelper = createColumnHelper<Person>();

const StatusButton = ({ status }: { status: string }) => {
  return (
    <View
      borderRadius={1000_000_000}
      backgroundColor="primary"
      height="6xl"
      paddingHorizontal="xl"
      alignItems="center"
      justifyContent="center"
      theme={status?.toLocaleLowerCase() === "active" ? "success" : "danger"}
      themeShallow={true}>
      <TableCellText size="xxs" color="on-primary" paddingVertical="md">
        {status}
      </TableCellText>
    </View>
  );
};

const columns = [
  columnHelper.accessor(
    row => ({
      fullName: row.fullName,
      userName: row.userName,
      image: row.avatar,
      role: row.role
    }),
    {
      // Hover or focus an avatar for a card about the person.
      cell: info => {
        const { fullName, userName, image, role } = info.getValue();

        return (
          <DataTableAvatarCell
            name={fullName}
            description={userName}
            src={image}
            size="md"
            details={{
              username: userName.replace(/^@/, ""),
              items: [{ icon: Briefcase, label: role }]
            }}
          />
        );
      },
      header: DataTableHeader,
      id: "user_base",
      meta: { facetFn: (data: Person) => data.userName }
    }
  ),
  columnHelper.accessor("age", {
    header: DataTableHeader,
    cell: DataTableCell,
    enableColumnFilter: true,
    footer: info => info.column.id
  }),
  columnHelper.accessor("status", {
    header: DataTableHeader,
    footer: info => info.column.id,
    cell: info => {
      const val = info.renderValue();

      return <StatusButton status={val?.toLocaleLowerCase() ?? ""} />;
    }
  }),
  columnHelper.accessor("role", {
    header: DataTableHeader,
    cell: DataTableCell,
    footer: info => info.column.id
  })
];

export const Base: Story = {
  args: {
    options: {
      data: defaultData
    }
  }
};

export const Brand: Story = {
  args: {
    theme: "brand",
    options: {
      data: defaultData
    }
  }
};

export const TitleCaseHeaders: Story = {
  args: {
    options: {
      data: defaultData
    },
    uppercase: false
  }
};

export const Resizable: Story = {
  args: {
    options: {
      data: defaultData
    },
    resizable: true
  }
};

export const Reorderable: Story = {
  args: {
    options: {
      data: defaultData,
      enableRowSelection: true
    },
    pageSize: 5,
    reorderable: true,
    resizable: true
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const headers = () =>
      canvas.getAllByRole<
        HTMLElement & {
          dataset: { columnId?: string };
        }
      >("columnheader");
    const header = (id: string) =>
      headers().find(cell => cell.dataset.columnId === id)!;
    const headerIds = () => headers().map(cell => cell.dataset.columnId);

    // Story tsconfigs have no DOM lib.
    const dataTransfer = new (globalThis as any).DataTransfer();
    await fireEvent.dragStart(header("role"), { dataTransfer });
    await fireEvent.dragOver(header("user_base"), { dataTransfer });
    await fireEvent.drop(header("user_base"), { dataTransfer });
    await fireEvent.dragEnd(header("role"), { dataTransfer });

    await waitFor(async () =>
      expect(headerIds()).toEqual([
        "__selection",
        "role",
        "user_base",
        "age",
        "status"
      ])
    );
  }
};

export const RowSelection: Story = {
  args: {
    options: {
      data: defaultData,
      enableRowSelection: true
    },
    pageSize: 5
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Story tsconfigs have no DOM lib.
    const header = canvas
      .getAllByRole<any>("columnheader")
      .find(cell => cell.dataset.columnId === "user_base");

    await userEvent.click(header.querySelector("button"));

    // "@john" is shared by three rows with different full names.
    await userEvent.click(
      await screen.findByRole("checkbox", { name: "@john (3)" })
    );

    await waitFor(async () => expect(canvas.getByText("3 rows")).toBeTruthy());
  }
};

const onHold = fn();
const onExport = fn();

export const SelectionActions: Story = {
  args: {
    options: {
      data: defaultData,
      enableRowSelection: true
    },
    pageSize: 5
  },
  render: ({ options, ...props }: any) => (
    <DataTable<Person> {...props} options={{ ...options, columns }}>
      <DataTable.SelectionAction<Person>
        icon={<Pause size="2xl" />}
        onAction={onHold}>
        Hold
      </DataTable.SelectionAction>
      <DataTable.SelectionAction<Person>
        icon={<Download size="2xl" />}
        onAction={onExport}>
        Export
      </DataTable.SelectionAction>
    </DataTable>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Select row 1" })
    );
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Select row 3" })
    );
    await expect(await canvas.findByText("2 selected")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Export" }));
    await expect(onExport).toHaveBeenCalledWith([
      expect.objectContaining({ index: 0 }),
      expect.objectContaining({ index: 2 })
    ]);

    await userEvent.click(
      canvas.getByRole("button", { name: "Clear selection" })
    );
    await waitFor(async () =>
      expect(canvas.queryByText("2 selected")).not.toBeInTheDocument()
    );
  }
};

export const Pagination: Story = {
  args: {
    options: {
      data: [
        ...defaultData,
        ...defaultData,
        ...defaultData,
        ...defaultData,
        ...defaultData
      ]
    },
    pageSize: 5
  },
  // The footer is centered once it wraps onto more lines (small screens), and
  // otherwise spans the table.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    let row = canvas.getByRole("button", { name: "Next" });
    while (getComputedStyle(row).flexWrap !== "wrap") {
      row = row.parentElement!;
    }

    await waitFor(async () => {
      const items = [...row.children].map(item => item.getBoundingClientRect());
      const wrapped = items.at(-1)!.top >= items[0]!.bottom;

      await expect(getComputedStyle(row).justifyContent === "center").toBe(
        wrapped
      );
    });
  }
};

export const Card: Story = {
  args: {
    options: {
      data: defaultData,
      enableRowSelection: true
    },
    variant: "card",
    pageSize: 5
  }
};

export const StickyHeader: Story = {
  args: {
    options: { data: [...defaultData, ...defaultData] },
    stickyHeader: true,
    maxHeight: 360
  },
  play: async ({ canvasElement }) => {
    // Story tsconfigs have no DOM lib.
    const root = canvasElement as any;
    const header = root.querySelector("thead");
    const scroller = root.querySelector(".cyclone-scroll-view");
    const top = header.getBoundingClientRect().top;

    scroller.scrollTop = 300;
    await waitFor(async () => {
      await expect(scroller.scrollTop).toBe(300);
      await expect(
        Math.abs(header.getBoundingClientRect().top - top)
      ).toBeLessThan(1);
      // The rows end at the header, which can be see-through.
      await expect(root.querySelector("tbody").style.clipPath).toContain(
        "inset(300px"
      );
    });
    scroller.scrollTop = 0;
  }
};

export const SolidHeaderFooter: Story = {
  args: {
    options: { data: defaultData },
    pageSize: 5,
    solidHeaderFooter: true
  }
};

export const SeeThroughStickyHeader: Story = {
  args: { ...StickyHeader.args, solidHeaderFooter: false },
  play: StickyHeader.play
};

const coloredColumns = columns.map<(typeof columns)[number]>(column =>
  "accessorKey" in column && column.accessorKey === "role"
    ? { ...column, meta: { color: "data-blue-emphasis" as const } }
    : column
);

const getRowColor: DataTableProps<Person>["getRowColor"] = ({ index }) =>
  index === 1
    ? "data-green-emphasis"
    : index === 3
      ? "data-red-emphasis"
      : undefined;

const renderColored = ({ options, ...props }: any) => (
  <DataTable<Person>
    {...props}
    options={{ ...options, columns: coloredColumns }}
  />
);

export const Colors: Story = {
  args: {
    options: { data: defaultData, enableRowSelection: true },
    getRowColor,
    pageSize: 5
  },
  render: renderColored,
  play: async ({ canvasElement }) => {
    const root = canvasElement as any;
    const image = (selector: string) =>
      (globalThis as any).getComputedStyle(root.querySelector(selector))
        .backgroundImage;

    // The lines lean opposite ways.
    await expect(image("tbody tr:nth-child(2)")).toContain("(45deg");
    await expect(image("tbody td[data-column-id=role]")).toContain("(-45deg");
    await expect(image("tbody tr:nth-child(1)")).toBe("none");
  }
};

export const SolidColors: Story = {
  args: { ...Colors.args, colorPattern: "solid" },
  render: renderColored
};

export const ColoredCards: Story = {
  args: {
    ...Colors.args,
    variant: "card",
    stickyHeader: true,
    maxHeight: 300
  },
  render: renderColored
};

export const Discovery: Story = {
  args: {
    theme: "discovery",
    options: {
      data: defaultData
    }
  }
};

export const Error: Story = {
  args: {
    theme: "danger",
    options: {
      data: defaultData
    }
  }
};

export const Warning: Story = {
  args: {
    theme: "warning",
    options: {
      data: defaultData
    }
  }
};

export const Info: Story = {
  args: {
    theme: "info",
    options: {
      data: defaultData
    }
  }
};

export const Success: Story = {
  args: {
    theme: "success",
    options: {
      data: defaultData
    }
  }
};

export const RowActions: Story = {
  args: {
    options: {
      data: defaultData
    },
    pageSize: 5,
    rowActions: row => [
      {
        value: "approve",
        label: "Approve",
        icon: <ConfirmCircle size="2xl" animated={true} />,
        disabled: row.original.status === "Active"
      },
      {
        value: "decline",
        label: "Decline",
        icon: <CloseSquare size="2xl" animated={true} />
      },
      {
        value: "message",
        label: "Send Message",
        icon: <EmailArrowRight size="2xl" animated={true} />
      }
    ],
    onRowAction: fn()
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for row 2" })
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Decline" })
    );

    await expect(args.onRowAction).toHaveBeenCalledWith(
      "decline",
      expect.objectContaining({ index: 1 })
    );
    await waitFor(async () =>
      expect(
        screen.queryByRole("button", { name: "Decline" })
      ).not.toBeInTheDocument()
    );
  }
};

const renderPersonDetails: DataTableProps<Person>["renderExpandedRow"] = ({
  original
}) => (
  <View gap="xl">
    <BodyText size="xs" color="subtle">
      {`${original.fullName} (${original.userName}) is an ${original.status.toLowerCase()} ${original.role.toLowerCase()} with ${original.visits} visits this month.`}
    </BodyText>
    <TableTagsCell
      tags={[original.role, original.status, `age ${original.age}`]}
    />
  </View>
);

export const ExpandableRows: Story = {
  args: {
    options: {
      data: defaultData
    },
    pageSize: 5,
    renderExpandedRow: renderPersonDetails
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Expand row 2" }));
    await expect(
      canvas.getByRole("button", { name: "Collapse row 2" })
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      canvas.getByText(/is an active member with 40 visits/)
    ).toBeVisible();

    // Clicking anywhere else in a row toggles it too, and rows expand
    // independently.
    await userEvent.click(canvas.getByText("Bob marley"));
    await expect(
      canvas.getByText(/is an active admin with 20 visits/)
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Collapse row 2" })
    ).toBeVisible();

    await userEvent.click(
      canvas.getByRole("button", { name: "Collapse row 3" })
    );
    await expect(
      canvas.queryByText(/is an active admin with 20 visits/)
    ).not.toBeInTheDocument();
  }
};

export const ExpandableCards: Story = {
  args: {
    ...ExpandableRows.args,
    variant: "card",
    options: {
      data: defaultData,
      enableRowSelection: true,
      initialState: { expanded: { "1": true } }
    }
  }
};

export const ExpandColumnLast: Story = {
  args: {
    options: {
      data: defaultData,
      initialState: { expanded: { "0": true } }
    },
    pageSize: 5,
    renderExpandedRow: renderPersonDetails
  },
  render: ({ options, ...props }: any) => (
    <DataTable<Person>
      options={{
        ...options,
        columns: [...columns, createDataTableExpandColumn<Person>()]
      }}
      {...props}
    />
  )
};

const manyUsersData: Person[] = Array.from({ length: 3000 }, (_, index) => ({
  ...defaultData[index % defaultData.length]!,
  userName: `@user${index}`
}));

export const ManyFilterValues: Story = {
  args: {
    options: {
      data: manyUsersData
    },
    pageSize: 5
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const header = canvas
      .getAllByRole("columnheader")
      .find(
        cell =>
          (cell as HTMLElement & { dataset: { columnId?: string } }).dataset
            .columnId === "user_base"
      )!;

    await userEvent.click(within(header).getByRole("button"));

    // Only the rows in view (plus overscan) mount, not all 3000.
    const first = await screen.findByText("@user0 (1)");
    const checkboxCount = screen.getAllByRole("checkbox").length;
    await expect(checkboxCount).toBeGreaterThan(1);
    await expect(checkboxCount).toBeLessThan(100);
    await expect(screen.queryByText("@user2999 (1)")).not.toBeInTheDocument();

    // Story tsconfigs have no DOM lib.
    const scrollElement = (first as any).closest(".cyclone-scroll-view");

    // The position holds, give or take measurement corrections, once the
    // rows in view have mounted.
    const middle = Math.round(scrollElement.scrollHeight / 2);
    scrollElement.scrollTop = middle;
    await fireEvent.scroll(scrollElement);
    await new Promise(resolve => {
      setTimeout(resolve, 500);
    });
    await expect(Math.abs(scrollElement.scrollTop - middle)).toBeLessThan(100);

    scrollElement.scrollTop = scrollElement.scrollHeight;
    await fireEvent.scroll(scrollElement);

    await expect(await screen.findByText("@user2999 (1)")).toBeVisible();
  }
};

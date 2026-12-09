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

"use client";

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import type { Inbox } from "@cyclone-ui/icons";
import {
  AiGenerate2,
  ChevronLeft,
  Cog,
  Folder,
  Menu,
  Pencil,
  Plus,
  Search
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { NavigationSidebar } from "@cyclone-ui/navigation-sidebar";
import { RichTextEditor } from "@cyclone-ui/rich-text-editor";
import type { CallbackContext, FieldAtoms } from "@cyclone-ui/state/form";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { useMedia, View, withStaticProperties } from "@tamagui/core";
import type { ReactNode } from "react";
import {
  createContext,
  use,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState
} from "react";
import { Agent } from "./Agent";
import { Compose } from "./Compose";
import { EmailBody } from "./EmailBody";
import type { EmailClientFiltersProps } from "./Filters";
import {
  EmailClientFiltersContext,
  FilterBar,
  useEmailClientFiltersState
} from "./Filters";
import { List, SearchResults } from "./List";
import { Mailboxes } from "./Mailboxes";
import type { EmailClientPanel } from "./panels";
import {
  EMAIL_CLIENT_MAIN_MIN_WIDTH,
  EMAIL_CLIENT_PANEL_WIDTHS,
  EMAIL_CLIENT_THREAD_MIN_WIDTH,
  EmailClientWidthsContext,
  useEmailClientPanelWidth
} from "./panels";
import type {
  EmailClientChromeProps,
  EmailClientIconButtonProps
} from "./parts";
import {
  EmailClientChromeBackground,
  EmailClientFocusFirstField,
  EmailClientIconButton,
  EmailClientIconToggle,
  EmailClientOverline,
  EmailClientSplitter,
  getFolderIcon,
  getFrameEdges
} from "./parts";
import { Settings } from "./Settings";
import { Thread } from "./Thread";
import type { EmailClientFilterPreset, EmailClientFolder } from "./types";
import { EMAIL_CLIENT_SYSTEM_FOLDERS } from "./utils";

interface EmailClientContextValue {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  chromeColor: string;
}

const EmailClientContext = createContext<EmailClientContextValue>({
  sidebarOpen: false,
  setSidebarOpen: () => {},
  chromeColor: "elevated"
});

export interface EmailClientProps
  extends ViewProps, EmailClientChromeProps, EmailClientFiltersProps {}

/**
 * The email client's frame: a row of the `Sidebar`, the `Main` column (the
 * `Header` over the open view) and the `Agent` panel. It fills its container.
 * The chrome (`chromeColor`, `chromeBackground`) shows around the `canvas`
 * panes. On small screens the sidebar opens over the page from the header's
 * menu button, and the agent panel is hidden. Drag the edge of the sidebar,
 * the list (beside an open email) or the agent panel to resize it; each keeps
 * a minimum width, and so do the main column and the open email. It holds the
 * list's filters, which the `Header`'s Add filter button adds to and a
 * `filterable` `List` shows and applies.
 */
const EmailClientRoot = ({
  chromeColor = "elevated",
  chromeBackground,
  fullScreen = false,
  filters,
  defaultFilters,
  onFiltersChange,
  children,
  ...props
}: EmailClientProps) => {
  const filtersValue = useEmailClientFiltersState({
    filters,
    defaultFilters,
    onFiltersChange
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const value = useMemo(
    () => ({ sidebarOpen, setSidebarOpen, chromeColor }),
    [sidebarOpen, chromeColor]
  );
  const [widths, setWidths] = useState<
    Partial<Record<EmailClientPanel, number>>
  >({});
  const setWidth = useCallback(
    (panel: EmailClientPanel, width: number) =>
      setWidths(current => ({ ...current, [panel]: width })),
    []
  );
  const widthsValue = useMemo(() => ({ widths, setWidth }), [widths, setWidth]);

  return (
    <EmailClientContext value={value}>
      <EmailClientWidthsContext value={widthsValue}>
        <EmailClientFiltersContext value={filtersValue}>
          <View
            position="relative"
            // A stacking context, so the background paints under the panes.
            zIndex={0}
            flexDirection="row"
            flex={1}
            minHeight={0}
            overflow="hidden"
            {...getFrameEdges(fullScreen)}
            borderColor="hairline"
            backgroundColor={chromeColor as never}
            {...props}>
            <EmailClientChromeBackground>
              {chromeBackground}
            </EmailClientChromeBackground>
            {children}
          </View>
        </EmailClientFiltersContext>
      </EmailClientWidthsContext>
    </EmailClientContext>
  );
};

/** The column beside the sidebar: the `Header` over the open view. */
const EmailClientMain = (props: ViewProps) => {
  // Beside the sidebar, it keeps room for the list and an open email; on
  // small screens the sidebar opens over it instead.
  const narrow = useMedia()["max-md"] ?? false;

  return (
    <View
      flex={1}
      minWidth={narrow ? 0 : EMAIL_CLIENT_MAIN_MIN_WIDTH}
      overflow="hidden"
      flexDirection="column"
      {...props}
    />
  );
};

const NO_FOLDERS: EmailClientFolder[] = [];

/** The colors offered for a new folder (theme keys, light and dark aware). */
const FOLDER_COLORS = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink"
] as const;

export interface EmailClientSidebarProps extends ViewProps {
  /** The mailbox's display name and address, shown at the top. */
  mailbox: { name: string; email: string };
  /**
   * The folders' unread counts and the custom folders. The system folders
   * (inbox, sent, draft, outbox, archive and trash) are always listed; any other id
   * is a custom folder.
   */
  folders?: EmailClientFolder[];
  /** The open folder's id. */
  folder?: string;
  onFolderChange?: (folder: string) => void;
  onCompose?: () => void;
  /** Shows a "Mailboxes" back button, to the list of mailboxes. */
  onBack?: () => void;
  /**
   * Shows a button that opens a dialog to create a folder, with its name and
   * an optional icon color (a theme key such as `data-blue-emphasis`).
   */
  onCreateFolder?: (name: string, color?: string) => void | Promise<void>;
}

/**
 * The mailbox's name and address, a Compose button, the system folders with
 * their unread counts and the custom folders, with a button to create one.
 */
const EmailClientSidebar = ({
  mailbox,
  folders = NO_FOLDERS,
  folder,
  onFolderChange,
  onCompose,
  onBack,
  onCreateFolder,
  ...props
}: EmailClientSidebarProps) => {
  const { sidebarOpen, setSidebarOpen, chromeColor } = use(EmailClientContext);
  // Transparent over the client's chrome, but solid where it opens over the
  // page on small screens.
  const overlay = useMedia()["max-md"] ?? false;
  const [width, setWidth] = useEmailClientPanelWidth("sidebar");
  const [creating, setCreating] = useState(false);
  const [newColor, setNewColor] = useState<string | null>(null);
  // The Form keeps its first onSubmit, so it reads the color from a ref.
  const newColorRef = useRef<string | null>(null);
  const pickColor = (color: string | null) => {
    newColorRef.current = color;
    setNewColor(color);
  };
  const formName = `email-client-folder-${useId()}`;
  // No count for 0.
  const unread = (id: string) => {
    const count = folders.find(item => item.id === id)?.unreadCount;

    return count === 0 ? undefined : count;
  };
  const custom = folders.filter(
    item => !EMAIL_CLIENT_SYSTEM_FOLDERS.some(system => system.id === item.id)
  );
  const select = (id: string) => {
    onFolderChange?.(id);
    setSidebarOpen(false);
  };
  const item = (
    id: string,
    name: string,
    Icon: typeof Inbox,
    variant: "filled" | "regular" = "regular",
    color?: string | null
  ) => (
    <NavigationSidebar.Item
      key={id}
      icon={
        <Icon
          aria-hidden={true}
          size={16}
          color={color ?? "currentColor"}
          variant={variant}
        />
      }
      active={folder === id}
      end={unread(id)}
      onPress={() => select(id)}>
      {name}
    </NavigationSidebar.Item>
  );

  return (
    <>
      {sidebarOpen ? (
        <View
          aria-hidden={true}
          display="none max-md:flex"
          position="absolute"
          inset={0}
          zIndex={20}
          backgroundColor="black/30"
          onPress={() => setSidebarOpen(false)}
        />
      ) : null}
      <View
        display={sidebarOpen ? "flex" : "flex max-md:none"}
        position="relative max-md:absolute"
        top={0}
        bottom={0}
        left={0}
        zIndex={30}
        width={width}
        minWidth={EMAIL_CLIENT_PANEL_WIDTHS.sidebar.min}
        // Gives way to the main column, down to its minimum width.
        flexShrink={1}
        backgroundColor={(overlay ? chromeColor : "transparent") as never}
        borderRightWidth={1}
        borderRightColor="hairline"
        {...props}>
        <NavigationSidebar aria-label="Folders">
          <NavigationSidebar.Header gap="4xl">
            <View gap="2xl">
              {onBack ? (
                // A sidebar item, so it spans the sidebar like the folders.
                <NavigationSidebar.Item
                  icon={
                    <ChevronLeft
                      aria-hidden={true}
                      size={16}
                      color="currentColor"
                    />
                  }
                  onPress={onBack}>
                  Mailboxes
                </NavigationSidebar.Item>
              ) : null}
              <View gap="xs" paddingHorizontal="2xl">
                <BodyText
                  size="md"
                  color="emphasis"
                  fontWeight="600"
                  numberOfLines={1}>
                  {mailbox.name}
                </BodyText>
                <BodyText size="sm" color="subtle" numberOfLines={1}>
                  {mailbox.email}
                </BodyText>
              </View>
            </View>
            {onCompose ? (
              <Button
                variant="primary"
                size="sm"
                onPress={() => {
                  onCompose();
                  setSidebarOpen(false);
                }}>
                <Button.Icon>
                  <Pencil />
                </Button.Icon>
                <Button.Text>Compose</Button.Text>
              </Button>
            ) : null}
          </NavigationSidebar.Header>
          <NavigationSidebar.Body>
            <NavigationSidebar.Group>
              {EMAIL_CLIENT_SYSTEM_FOLDERS.map(system =>
                item(system.id, system.name, getFolderIcon(system.id))
              )}
            </NavigationSidebar.Group>
            {custom.length > 0 || onCreateFolder ? (
              <View role="group" aria-label="Folders" gap="md">
                <View
                  flexDirection="row"
                  alignItems="center"
                  justifyContent="space-between"
                  minHeight={32}
                  paddingLeft="2xl"
                  paddingTop="4xl"
                  paddingBottom="md">
                  <EmailClientOverline>Folders</EmailClientOverline>
                  {onCreateFolder ? (
                    <EmailClientIconButton
                      label="New folder"
                      // Muted at rest; full color on hover and press.
                      color="ink-inactive"
                      onPress={() => {
                        pickColor(null);
                        setCreating(true);
                      }}>
                      <Plus />
                    </EmailClientIconButton>
                  ) : null}
                </View>
                {custom.map(entry =>
                  item(entry.id, entry.name, Folder, "filled", entry.color)
                )}
              </View>
            ) : null}
          </NavigationSidebar.Body>
        </NavigationSidebar>
        {overlay ? null : (
          <EmailClientSplitter
            panel="sidebar"
            edge="end"
            label="Resize sidebar"
            width={width}
            onWidthChange={setWidth}
          />
        )}
      </View>
      {onCreateFolder ? (
        <Modal open={creating} onOpenChange={setCreating}>
          <Modal.Frame>
            <Modal.Content>
              <Modal.Header closable={true}>
                <Modal.Title>Create folder</Modal.Title>
              </Modal.Header>
              <EmailClientFocusFirstField />
              <Form
                name={formName}
                initialValues={{ folderName: "" }}
                onSubmit={async ({ get, atoms }) => {
                  await onCreateFolder(
                    String(get(atoms.values).folderName).trim(),
                    newColorRef.current ?? undefined
                  );
                  setCreating(false);
                }}>
                <Field name="folderName" required={true}>
                  <Field.Label>Folder name</Field.Label>
                  <Input>
                    <Input.TextBox>
                      <Input.TextBox.Value placeholder="e.g. Projects" />
                    </Input.TextBox>
                  </Input>
                </Field>
              </Form>
              <View gap="lg">
                <BodyText size="sm" color="subtle">
                  Color
                </BodyText>
                <ToggleGroup
                  aria-label="Folder color"
                  size="sm"
                  alignSelf="flex-start"
                  value={newColor}
                  onValueChange={next => pickColor(next as string | null)}>
                  {FOLDER_COLORS.map(name => (
                    <ToggleGroup.Item
                      key={name}
                      value={`data-${name}-emphasis`}
                      aria-label={name[0]!.toUpperCase() + name.slice(1)}>
                      <View
                        width={12}
                        height={12}
                        borderRadius={100_000}
                        backgroundColor={`data-${name}-emphasis` as never}
                      />
                    </ToggleGroup.Item>
                  ))}
                </ToggleGroup>
              </View>
            </Modal.Content>
            <Modal.Footer>
              <Modal.Footer.Actions.Secondary>
                <Button variant="quaternary" onPress={() => setCreating(false)}>
                  <Button.Text>Cancel</Button.Text>
                </Button>
              </Modal.Footer.Actions.Secondary>
              <Modal.Footer.Actions.Primary>
                <Button
                  variant="primary"
                  type="submit"
                  {...({ form: formName } as object)}>
                  <Button.Text>Create</Button.Text>
                </Button>
              </Modal.Footer.Actions.Primary>
            </Modal.Footer>
          </Modal.Frame>
        </Modal>
      ) : null}
    </>
  );
};

export interface EmailClientHeaderProps extends ViewProps {
  /** The search box's starting text, such as the current search. */
  defaultQuery?: string;
  /**
   * Called with the query when a search is submitted, and with `""` when
   * the search box is cleared.
   */
  onSearch?: (query: string) => void;
  /** Whether the agent panel is open. */
  agentOpen?: boolean;
  /** Shows a button that toggles the agent panel (on large screens). */
  onAgentOpenChange?: (open: boolean) => void;
  /** Whether the settings view is open. */
  settingsActive?: boolean;
  /** Shows a settings button. */
  onSettings?: () => void;
  /** Disables the settings button (it stays visible). Omit `onSettings` to hide it. */
  settingsDisabled?: boolean;
  /**
   * Shows the filters below the search box: views, an Add filter button and
   * a chip per filter. A `List` (and `SearchResults`) shows the
   * emails that match; see `EmailClient`'s `onFiltersChange`.
   */
  filterable?: boolean;
  /** The views under the search box. Defaults to All mail, Unread, Starred and Needs reply. */
  filterPresets?: EmailClientFilterPreset[];
  /**
   * Custom actions, such as `EmailClient.HeaderAction`s, before the agent and
   * settings buttons.
   */
  children?: ReactNode;
}

/**
 * The bar over the open view: a menu button for the sidebar on small screens,
 * the search box (it understands `from:`, `is:unread` and `has:attachment`
 * operators, if the consumer does) over the filters, and the agent and
 * settings buttons.
 */
const EmailClientHeader = ({
  defaultQuery = "",
  onSearch,
  agentOpen = false,
  onAgentOpenChange,
  settingsActive = false,
  onSettings,
  settingsDisabled = false,
  filterable = false,
  filterPresets,
  children,
  ...props
}: EmailClientHeaderProps) => {
  const { setSidebarOpen } = use(EmailClientContext);
  const formName = `email-client-search-${useId()}`;
  // Fields report their value on mount too, so only a change to empty clears.
  const lastQueryRef = useRef(defaultQuery);

  return (
    <View
      render="header"
      flexShrink={0}
      paddingHorizontal="4xl max-md:2xl"
      borderBottomWidth={1}
      borderBottomColor="hairline"
      {...props}>
      <View flexDirection="row" alignItems="center" gap="2xl" minHeight={64}>
        <View display="none max-md:flex">
          <EmailClientIconButton
            label="Open folders"
            onPress={() => setSidebarOpen(true)}>
            <Menu />
          </EmailClientIconButton>
        </View>
        {onSearch ? (
          <View flex={1} minWidth={0} maxWidth={560}>
            <Form
              name={formName}
              {...({ role: "search" } as object)}
              initialValues={{ query: defaultQuery }}
              resetOnSubmit={false}
              onSubmit={({ get, atoms }) =>
                onSearch(String(get(atoms.values).query ?? "").trim())
              }>
              <Field
                name="query"
                size="sm"
                clearable={true}
                onChange={({
                  get,
                  atoms
                }: CallbackContext<FieldAtoms<string>>) => {
                  const query = get(atoms.value) ?? "";
                  if (!query && lastQueryRef.current) {
                    onSearch("");
                  }
                  lastQueryRef.current = query;
                }}>
                <Input>
                  <Input.TextBox>
                    {/* The magnifier submits the search, as Enter does. */}
                    <Field.Icon
                      position="start"
                      type="submit"
                      aria-label="Search"
                      tooltip="Search">
                      <Search />
                    </Field.Icon>
                    <Input.TextBox.Value
                      aria-label="Search emails"
                      enterKeyHint="search"
                      placeholder="Search emails... (try from:name, is:unread, has:attachment)"
                    />
                  </Input.TextBox>
                </Input>
              </Field>
            </Form>
          </View>
        ) : null}
        <View
          flexDirection="row"
          alignItems="center"
          gap="lg"
          marginLeft="auto"
          flexShrink={0}>
          {children}
          {onAgentOpenChange ? (
            <View display="flex max-lg:none">
              <EmailClientIconToggle
                label={agentOpen ? "Hide agent panel" : "Show agent panel"}
                pressed={agentOpen}
                icon={AiGenerate2}
                onPressedChange={onAgentOpenChange}
              />
            </View>
          ) : null}
          {onSettings ? (
            <EmailClientIconToggle
              label="Settings"
              pressed={settingsActive}
              disabled={settingsDisabled}
              icon={Cog}
              onPressedChange={() => onSettings()}
            />
          ) : null}
        </View>
      </View>
      {filterable ? <FilterBar presets={filterPresets} /> : null}
    </View>
  );
};

export interface EmailClientSplitViewProps extends ViewProps {
  /** The open email or compose form, beside the list. */
  panel?: ReactNode;
}

/**
 * The list (its children) beside the open email (`panel`). With a panel, the
 * list narrows to a column you can resize by dragging its edge, and on small
 * screens only the panel shows.
 */
const EmailClientSplitView = ({
  panel,
  children,
  ...props
}: EmailClientSplitViewProps) => {
  const [width, setWidth] = useEmailClientPanelWidth("list");

  return (
    <View flex={1} minHeight={0} flexDirection="row" {...props}>
      <View
        display={panel ? "flex max-md:none" : "flex"}
        flexDirection="column"
        {...(panel
          ? {
              // Positions its splitter.
              position: "relative",
              width,
              minWidth: EMAIL_CLIENT_PANEL_WIDTHS.list.min,
              // Gives way to the open email, down to its minimum width.
              flexShrink: 1,
              borderRightWidth: 1,
              borderRightColor: "hairline"
            }
          : { flex: 1, minWidth: 0 })}>
        {children}
        {panel ? (
          <EmailClientSplitter
            panel="list"
            edge="end"
            label="Resize list"
            width={width}
            onWidthChange={setWidth}
          />
        ) : null}
      </View>
      {panel ? (
        <View
          flex={1}
          minWidth={EMAIL_CLIENT_THREAD_MIN_WIDTH}
          flexDirection="column">
          {panel}
        </View>
      ) : null}
    </View>
  );
};

/**
 * An email client block, ported from Cloudflare's Agentic Inbox: compose the
 * parts below and wire them to your mail API.
 *
 * - `Sidebar`: the mailbox, Compose and the folders.
 * - `Main`: the `Header` (search, agent and settings buttons, and any
 *   `HeaderAction`s passed as its children) over the open
 *   view, such as a `SplitView` of a `List` (or `SearchResults`) beside a
 *   `Thread` or `Compose` panel, or `Settings`.
 * - `Agent`: the AI agent's chat and its MCP server details.
 *
 * `Mailboxes` is the page that lists the mailboxes, before one is opened.
 */
export const EmailClient = withStaticProperties(EmailClientRoot, {
  Sidebar: EmailClientSidebar,
  Main: EmailClientMain,
  Header: EmailClientHeader,
  HeaderAction: EmailClientIconButton,
  SplitView: EmailClientSplitView,
  List,
  SearchResults,
  Thread,
  Compose,
  Body: EmailBody,
  Editor: RichTextEditor,
  Agent,
  Settings,
  Mailboxes
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`EmailClient.Sidebar` is undefined on the server).
 */
export {
  EmailClientHeader,
  EmailClientIconButton as EmailClientHeaderAction,
  EmailClientMain,
  EmailClientSidebar,
  EmailClientSplitView
};
export type { EmailClientIconButtonProps as EmailClientHeaderActionProps };

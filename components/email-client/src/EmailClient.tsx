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
  Close,
  Cog,
  Folder,
  LayoutLeft2,
  Menu,
  Pencil,
  Plus,
  Search
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { MobilePage, useMobilePage } from "@cyclone-ui/mobile-page";
import { NavigationSidebar } from "@cyclone-ui/navigation-sidebar";
import { RichTextEditor } from "@cyclone-ui/rich-text-editor";
import type { CallbackContext, FieldAtoms } from "@cyclone-ui/state/form";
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
  EmailClientCreateFolderModal,
  EmailClientIconButton,
  EmailClientIconToggle,
  EmailClientOverline,
  EmailClientPicturesContext,
  EmailClientSecurityLevelContext,
  getFolderIcon,
  getFrameEdges
} from "./parts";
import { Settings } from "./Settings";
import { EmailClientSplitter } from "./Splitter";
import { Thread } from "./Thread";
import type {
  EmailClientCreateFolder,
  EmailClientFilterPreset,
  EmailClientFolder
} from "./types";
import { SecurityLevel } from "./types";
import {
  EMAIL_CLIENT_QUARANTINE_FOLDER,
  EMAIL_CLIENT_SYSTEM_FOLDERS
} from "./utils";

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
  extends ViewProps, EmailClientChromeProps, EmailClientFiltersProps {
  /**
   * People's picture URLs by lowercase address, such as
   * `{ "ada@example.com": "/ada.png" }`. Anyone else shows their initials.
   */
  pictures?: Readonly<Record<string, string>>;
  /**
   * How cautiously `Thread`s treat received emails: `low` restricts only
   * quarantined emails, `medium` (the default) also marks received
   * attachments unsafe, and `high` also blocks received emails' links,
   * images and attachments until the user shows them. A `Thread`'s own
   * `securityLevel` overrides it.
   */
  securityLevel?: SecurityLevel | `${SecurityLevel}`;
}

const NO_PICTURES = {};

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
  pictures = NO_PICTURES,
  securityLevel = SecurityLevel.MEDIUM,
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
        <EmailClientPicturesContext value={pictures}>
          <EmailClientSecurityLevelContext value={securityLevel}>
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
          </EmailClientSecurityLevelContext>
        </EmailClientPicturesContext>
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

// The icons-only sidebar: a 36px item between 16px gutters, plus the border.
const COLLAPSED_SIDEBAR_WIDTH = 69;
const COLLAPSED_ITEM_PROPS = { gap: "zero", justifyContent: "center" } as const;

export interface EmailClientSidebarProps extends ViewProps {
  /** The mailbox's display name and address, shown at the top. */
  mailbox: { name: string; email: string };
  /**
   * The folders' unread counts and the custom folders. The system folders
   * (inbox, sent, draft, outbox, archive and trash) are always listed, and
   * `quarantine` with the `quarantine` prop; any other id is a custom folder.
   */
  folders?: EmailClientFolder[];
  /** The open folder's id. */
  folder?: string;
  /**
   * Lists a Quarantine folder (id `quarantine`), before Trash, for emails the
   * system automatically flagged as suspicious.
   */
  quarantine?: boolean;
  onFolderChange?: (folder: string) => void;
  onCompose?: () => void;
  /** Shows a "Mailboxes" back button, to the list of mailboxes. */
  onBack?: () => void;
  /**
   * Shows a button that opens a dialog to create a folder, with its name and
   * an optional icon color (a theme key such as `data-blue-emphasis`).
   */
  onCreateFolder?: EmailClientCreateFolder;
}

/**
 * The mailbox's name and address, a Compose button, the system folders with
 * their unread counts and the custom folders, with a button to create one.
 */
const EmailClientSidebar = ({
  mailbox,
  folders = NO_FOLDERS,
  folder,
  quarantine = false,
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
  const [collapsedState, setCollapsedState] = useState(false);
  // Icons only; the overlay sidebar on small screens always opens in full.
  const collapsed = collapsedState && !overlay;
  // No count for 0.
  const unread = (id: string) => {
    const count = folders.find(item => item.id === id)?.unreadCount;

    return count === 0 ? undefined : count;
  };
  interface SystemFolder {
    id: string;
    name: string;
  }
  const system: readonly SystemFolder[] = quarantine
    ? EMAIL_CLIENT_SYSTEM_FOLDERS.flatMap<SystemFolder>(entry =>
        entry.id === "trash" ? [EMAIL_CLIENT_QUARANTINE_FOLDER, entry] : [entry]
      )
    : EMAIL_CLIENT_SYSTEM_FOLDERS;
  // Quarantine is never a custom folder, even while it's hidden.
  const custom = folders.filter(
    item =>
      item.id !== EMAIL_CLIENT_QUARANTINE_FOLDER.id &&
      !EMAIL_CLIENT_SYSTEM_FOLDERS.some(entry => entry.id === item.id)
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
      end={collapsed ? undefined : unread(id)}
      onPress={() => select(id)}
      {...(collapsed ? COLLAPSED_ITEM_PROPS : null)}
      aria-label={collapsed ? name : undefined}>
      {collapsed ? "" : name}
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
        width={collapsed ? COLLAPSED_SIDEBAR_WIDTH : width}
        minWidth={
          collapsed
            ? COLLAPSED_SIDEBAR_WIDTH
            : EMAIL_CLIENT_PANEL_WIDTHS.sidebar.min
        }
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
                      variant="bold"
                    />
                  }
                  onPress={onBack}
                  {...(collapsed ? COLLAPSED_ITEM_PROPS : null)}
                  aria-label={collapsed ? "Mailboxes" : undefined}>
                  {collapsed ? "" : "Mailboxes"}
                </NavigationSidebar.Item>
              ) : null}
              <View
                gap="xs"
                paddingHorizontal="2xl"
                display={collapsed ? "none" : "flex"}>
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
                circular={collapsed}
                alignSelf={collapsed ? "center" : undefined}
                aria-label={collapsed ? "Compose" : undefined}
                tooltip={collapsed ? "Compose" : undefined}
                onPress={() => {
                  onCompose();
                  setSidebarOpen(false);
                }}>
                <Button.Icon>
                  <Pencil />
                </Button.Icon>
                {collapsed ? null : <Button.Text>Compose</Button.Text>}
              </Button>
            ) : null}
          </NavigationSidebar.Header>
          <NavigationSidebar.Body>
            <NavigationSidebar.Group>
              {system.map(entry =>
                item(entry.id, entry.name, getFolderIcon(entry.id))
              )}
            </NavigationSidebar.Group>
            {custom.length > 0 || onCreateFolder ? (
              <View role="group" aria-label="Folders" gap="md">
                <View
                  flexDirection="row"
                  alignItems="center"
                  justifyContent={collapsed ? "center" : "space-between"}
                  minHeight={32}
                  paddingLeft={collapsed ? "zero" : "2xl"}
                  paddingTop="4xl"
                  paddingBottom="md">
                  {collapsed ? null : (
                    <EmailClientOverline>Folders</EmailClientOverline>
                  )}
                  {onCreateFolder ? (
                    <EmailClientIconButton
                      label="New folder"
                      // Muted at rest; full color on hover and press.
                      color="subtle"
                      onPress={() => setCreating(true)}>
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
          {overlay ? null : (
            <NavigationSidebar.Footer
              alignItems={collapsed ? "center" : "flex-start"}>
              <EmailClientIconButton
                label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                color="subtle"
                onPress={() => setCollapsedState(!collapsed)}>
                <LayoutLeft2
                  variant={collapsed ? "filled" : "regular"}
                  animated={true}
                />
              </EmailClientIconButton>
            </NavigationSidebar.Footer>
          )}
        </NavigationSidebar>
        {overlay || collapsed ? null : (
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
        <EmailClientCreateFolderModal
          open={creating}
          onOpenChange={setCreating}
          onCreate={onCreateFolder}
        />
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
   * Shows a Back button before the menu button, such as to leave the screen.
   * Inside a `MobilePage` it defaults to the page's.
   */
  onBack?: () => void;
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
 * settings buttons. On small screens the search box is a Search button, which
 * opens it across the bar until its Close button; it starts open with a
 * `defaultQuery`. Inside a `MobilePage` it is the page's header: the Back
 * button comes first, on the `floating` color.
 */
const EmailClientHeader = ({
  defaultQuery = "",
  onSearch,
  agentOpen = false,
  onAgentOpenChange,
  settingsActive = false,
  onSettings,
  settingsDisabled = false,
  onBack,
  filterable = false,
  filterPresets,
  children,
  ...props
}: EmailClientHeaderProps) => {
  const { setSidebarOpen } = use(EmailClientContext);
  const page = useMobilePage();
  // Small screens: the search box opens from a button, over the others.
  const compact = useMedia()["max-md"] ?? false;
  const [searchOpen, setSearchOpen] = useState(!!defaultQuery);
  const searching = compact && searchOpen;
  // A form keeps its values by name: closing the search starts an empty one.
  const [closed, setClosed] = useState(0);
  const formName = `email-client-search-${useId()}-${closed}`;
  const initialQuery = closed ? "" : defaultQuery;
  // Fields report their value on mount too, so only a change to empty clears.
  const lastQueryRef = useRef(defaultQuery);
  // Opened by its button, the box takes focus, so typing can start at once.
  // It asks once, from its layout event: Android drops a `focus()` sent
  // before the native field exists, then ignores later ones for that field.
  // (`autoFocus` doesn't take on Android.)
  const searchRef = useRef<{ focus: () => void }>(null);
  const openedRef = useRef(false);

  return (
    <View
      render="header"
      flexShrink={0}
      paddingHorizontal="4xl max-md:2xl"
      borderBottomWidth={1}
      borderBottomColor="hairline"
      {...(page && { backgroundColor: "floating" })}
      {...props}>
      <View flexDirection="row" alignItems="center" gap="2xl" minHeight={64}>
        {searching ? null : (
          <>
            <MobilePage.BackButton onPress={onBack} />
            <View display="none max-md:flex">
              <EmailClientIconButton
                label="Open folders"
                onPress={() => setSidebarOpen(true)}>
                <Menu />
              </EmailClientIconButton>
            </View>
          </>
        )}
        {onSearch && (searching || !compact) ? (
          <View flex={1} minWidth={0} maxWidth={560}>
            <Form
              name={formName}
              {...({ role: "search" } as object)}
              initialValues={{ query: initialQuery }}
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
                      ref={searchRef as never}
                      onLayout={() => {
                        if (openedRef.current) {
                          openedRef.current = false;
                          searchRef.current?.focus();
                        }
                      }}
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
        {searching ? (
          <EmailClientIconButton
            label="Close search"
            onPress={() => {
              setSearchOpen(false);
              setClosed(count => count + 1);
              // Closing it ends the search, whatever the box last reported.
              lastQueryRef.current = "";
              onSearch?.("");
            }}>
            <Close />
          </EmailClientIconButton>
        ) : (
          <View
            flexDirection="row"
            alignItems="center"
            gap="2xl"
            marginLeft="auto"
            flexShrink={0}>
            {onSearch && compact ? (
              <EmailClientIconButton
                label="Search"
                onPress={() => {
                  openedRef.current = true;
                  setSearchOpen(true);
                }}>
                <Search />
              </EmailClientIconButton>
            ) : null}
            {children}
            {onSettings ? (
              <EmailClientIconToggle
                label="Settings"
                pressed={settingsActive}
                disabled={settingsDisabled}
                icon={Cog}
                onPressedChange={() => onSettings()}
              />
            ) : null}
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
          </View>
        )}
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

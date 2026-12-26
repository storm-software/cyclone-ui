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

import { Alert } from "@cyclone-ui/alert";
import { AlertDialog } from "@cyclone-ui/alert-dialog";
import { BodyText } from "@cyclone-ui/body-text";
import { Breadcrumb } from "@cyclone-ui/breadcrumb";
import { ActionButtons, Button } from "@cyclone-ui/button";
import { Empty } from "@cyclone-ui/empty";
import { Field } from "@cyclone-ui/field";
import { pickNativeFiles } from "@cyclone-ui/file-picker/pickNativeFiles";
import { useFilePicker } from "@cyclone-ui/file-picker/useFilePicker";
import { FileViewerDialog } from "@cyclone-ui/file-viewer-dialog";
import { Form } from "@cyclone-ui/form";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import {
  AlertCircle,
  ChevronRight,
  Close,
  CloudAltUpload,
  Confirm as ConfirmIcon,
  Folder,
  FolderPlus,
  GalleryView,
  List,
  Refresh,
  Search,
  Trash,
  Upload
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { Progress } from "@cyclone-ui/progress";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Spinner } from "@cyclone-ui/spinner";
import type { CallbackContext, FieldAtoms } from "@cyclone-ui/state/form";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { isWeb, Text, View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { RowSelectionState } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Linking } from "react-native";
import { FileManagerGallery } from "./FileManagerGallery";
import { FileManagerSidebar } from "./FileManagerSidebar";
import { FileManagerIconTile, FileManagerTable } from "./FileManagerTable";
import type {
  FileManagerBucket,
  FileManagerObject,
  FileManagerStorage
} from "./types";
import {
  getFileManagerErrorMessage,
  useBucketListings
} from "./useBucketListings";
import {
  getFileManagerName,
  getFolderNameError,
  getFolderPath,
  getUploadPercent,
  toFolderPrefix
} from "./utils";

// R2 deletes up to 1,000 keys in one call.
const DELETE_BATCH_SIZE = 1000;

const NO_FILES: FileManagerObject[] = [];
const NO_FOLDERS: string[] = [];

// The arrow turns counter-clockwise: once per press, and on a loop while the
// folder reloads. Off for reduced motion.
const REFRESH_STYLES = `
@keyframes cyclone-file-refresh { to { transform: rotate(-360deg); } }
.cyclone-file-refresh-once svg { animation: cyclone-file-refresh 600ms ease-in-out; }
.cyclone-file-refresh-loop svg { animation: cyclone-file-refresh 1s linear infinite; }
@media (prefers-reduced-motion: reduce) {
  .cyclone-file-refresh-once svg, .cyclone-file-refresh-loop svg { animation: none; }
}
`;

interface UploadItem {
  id: number;
  /** The path it uploads to, from the folder it was dropped on. */
  name: string;
  status: "uploading" | "done" | "error";
  /** How much is sent, once `put` reports progress. */
  percent?: number;
  error?: string;
}

type Confirmation =
  | { kind: "delete"; files: FileManagerObject[] }
  | { kind: "replace"; files: File[]; names: string[]; prefix: string };

/**
 * Where a picked or dropped file goes, under the open folder. A file from a
 * dropped folder keeps its path inside it (`photos/2026/a.png`).
 */
const getUploadPath = (file: File) =>
  ((file as File & { path?: string }).path || file.name).replace(/^\.?\/+/, "");

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/** Downloads a file in the browser, or opens it elsewhere. */
const downloadUrl = (url: string, name: string) => {
  if (!isWeb || typeof document === "undefined") {
    void Linking.openURL(url);

    return;
  }

  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  // Browsers ignore `download` for another origin's URL and follow the link
  // instead, so it opens in a new tab rather than leaving the page.
  link.target = "_blank";
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
};

const SectionHeading = ({
  children,
  count
}: {
  children: string;
  count: number;
}) => (
  <View flexDirection="row" alignItems="baseline" gap="lg">
    <BodyText render="h3" size="sm" color="emphasis" fontWeight="medium">
      {children}
    </BodyText>
    <BodyText size="xs" color="subtle" fontVariant={["tabular-nums"]}>
      {count}
    </BodyText>
  </View>
);

const FolderCard = ({
  prefix,
  onOpen
}: {
  prefix: string;
  onOpen: (prefix: string) => void;
}) => (
  <View
    render="button"
    role="button"
    {...({ type: "button" } as object)}
    group="card"
    flexDirection="row"
    alignItems="center"
    gap="2xl"
    minWidth={0}
    paddingVertical="2xl"
    paddingLeft="2xl"
    paddingRight="3xl"
    borderWidth={1}
    borderColor="hairline"
    borderRadius="card"
    backgroundColor="surface hover:surface-hovered press:surface-active"
    cursor="pointer"
    transition="200ms"
    outlineStyle="solid"
    outlineColor="primary"
    outlineOffset={2}
    outlineWidth="0px focus-visible:2px"
    onPress={() => onOpen(prefix)}>
    <FileManagerIconTile icon={Folder} size={36} />
    <BodyText
      flex={1}
      minWidth={0}
      size="sm"
      color="emphasis"
      fontWeight="medium"
      textAlign="left"
      numberOfLines={1}>
      {getFileManagerName(prefix)}
    </BodyText>
    <Text
      display="flex"
      color="subtle group-hover/card:primary"
      transition="200ms">
      <ChevronRight aria-hidden={true} size={16} color="currentColor" />
    </Text>
  </View>
);

const UploadTray = ({
  uploads,
  onClear
}: {
  uploads: UploadItem[];
  onClear: () => void;
}) => {
  const pending = uploads.filter(upload => upload.status === "uploading");
  const failed = uploads.filter(upload => upload.status === "error");
  const title =
    pending.length > 0
      ? `Uploading ${plural(pending.length, "file")}`
      : failed.length > 0
        ? `${plural(failed.length, "upload")} failed`
        : `${plural(uploads.length, "upload")} complete`;

  return (
    <View
      role="region"
      aria-label="Uploads"
      position="absolute"
      right="4xl"
      bottom="4xl"
      zIndex={10}
      width={320}
      maxWidth="90%"
      borderWidth={1}
      borderColor="hairline"
      borderRadius="card"
      backgroundColor="floating"
      boxShadow="lg"
      overflow="hidden">
      <View
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
        gap="xl"
        paddingLeft="3xl"
        paddingRight="lg"
        paddingVertical="lg"
        borderBottomWidth={1}
        borderBottomColor="hairline">
        <BodyText
          size="sm"
          color="emphasis"
          fontWeight="medium"
          aria-live="polite">
          {title}
        </BodyText>
        <Button
          variant="ghost"
          size="sm"
          circular={true}
          flexGrow={0}
          disabled={pending.length > 0}
          tooltip="Close"
          aria-label="Close uploads"
          onPress={onClear}>
          <Button.Icon>
            <Close />
          </Button.Icon>
        </Button>
      </View>
      <ScrollView maxHeight={220}>
        <View role="list" paddingVertical="md">
          {uploads.map(upload => (
            <View
              key={upload.id}
              role="listitem"
              flexDirection="row"
              alignItems="center"
              gap="xl"
              paddingHorizontal="3xl"
              paddingVertical="lg">
              <View flex={1} minWidth={0} gap="md">
                <BodyText size="xs" color="ink" numberOfLines={1}>
                  {upload.name}
                </BodyText>
                {upload.status === "uploading" &&
                upload.percent !== undefined ? (
                  <Progress
                    value={upload.percent}
                    max={100}
                    size="xs"
                    aria-label={`Uploading ${upload.name}`}
                  />
                ) : null}
                {upload.error ? (
                  <BodyText
                    theme="danger"
                    size="xxs"
                    color="primary"
                    numberOfLines={2}>
                    {upload.error}
                  </BodyText>
                ) : null}
              </View>
              {upload.status === "uploading" ? (
                upload.percent === undefined ? (
                  <Spinner size="small" aria-label="Uploading" />
                ) : (
                  <BodyText
                    size="xs"
                    color="subtle"
                    minWidth={36}
                    textAlign="right"
                    fontVariant={["tabular-nums"]}>
                    {`${upload.percent}%`}
                  </BodyText>
                )
              ) : (
                <Text
                  display="flex"
                  role="img"
                  aria-label={upload.status === "done" ? "Uploaded" : "Failed"}
                  theme={upload.status === "done" ? "success" : "danger"}
                  color="primary">
                  {upload.status === "done" ? (
                    <ConfirmIcon
                      size={16}
                      color="currentColor"
                      animated={true}
                    />
                  ) : (
                    <AlertCircle
                      size={16}
                      color="currentColor"
                      animated={true}
                    />
                  )}
                </Text>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

/** A `danger` confirmation, before files are deleted or replaced. */
const ConfirmDialog = ({
  open,
  title,
  description,
  action,
  onConfirm,
  onCancel
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  action: string;
  onConfirm: () => void;
  onCancel: () => void;
}) => (
  <AlertDialog
    theme="danger"
    open={open}
    onOpenChange={(next: boolean) => {
      if (!next) {
        onCancel();
      }
    }}>
    <AlertDialog.Container maxWidth={480}>
      <AlertDialog.Container.Icon />
      <AlertDialog.Container.Content>
        <AlertDialog.Container.Content.Heading>
          {title}
        </AlertDialog.Container.Content.Heading>
        <AlertDialog.Container.Content.Body>
          {description}
        </AlertDialog.Container.Content.Body>
        <ActionButtons gap="xl" marginTop="xl">
          <ActionButtons.Secondary>
            <AlertDialog.Container.Close>
              <AlertDialog.Container.Close.Text>
                Cancel
              </AlertDialog.Container.Close.Text>
            </AlertDialog.Container.Close>
          </ActionButtons.Secondary>
          <ActionButtons.Primary>
            <AlertDialog.Container.Action onPress={onConfirm}>
              <AlertDialog.Container.Action.Text>
                {action}
              </AlertDialog.Container.Action.Text>
            </AlertDialog.Container.Action>
          </ActionButtons.Primary>
        </ActionButtons>
      </AlertDialog.Container.Content>
    </AlertDialog.Container>
  </AlertDialog>
);

/** Moves focus into the dialog's first field when it opens. */
const FocusFirstField = () => {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    // On native it would open the keyboard over the dialog.
    if (!isWeb) {
      return;
    }
    ref.current
      ?.closest('[role="dialog"], dialog')
      ?.querySelector<HTMLElement>("input:not([disabled])")
      ?.focus();
  }, []);

  return <View ref={ref as never} display="none" />;
};

const NewFolderDialog = ({
  open,
  onOpenChange,
  existing,
  onCreate
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The open folder's subfolders, whose names are taken. */
  existing: readonly string[];
  onCreate: (name: string) => Promise<void>;
}) => {
  const formName = `file-manager-folder-${useId()}`;

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Frame>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>New folder</Modal.Title>
          </Modal.Header>
          <FocusFirstField />
          <Form
            name={formName}
            initialValues={{ folderName: "" }}
            onSubmit={async ({ get, atoms }) => {
              const name = String(get(atoms.values).folderName ?? "").trim();
              if (!getFolderNameError(name, existing)) {
                await onCreate(name);
              }
            }}>
            <Field
              name="folderName"
              required={true}
              validate={{
                onChange: [
                  (value: unknown) => {
                    const message = getFolderNameError(
                      String(value ?? ""),
                      existing
                    );

                    return message
                      ? [
                          {
                            code: "file-manager.folder-name",
                            message,
                            type: "danger" as const
                          }
                        ]
                      : [];
                  }
                ]
              }}>
              <Field.Label>Folder name</Field.Label>
              <Input>
                <Input.TextBox>
                  <Input.TextBox.Value placeholder="e.g. Invoices" />
                </Input.TextBox>
              </Input>
            </Field>
          </Form>
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button variant="secondary" onPress={() => onOpenChange(false)}>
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
  );
};

export interface FileManagerProps extends Omit<ViewProps, "children"> {
  /**
   * Reads and changes the bucket: its `list`, `put` and `delete` match an R2
   * bucket binding's. Leave out `put` or `delete` to stop uploads and new
   * folders, or deletes; leave out `url` to stop previews and downloads.
   */
  bucket: FileManagerBucket;
  /** The bucket's name, at the top of the sidebar. */
  name: string;
  /**
   * The open folder, such as `images/2026/`, or `""` for the root. Makes the
   * folder controlled.
   */
  prefix?: string;
  /** The folder open at first, when uncontrolled. @defaultValue "" */
  defaultPrefix?: string;
  /** Called with the folder the person opens. */
  onPrefixChange?: (prefix: string) => void;
  /** Shows how much storage is used, as a meter in the sidebar. */
  storage?: FileManagerStorage;
  /**
   * The color of the chrome: the sidebar and the header around the folder. A
   * color token or a CSS color.
   *
   * @defaultValue "elevated"
   */
  chromeColor?: string;
  /**
   * Drawn behind the chrome, over `chromeColor`, such as a
   * `<TopographicBackground />` or an SVG. It fills the file manager; the
   * folder covers the rest.
   */
  chromeBackground?: ReactNode;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
  /**
   * How the open folder starts out: a `list` of folder cards over a table of
   * files, or a `gallery` of cards. The toolbar switches between them.
   *
   * @defaultValue "list"
   */
  defaultView?: "list" | "gallery";
}

/**
 * A drive explorer for a remote (Cloudflare R2) bucket. The sidebar shows the
 * bucket's folder tree, which loads each folder's subfolders as it opens, and
 * a storage meter. The open folder shows its path, its subfolders as cards
 * and its files in a table that sorts by column, selects files to delete
 * them together, and downloads or deletes each one from its menu. A search
 * box narrows the folder to matching names. Files upload from the Upload
 * button or by dropping them on the folder, asking before one replaces a file
 * of the same name, and a tray shows each upload's percentage (when `put`
 * reports progress) and how it ended. Long folders load more on demand. On
 * small screens the sidebar hides.
 */
export const FileManager = ({
  bucket,
  name,
  prefix: prefixProp,
  defaultPrefix = "",
  onPrefixChange,
  storage,
  chromeColor = "elevated",
  chromeBackground,
  fullScreen = false,
  defaultView = "list",
  ...props
}: FileManagerProps) => {
  const nonce = useNonce();
  const [view, setView] = useState(defaultView);
  const [rawPrefix = "", setPrefix] = useControllableState<string>({
    prop: prefixProp,
    defaultProp: defaultPrefix,
    onChange: onPrefixChange
  });
  const prefix = toFolderPrefix(rawPrefix);
  const { folders, ensure, refresh, loadMore } = useBucketListings(bucket);
  const state = folders[prefix];
  const listing = state?.listing;

  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<RowSelectionState>({});
  // A new folder starts unfiltered, with nothing selected.
  const [shownPrefix, setShownPrefix] = useState(prefix);
  if (shownPrefix !== prefix) {
    setShownPrefix(prefix);
    setQuery("");
    setSelection({});
  }

  const [preview, setPreview] = useState<FileManagerObject | null>(null);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const nextUploadIdRef = useRef(0);
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(
    null
  );
  const [spinning, setSpinning] = useState(false);
  const showError = (error: unknown) =>
    setNotice({ id: Date.now(), message: getFileManagerErrorMessage(error) });

  useEffect(() => {
    ensure(prefix);
  }, [ensure, prefix]);

  const navigate = useCallback(
    (next: string) => setPrefix(toFolderPrefix(next)),
    [setPrefix]
  );

  // Called as methods, for buckets (such as an R2 binding) that use `this`.
  const canUpload = Boolean(bucket.put);
  const canDelete = Boolean(bucket.delete);
  const canOpen = Boolean(bucket.url);

  const upload = async (files: File[], target: string) => {
    if (!canUpload) {
      return;
    }

    const batch = files.map(file => ({
      id: nextUploadIdRef.current++,
      name: getUploadPath(file),
      status: "uploading" as const
    }));
    const settle = (id: number, update: Partial<UploadItem>) =>
      setUploads(current =>
        current.map(item => (item.id === id ? { ...item, ...update } : item))
      );
    // Progress reports come many times a second; only a new whole percentage
    // (of an upload still going) changes the state and re-renders.
    const report = (id: number, size: number, loaded: number) => {
      const percent = getUploadPercent(loaded, size);
      setUploads(current =>
        current.some(
          item =>
            item.id === id &&
            item.status === "uploading" &&
            item.percent !== percent
        )
          ? current.map(item => (item.id === id ? { ...item, percent } : item))
          : current
      );
    };

    setUploads(current => [...current, ...batch]);
    await Promise.all(
      files.map(async (file, index) => {
        const { id, name: path } = batch[index]!;
        try {
          await bucket.put?.(`${target}${path}`, file, {
            onProgress: loaded => report(id, file.size, loaded)
          });
          settle(id, { status: "done" });
        } catch (error) {
          settle(id, {
            status: "error",
            error: getFileManagerErrorMessage(error)
          });
        }
      })
    );
    void refresh(target);
  };

  // Asks first when an upload would replace a file in the folder.
  const startUpload = (files: File[]) => {
    if (!canUpload || files.length === 0) {
      return;
    }

    const taken = new Set(listing?.files.map(file => file.key));
    const names = files
      .map(getUploadPath)
      .filter(path => taken.has(`${prefix}${path}`));
    if (names.length > 0) {
      setConfirmation({ kind: "replace", files, names, prefix });
    } else {
      void upload(files, prefix);
    }
  };

  const { onOpen, getInputProps, getRootProps, dragStatus } = useFilePicker({
    typeOfPicker: "file",
    mediaTypes: ["All"],
    multiple: true,
    onPick: ({ webFiles }: { webFiles: File[] | null }) =>
      startUpload(webFiles ?? [])
  });
  // The folder only takes drops: the Upload button opens the picker from the
  // keyboard. So it isn't focusable, and react-dropzone's focus and key
  // handlers (whose state would re-render the whole file manager on every
  // focus change inside it) are left off. The role keeps the landmark, which
  // react-dropzone would make `presentation`.
  const {
    ref: dropRef,
    onFocus: _onFocus,
    onBlur: _onBlur,
    onKeyDown: _onKeyDown,
    ...dropProps
  }: Record<string, unknown> = getRootProps({ tabIndex: -1, role: "main" });

  const deleteFiles = async (files: FileManagerObject[]) => {
    if (!canDelete) {
      return;
    }

    const keys = files.map(file => file.key);
    try {
      for (let start = 0; start < keys.length; start += DELETE_BATCH_SIZE) {
        await bucket.delete?.(keys.slice(start, start + DELETE_BATCH_SIZE));
      }
      setSelection({});
    } catch (error) {
      showError(error);
    } finally {
      void refresh(prefix);
    }
  };

  const createFolder = async (folderName: string) => {
    if (!canUpload) {
      return;
    }

    try {
      await bucket.put?.(`${prefix}${folderName}/`, new Blob([]));
    } catch (error) {
      showError(error);
    } finally {
      setCreatingFolder(false);
      void refresh(prefix);
    }
  };

  // Only offered for an empty folder, whose marker object is all there is.
  const deleteFolder = async () => {
    if (!canDelete || !prefix) {
      return;
    }

    const parent = getFolderPath(prefix).at(-2) ?? "";
    try {
      await bucket.delete?.([prefix]);
      navigate(parent);
    } catch (error) {
      showError(error);
    } finally {
      void refresh(parent);
    }
  };

  const openFile = useCallback(
    (file: FileManagerObject) => setPreview(file),
    []
  );
  const downloadFile = useCallback(
    (file: FileManagerObject) => {
      const href = bucket.url?.(file.key);
      if (href) {
        downloadUrl(href, getFileManagerName(file.key));
      }
    },
    [bucket]
  );
  const requestDelete = useCallback(
    (files: FileManagerObject[]) => setConfirmation({ kind: "delete", files }),
    []
  );

  const needle = query.trim().toLowerCase();
  const matches = (keyOrPrefix: string) =>
    !needle || getFileManagerName(keyOrPrefix).toLowerCase().includes(needle);
  const subfolders = (listing?.folders ?? NO_FOLDERS).filter(matches);
  const files = (listing?.files ?? NO_FILES).filter(file => matches(file.key));
  const folderName = prefix ? getFileManagerName(prefix) : "All files";
  const path = getFolderPath(prefix);

  const loadMoreButton = listing?.cursor ? (
    <Button
      variant="secondary"
      size="sm"
      flexGrow={0}
      alignSelf="center"
      disabled={state?.loadingMore}
      onPress={() => {
        if (listing.cursor) {
          void loadMore(prefix, listing.cursor);
        }
      }}>
      {state?.loadingMore ? (
        <Button.Icon>
          <Spinner size="small" />
        </Button.Icon>
      ) : null}
      <Button.Text>Load more</Button.Text>
    </Button>
  ) : null;

  let content: ReactNode;
  if (!listing) {
    content = state?.error ? (
      <Empty>
        <Empty.Header>
          <Empty.Media variant="icon">
            <AlertCircle animated={true} />
          </Empty.Media>
          <Empty.Title>This folder didn't load</Empty.Title>
          <Empty.Description>{state.error}</Empty.Description>
        </Empty.Header>
        <Empty.Content>
          <Button
            variant="secondary"
            size="sm"
            flexGrow={0}
            onPress={() => void refresh(prefix)}>
            <Button.Text>Try again</Button.Text>
          </Button>
        </Empty.Content>
      </Empty>
    ) : (
      <View
        aria-busy={true}
        aria-label={`Loading ${folderName}`}
        alignItems="center"
        paddingVertical="10xl">
        <Spinner size="large" />
      </View>
    );
  } else if (subfolders.length === 0 && files.length === 0) {
    content = needle ? (
      <Empty>
        <Empty.Header>
          <Empty.Media variant="icon">
            <Search animated={true} />
          </Empty.Media>
          <Empty.Title>{`Nothing here matches "${query.trim()}"`}</Empty.Title>
          <Empty.Description>
            The search only looks in this folder.
          </Empty.Description>
        </Empty.Header>
      </Empty>
    ) : (
      <Empty>
        <Empty.Header>
          <Empty.Media variant="icon">
            <Folder animated={true} />
          </Empty.Media>
          <Empty.Title>This folder is empty</Empty.Title>
          {canUpload ? (
            <Empty.Description>
              Drop files here, or press Upload.
            </Empty.Description>
          ) : null}
        </Empty.Header>
        {canDelete && prefix && !listing.cursor ? (
          <Empty.Content>
            <Button
              theme="danger"
              variant="ghost"
              size="sm"
              flexGrow={0}
              onPress={() => void deleteFolder()}>
              <Button.Icon>
                <Trash animated={true} />
              </Button.Icon>
              <Button.Text>Delete folder</Button.Text>
            </Button>
          </Empty.Content>
        ) : null}
      </Empty>
    );
  } else if (view === "gallery") {
    content = (
      <View gap="6xl">
        <FileManagerGallery
          folders={subfolders}
          files={files}
          onOpenFolder={navigate}
          onOpenFile={canOpen ? openFile : undefined}
          getUrl={key => bucket.url?.(key)}
        />
        {loadMoreButton}
      </View>
    );
  } else {
    content = (
      <View gap="6xl">
        {subfolders.length > 0 ? (
          <View render="section" gap="2xl" aria-label="Folders">
            <SectionHeading count={subfolders.length}>Folders</SectionHeading>
            <View
              display={isWeb ? "grid" : "flex"}
              gridTemplateColumns="repeat(auto-fill, minmax(200px, 1fr))"
              gap="2xl">
              {subfolders.map(folder => (
                <FolderCard key={folder} prefix={folder} onOpen={navigate} />
              ))}
            </View>
          </View>
        ) : null}
        {files.length > 0 ? (
          <View render="section" gap="2xl" aria-label="Files">
            <SectionHeading count={files.length}>Files</SectionHeading>
            <View
              borderWidth={1}
              borderColor="hairline"
              borderRadius="container"
              backgroundColor="surface"
              overflow="hidden">
              <FileManagerTable
                files={files}
                selection={selection}
                onSelectionChange={setSelection}
                onOpen={canOpen ? openFile : undefined}
                onDownload={canOpen ? downloadFile : undefined}
                onDelete={canDelete ? requestDelete : undefined}
              />
            </View>
          </View>
        ) : null}
        {loadMoreButton}
      </View>
    );
  }

  return (
    <View
      position="relative"
      // A stacking context, so the background paints under the content.
      zIndex={0}
      flexDirection="row"
      minHeight={0}
      overflow="hidden"
      borderRadius={fullScreen ? 0 : "container"}
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      backgroundColor={chromeColor as never}
      {...props}>
      {chromeBackground ? (
        <View
          aria-hidden={true}
          position="absolute"
          inset={0}
          zIndex={-1}
          overflow="hidden"
          pointerEvents="none">
          {chromeBackground}
        </View>
      ) : null}
      <FileManagerSidebar
        display="flex max-md:none"
        backgroundColor="transparent"
        name={name}
        folders={folders}
        ensure={ensure}
        prefix={prefix}
        onNavigate={navigate}
        storage={storage}
      />
      <View
        ref={canUpload ? (dropRef as never) : undefined}
        {...(canUpload ? dropProps : {})}
        render="main"
        aria-label={folderName}
        position="relative"
        flex={1}
        minWidth={0}
        flexDirection="column">
        {canUpload ? (
          // @ts-expect-error react-dropzone's input props are web-only.
          <View render="input" width={0} height={0} {...getInputProps()} />
        ) : null}
        <View
          render="header"
          flexDirection="row"
          alignItems="center"
          gap="2xl"
          flexShrink={0}
          minHeight={64}
          paddingHorizontal="5xl max-md:3xl"
          borderBottomWidth={1}
          borderBottomColor="hairline">
          <View flex={1} minWidth={0} maxWidth={480}>
            {/* A new folder starts with an empty search. */}
            <Form
              key={prefix}
              name={`file-manager-search-${prefix}`}
              {...({ role: "search" } as object)}
              initialValues={{ query: "" }}>
              <Field
                name="query"
                size="sm"
                clearable={true}
                onChange={({
                  get,
                  atoms
                }: CallbackContext<FieldAtoms<string>>) =>
                  setQuery(get(atoms.value) ?? "")
                }>
                <Input>
                  <Input.TextBox>
                    <Field.Icon position="start">
                      <Search />
                    </Field.Icon>
                    <Input.TextBox.Value
                      aria-label={`Search in ${folderName}`}
                      enterKeyHint="search"
                      placeholder={`Search in ${folderName}`}
                    />
                  </Input.TextBox>
                </Input>
              </Field>
            </Form>
          </View>
          <View
            flexDirection="row"
            alignItems="center"
            gap="2xl"
            marginLeft="auto"
            flexShrink={0}>
            {canUpload ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  flexGrow={0}
                  aria-label="New folder"
                  onPress={() => setCreatingFolder(true)}>
                  <Button.Icon>
                    <FolderPlus />
                  </Button.Icon>
                  <Button.Text display="flex max-sm:none">
                    New folder
                  </Button.Text>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  flexGrow={0}
                  aria-label="Upload"
                  onPress={
                    isWeb
                      ? onOpen
                      : () =>
                          void pickNativeFiles().then(startUpload, showError)
                  }>
                  <Button.Icon>
                    <Upload />
                  </Button.Icon>
                  <Button.Text display="flex max-sm:none">Upload</Button.Text>
                </Button>
              </>
            ) : null}
          </View>
        </View>
        <View
          flexDirection="row"
          alignItems="center"
          justifyContent="space-between"
          gap="2xl"
          flexShrink={0}
          paddingHorizontal="5xl max-md:3xl"
          paddingTop="4xl"
          backgroundColor="canvas">
          <View flex={1} minWidth={0}>
            <Breadcrumb aria-label="Folder path" currentName={folderName}>
              {prefix ? (
                <Breadcrumb.Item
                  render="button"
                  role="button"
                  {...({ type: "button" } as object)}
                  onPress={() => navigate("")}>
                  All files
                </Breadcrumb.Item>
              ) : null}
              {path.slice(0, -1).map(folder => (
                <Breadcrumb.Item
                  key={folder}
                  render="button"
                  role="button"
                  {...({ type: "button" } as object)}
                  onPress={() => navigate(folder)}>
                  {getFileManagerName(folder)}
                </Breadcrumb.Item>
              ))}
            </Breadcrumb>
          </View>
          {isWeb && (
            <style
              nonce={nonce}
              href="cyclone-file-refresh"
              precedence="cyclone-ui">
              {REFRESH_STYLES}
            </style>
          )}
          {state?.loading && !listing ? (
            <Spinner size="small" />
          ) : (
            <Button
              variant="ghost"
              size="sm"
              flexGrow={0}
              disabled={state?.loading}
              className={
                state?.loading
                  ? "cyclone-file-refresh-loop"
                  : spinning
                    ? "cyclone-file-refresh-once"
                    : undefined
              }
              // A loop that starts mid-spin ends it, so it doesn't spin again after.
              {...({
                onAnimationEnd: () => setSpinning(false),
                onAnimationIteration: () => setSpinning(false)
              } as object)}
              onPress={() => {
                setSpinning(true);
                void refresh(prefix);
              }}>
              <Button.Icon>
                <Refresh animated={true} />
              </Button.Icon>
              <Button.Text display="flex max-sm:none">Refresh</Button.Text>
            </Button>
          )}
          <ToggleGroup
            aria-label="View"
            size="sm"
            allowEmpty={false}
            value={view}
            onValueChange={next => {
              if (next === "list" || next === "gallery") {
                setView(next);
              }
            }}>
            {(
              [
                ["list", "List view", List],
                ["gallery", "Gallery view", GalleryView]
              ] as const
            ).map(([value, label, Icon]) => (
              <ToggleGroup.Item key={value} value={value} aria-label={label}>
                {(pressed: boolean) => (
                  <Icon
                    size={16}
                    color={pressed ? "emphasis-active" : "ink-inactive"}
                    variant="filled"
                  />
                )}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup>
        </View>
        <ScrollView size="lg" flex={1} minHeight={0} backgroundColor="canvas">
          <View
            gap="4xl"
            paddingHorizontal="5xl max-md:3xl"
            paddingTop="4xl"
            paddingBottom="8xl">
            {notice ? (
              <Alert
                key={notice.id}
                type="danger"
                onDismiss={() => setNotice(null)}>
                <Alert.Icon />
                <Alert.Content>
                  <Alert.Content.Body>{notice.message}</Alert.Content.Body>
                </Alert.Content>
                <Alert.Close aria-label="Dismiss" />
              </Alert>
            ) : null}
            {listing && state?.error ? (
              <Alert type="danger" key={state.error}>
                <Alert.Icon />
                <Alert.Content>
                  <Alert.Content.Body>{`This folder didn't finish loading: ${state.error}`}</Alert.Content.Body>
                </Alert.Content>
              </Alert>
            ) : null}
            {content}
          </View>
        </ScrollView>
        {canUpload && dragStatus?.isDragActive ? (
          <View
            pointerEvents="none"
            position="absolute"
            inset="2xl"
            zIndex={20}
            alignItems="center"
            justifyContent="center"
            gap="xl"
            borderWidth={2}
            borderStyle="dashed"
            borderColor="primary"
            borderRadius="container"
            // Covers the folder, so only the drop message shows.
            backgroundColor="canvas/90">
            <Text display="flex" color="primary">
              <CloudAltUpload
                aria-hidden={true}
                size={40}
                color="currentColor"
                animated={true}
              />
            </Text>
            <BodyText size="md" color="emphasis" fontWeight="medium">
              {`Drop to upload to ${folderName}`}
            </BodyText>
          </View>
        ) : null}
        {uploads.length > 0 ? (
          <UploadTray
            uploads={uploads}
            onClear={() =>
              setUploads(current =>
                current.filter(item => item.status === "uploading")
              )
            }
          />
        ) : null}
      </View>

      {canUpload ? (
        <NewFolderDialog
          open={creatingFolder}
          onOpenChange={setCreatingFolder}
          existing={listing?.folders ?? NO_FOLDERS}
          onCreate={createFolder}
        />
      ) : null}
      <ConfirmDialog
        open={confirmation !== null}
        title={
          confirmation?.kind === "replace"
            ? `Replace ${plural(confirmation.names.length, "file")}?`
            : `Delete ${plural(confirmation?.files.length ?? 0, "file")}?`
        }
        description={
          confirmation?.kind === "replace"
            ? `${confirmation.names.join(", ")} already ${confirmation.names.length === 1 ? "exists" : "exist"} in ${folderName}. Uploading replaces ${confirmation.names.length === 1 ? "it" : "them"}.`
            : confirmation?.kind === "delete"
              ? `${
                  confirmation.files.length === 1
                    ? getFileManagerName(confirmation.files[0]!.key)
                    : plural(confirmation.files.length, "file")
                } will be deleted from ${name}. This can't be undone.`
              : null
        }
        action={confirmation?.kind === "replace" ? "Replace" : "Delete"}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          const current = confirmation;
          setConfirmation(null);
          if (current?.kind === "replace") {
            void upload(current.files, current.prefix);
          } else if (current?.kind === "delete") {
            void deleteFiles(current.files);
          }
        }}
      />
      {canOpen ? (
        <FileViewerDialog
          open={preview !== null}
          onOpenChange={open => {
            if (!open) {
              setPreview(null);
            }
          }}
          uri={preview ? bucket.url?.(preview.key) : undefined}
          name={preview ? getFileManagerName(preview.key) : undefined}
          mimeType={preview?.httpMetadata?.contentType}
          size={preview?.size}
        />
      ) : null}
    </View>
  );
};

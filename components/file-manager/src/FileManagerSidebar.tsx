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
import {
  ChevronRight,
  Folder,
  FolderOpen,
  HardDrive,
  Home
} from "@cyclone-ui/icons";
import { NavigationSidebar } from "@cyclone-ui/navigation-sidebar";
import { Progress } from "@cyclone-ui/progress";
import { Spinner } from "@cyclone-ui/spinner";
import { prettyBytes } from "@stryke/string-format/pretty-bytes";
import type { ViewProps } from "@tamagui/core";
import { Text, View } from "@tamagui/core";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import type { FileManagerStorage } from "./types";
import type { FileManagerFolderState } from "./useBucketListings";
import { getFileManagerName, getFolderPath } from "./utils";

interface FolderTreeContextValue {
  folders: Record<string, FileManagerFolderState>;
  ensure: (prefix: string) => void;
  /** The open folder. */
  prefix: string;
  onNavigate: (prefix: string) => void;
  expanded: ReadonlySet<string>;
  onExpandedChange: (prefix: string, open: boolean) => void;
}

const FolderTreeContext = createContext<FolderTreeContextValue | null>(null);

const useFolderTree = () => {
  const value = use(FolderTreeContext);
  if (!value) {
    throw new Error("A FolderNode must be inside a FileManagerSidebar.");
  }

  return value;
};

const NO_FOLDERS: string[] = [];

/** Lines a subtree's items up under its parent's label. */
const SubfolderList = ({ children, ...props }: ViewProps) => (
  <View
    role="list"
    gap="xs"
    marginLeft="2xl"
    paddingLeft="md"
    borderLeftWidth={1}
    borderLeftColor="hairline"
    {...props}>
    {children}
  </View>
);

/**
 * A folder in the tree: a button that opens or closes its subfolders (which
 * load the first time) beside an item that opens the folder.
 */
const FolderNode = ({ prefix }: { prefix: string }) => {
  const tree = useFolderTree();
  const state = tree.folders[prefix];
  const open = tree.expanded.has(prefix);
  const active = tree.prefix === prefix;
  const name = getFileManagerName(prefix);
  const subfolders = state?.listing?.folders ?? NO_FOLDERS;
  // Known to have no subfolders, so there's nothing to open.
  const leaf =
    state?.listing !== undefined &&
    subfolders.length === 0 &&
    !state.listing.cursor;
  const { ensure } = tree;

  useEffect(() => {
    if (open) {
      ensure(prefix);
    }
  }, [ensure, open, prefix]);

  return (
    <View role="listitem" gap="xs">
      <View flexDirection="row" alignItems="center" gap="xxs">
        {leaf ? (
          // Keeps the label in line with its siblings'.
          <View width={24} flexShrink={0} />
        ) : (
          <Button
            variant="ghost"
            size="6xl"
            circular={true}
            tight={true}
            flexGrow={0}
            flexShrink={0}
            width={24}
            height={24}
            aria-label={open ? `Collapse ${name}` : `Expand ${name}`}
            aria-expanded={open}
            onPress={() => tree.onExpandedChange(prefix, !open)}>
            <Button.Icon>
              {open && state?.loading && !state.listing ? (
                <Spinner size="small" />
              ) : (
                // `Button.Icon` keeps its own color, so a `Text` sets this
                // one; the button's hover and press still brighten it.
                <Text
                  display="flex"
                  color={
                    "subtle group-hover/button:emphasis group-press/button:emphasis" as never
                  }>
                  <View rotate={open ? "90deg" : "0deg"}>
                    <ChevronRight
                      aria-hidden={true}
                      size={14}
                      color="currentColor"
                      animated={true}
                    />
                  </View>
                </Text>
              )}
            </Button.Icon>
          </Button>
        )}
        <NavigationSidebar.Item
          flex={1}
          minWidth={0}
          active={active}
          icon={
            active ? (
              <FolderOpen
                aria-hidden={true}
                size={16}
                color="currentColor"
                animated={true}
              />
            ) : (
              <Folder
                aria-hidden={true}
                size={16}
                color="currentColor"
                animated={true}
              />
            )
          }
          onPress={() => tree.onNavigate(prefix)}>
          {name}
        </NavigationSidebar.Item>
      </View>
      {open && subfolders.length > 0 ? (
        <SubfolderList aria-label={`Folders in ${name}`}>
          {subfolders.map(folder => (
            <FolderNode key={folder} prefix={folder} />
          ))}
        </SubfolderList>
      ) : null}
    </View>
  );
};

/** At 90% the meter turns amber, and red once it's full. */
const getStorageTheme = (ratio: number) =>
  ratio >= 1 ? "danger" : ratio >= 0.9 ? "warning" : undefined;

const StorageMeter = ({ used, total }: FileManagerStorage) => {
  const ratio = total > 0 ? used / total : 0;

  return (
    <View gap="lg" paddingHorizontal="2xl">
      <View
        flexDirection="row"
        alignItems="baseline"
        justifyContent="space-between"
        gap="lg">
        <BodyText size="sm" color="emphasis" fontWeight="medium">
          Storage
        </BodyText>
        <BodyText size="xs" color="subtle" fontVariant={["tabular-nums"]}>
          {`${Math.round(ratio * 100)}%`}
        </BodyText>
      </View>
      <Progress
        // Over the limit stays full: an out-of-range value is indeterminate.
        value={Math.min(used, total)}
        max={total}
        size="xs"
        theme={getStorageTheme(ratio)}
        aria-label="Storage used"
      />
      <BodyText size="xs" color="subtle" fontVariant={["tabular-nums"]}>
        {`${prettyBytes(used)} of ${prettyBytes(total)} used`}
      </BodyText>
    </View>
  );
};

export interface FileManagerSidebarProps extends ViewProps {
  /** The bucket's name, at the top. */
  name: string;
  folders: Record<string, FileManagerFolderState>;
  ensure: (prefix: string) => void;
  /** The open folder. */
  prefix: string;
  onNavigate: (prefix: string) => void;
  /** Shows a storage meter at the bottom. */
  storage?: FileManagerStorage;
}

/**
 * The file manager's sidebar: the bucket's name, its folder tree (from All
 * files, the root, down) and, with `storage`, a storage meter. The open
 * folder's branch opens as you move around.
 */
export const FileManagerSidebar = ({
  name,
  folders,
  ensure,
  prefix,
  onNavigate,
  storage,
  ...props
}: FileManagerSidebarProps) => {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    () => new Set(getFolderPath(prefix))
  );
  // Opens the branch down to the open folder whenever it changes.
  const [shownPrefix, setShownPrefix] = useState(prefix);
  if (shownPrefix !== prefix) {
    setShownPrefix(prefix);
    setExpanded(current => new Set([...current, ...getFolderPath(prefix)]));
  }

  useEffect(() => {
    ensure("");
  }, [ensure]);

  const onExpandedChange = useCallback((folder: string, open: boolean) => {
    setExpanded(current => {
      const next = new Set(current);
      if (open) {
        next.add(folder);
      } else {
        next.delete(folder);
      }

      return next;
    });
  }, []);
  const tree = useMemo<FolderTreeContextValue>(
    () => ({ folders, ensure, prefix, onNavigate, expanded, onExpandedChange }),
    [folders, ensure, prefix, onNavigate, expanded, onExpandedChange]
  );

  const root = folders[""];
  const topFolders = root?.listing?.folders ?? NO_FOLDERS;

  return (
    <View
      width={264}
      flexShrink={0}
      borderRightWidth={1}
      borderRightColor="hairline"
      backgroundColor="surface"
      {...props}>
      <NavigationSidebar aria-label="Folders">
        <NavigationSidebar.Header>
          <View
            flexDirection="row"
            alignItems="center"
            gap="2xl"
            paddingHorizontal="lg">
            <Text
              display="flex"
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
              width={36}
              height={36}
              borderRadius="lg"
              backgroundColor="primary"
              color="canvas">
              <HardDrive aria-hidden={true} size={18} color="currentColor" />
            </Text>
            <View flex={1} minWidth={0}>
              <BodyText
                size="sm"
                color="emphasis"
                fontWeight="600"
                numberOfLines={1}>
                {name}
              </BodyText>
              <BodyText size="xs" color="subtle" numberOfLines={1}>
                Bucket
              </BodyText>
            </View>
          </View>
        </NavigationSidebar.Header>
        <NavigationSidebar.Body>
          <FolderTreeContext value={tree}>
            <NavigationSidebar.Group label="Folders">
              <NavigationSidebar.Item
                active={prefix === ""}
                icon={
                  <Home aria-hidden={true} size={16} color="currentColor" />
                }
                onPress={() => onNavigate("")}>
                All files
              </NavigationSidebar.Item>
              {root?.loading && !root.listing ? (
                <View paddingVertical="lg" alignItems="center">
                  <Spinner size="small" />
                </View>
              ) : topFolders.length > 0 ? (
                <SubfolderList aria-label={`Folders in ${name}`}>
                  {topFolders.map(folder => (
                    <FolderNode key={folder} prefix={folder} />
                  ))}
                </SubfolderList>
              ) : null}
            </NavigationSidebar.Group>
          </FolderTreeContext>
        </NavigationSidebar.Body>
        {storage ? (
          <NavigationSidebar.Footer>
            <StorageMeter {...storage} />
          </NavigationSidebar.Footer>
        ) : null}
      </NavigationSidebar>
    </View>
  );
};

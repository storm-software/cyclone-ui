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

import {
  ChevronRight,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
  getIconByFileName
} from "@cyclone-ui/icons";
import { AnimatePresence } from "@tamagui/animate-presence";
import type { GetProps } from "@tamagui/core";
import { styled } from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import { SizableText } from "@tamagui/text";
import type { KeyboardEvent, ReactNode } from "react";
import {
  cloneElement,
  createContext,
  isValidElement,
  use,
  useContext,
  useState
} from "react";

const FileTreeFrame = styled(YStack, {
  displayName: "FileTree",
  role: "tree",
  width: "100%",
  gap: "lg",
  padding: "5xl",
  borderWidth: 1,
  borderColor: "hairline",
  borderRadius: "container",
  backgroundColor: "surface"
});

const TreeNode = styled(XStack, {
  displayName: "FileTreeNode",
  alignItems: "center",
  minHeight: "7xl",
  gap: "xl",
  paddingHorizontal: "lg",
  paddingVertical: "xs",
  borderRadius: "sm",
  backgroundColor: "hover:secondary-hovered",
  outlineColor: "focus-visible:primary-active",
  outlineWidth: "focus-visible:2px",
  outlineStyle: "focus-visible:solid"
});

const TreeLabel = styled(SizableText, {
  displayName: "FileTreeLabel",
  // Replaces SizableText's `color: "color"`, which isn't a Cyclone theme value.
  color: "subtle",
  fontFamily: "code",
  size: "md",
  fontWeight: 200
});

const TreeChildren = styled(YStack, {
  displayName: "FileTreeChildren",
  role: "group",
  marginLeft: "2xl",
  paddingLeft: "2xl",
  borderLeftWidth: 1,
  borderLeftColor: "hairline",
  gap: "lg"
});

const FileTreeOpenContext = createContext(false);

const defaultFolderIcon = (
  <FolderIcon aria-hidden size="2xl" variant="filled" animated={false} />
);

const defaultFolderOpenIcon = (
  <FolderOpenIcon aria-hidden size="2xl" variant="filled" animated={false} />
);

const getTreeIcon = (icon: ReactNode, color: string): ReactNode =>
  isValidElement<{ color?: string }>(icon)
    ? // eslint-disable-next-line react/no-clone-element
      cloneElement(icon, { color })
    : icon;

export type FileTreeProps = GetProps<typeof FileTreeFrame>;

/** Container for a hierarchical file structure. */
export const FileTree = FileTreeFrame;

export interface FileProps {
  /** File name displayed in tree. */
  name: ReactNode;
  /** Replaces the icon picked from `name` (`package.json`, `vite.config.ts`, `*.tsx`). */
  icon?: ReactNode;
}

/** Leaf in FileTree. */
export const File = ({ name, icon }: FileProps) => {
  const parentOpen = use(FileTreeOpenContext);
  const [hovered, setHovered] = useState(false);
  const color = hovered || parentOpen ? "primary" : "subtle";

  return (
    <TreeNode
      role="treeitem"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}>
      {getTreeIcon(
        icon ??
          getIconByFileName({
            fileName: typeof name === "string" ? name : "",
            "aria-hidden": true,
            size: "2xl",
            variant: "regular",
            animated: false
          }),
        color
      )}
      <TreeLabel color={color}>{name}</TreeLabel>
    </TreeNode>
  );
};

export interface FolderProps {
  /** Folder name displayed in tree. */
  name: ReactNode;
  /** Folder contents. */
  children: ReactNode;
  /** Whether folder starts expanded. @defaultValue false */
  defaultOpen?: boolean;
  /** Replaces default folder icon. */
  icon?: ReactNode;
  /** Replaces the icon displayed while the folder is expanded. */
  openIcon?: ReactNode;
}

/** Expandable branch in FileTree. */
export const Folder = ({
  name,
  children,
  defaultOpen = false,
  icon = defaultFolderIcon,
  openIcon
}: FolderProps) => {
  const parentOpen = useContext(FileTreeOpenContext);
  const [open, setOpen] = useState(defaultOpen);
  const [hovered, setHovered] = useState(false);
  const color = open || hovered || parentOpen ? "primary" : "subtle";

  const toggle = () => setOpen(value => !value);
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggle();
    }
  };

  return (
    <YStack role="none">
      <TreeNode
        role="treeitem"
        aria-expanded={open}
        tabIndex={0}
        cursor="pointer"
        onPress={toggle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onKeyDown={event => onKeyDown(event)}>
        <ChevronRight
          transition="400ms"
          color={color}
          size="lg"
          rotate={open ? "90deg" : "0deg"}
          aria-hidden
        />
        <XStack
          aria-hidden
          data-file-tree-folder-icon={open ? "open" : "closed"}>
          {getTreeIcon(
            open ? (openIcon ?? defaultFolderOpenIcon) : icon,
            color
          )}
        </XStack>
        <TreeLabel color={color}>{name}</TreeLabel>
      </TreeNode>
      <AnimatePresence>
        {open ? (
          <FileTreeOpenContext.Provider value={open || parentOpen}>
            <TreeChildren>{children}</TreeChildren>
          </FileTreeOpenContext.Provider>
        ) : null}
      </AnimatePresence>
    </YStack>
  );
};

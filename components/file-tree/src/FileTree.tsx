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

import { useNonce } from "@cyclone-ui/helpers/nonce";
import {
  ChevronRight,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
  getIconByFileName
} from "@cyclone-ui/icons";
import type { GetProps } from "@tamagui/core";
import { isWeb, styled } from "@tamagui/core";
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

// `grid-template-rows` is what actually interpolates an auto height. A CSS
// `height` transition cannot, because the open size is content-sized.
const FILE_TREE_MOTION = `
.file-tree-branch { display: grid !important; grid-template-rows: 0fr; transition: grid-template-rows 400ms ease; }
.file-tree-branch[data-open="true"] { grid-template-rows: 1fr; }
.file-tree-branch-clip { min-height: 0 !important; overflow: hidden !important; }
.file-tree-chevron { display: flex; transition: rotate 400ms ease; }
.file-tree-chevron[data-open="true"] { rotate: 90deg; }
.file-tree-node { transition: background-color 400ms ease, outline-color 400ms ease; }
.file-tree-label { transition: color 400ms ease; }
@media (prefers-reduced-motion: reduce) {
  .file-tree-branch, .file-tree-chevron, .file-tree-node, .file-tree-label { transition: none; }
}
`;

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
  className: "file-tree-node",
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
  className: "file-tree-label",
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
  <FolderIcon aria-hidden size="2xl" variant="filled" animated={true} />
);

const defaultFolderOpenIcon = (
  <FolderOpenIcon aria-hidden size="2xl" variant="filled" animated={true} />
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
  const nonce = useNonce();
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
      {isWeb && <style nonce={nonce}>{FILE_TREE_MOTION}</style>}
      <TreeNode
        role="treeitem"
        aria-expanded={open}
        tabIndex={0}
        cursor="pointer"
        onPress={toggle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onKeyDown={event => onKeyDown(event)}>
        <XStack
          className="file-tree-chevron"
          {...(!isWeb && { rotate: open ? "90deg" : "0deg" })}
          data-open={open ? "true" : undefined}>
          <ChevronRight color={color} size="lg" aria-hidden />
        </XStack>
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
      <YStack
        className="file-tree-branch"
        // Native has no CSS to close the branch.
        {...(!isWeb && !open && { display: "none" })}
        data-open={open ? "true" : undefined}>
        {/* Stays mounted so the row can ease between 0fr and 1fr. `inert` is
            untyped on YStack; it keeps collapsed rows out of the tab order. */}
        <YStack className="file-tree-branch-clip" {...{ inert: !open }}>
          <FileTreeOpenContext.Provider value={open || parentOpen}>
            <TreeChildren>{children}</TreeChildren>
          </FileTreeOpenContext.Provider>
        </YStack>
      </YStack>
    </YStack>
  );
};

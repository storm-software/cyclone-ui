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

// The `@tamagui/tailwind` variant of FileTree.tsx, installed in its place by
// `cyclone-ui init --style tailwind`. Keep the exports in sync.

import { useNonce } from "@cyclone-ui/helpers/nonce";
import {
  ChevronRight,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
  getIconByFileName
} from "@cyclone-ui/icons";
import { isWeb } from "@tamagui/core";
import type { TailwindViewElement } from "@tamagui/tailwind";
import { styled, Text, View } from "@tamagui/tailwind";
import type { ComponentPropsWithoutRef, KeyboardEvent, ReactNode } from "react";
import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  use,
  useContext,
  useState
} from "react";

// Same motion as FileTree.tsx. `grid-template-rows` interpolates the
// content-sized height; a `height` transition cannot.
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

const FileTreeFrame = styled(
  View,
  "w-full flex-col gap-lg rounded-container border-[1px] border-solid border-hairline bg-surface p-5xl",
  { displayName: "FileTree" }
);

const TreeNode = styled(
  View,
  "file-tree-node min-h-7xl flex-row items-center gap-xl rounded-sm px-lg py-xs hover:bg-secondary-hovered focus-visible:outline-[2px] focus-visible:outline-solid focus-visible:outline-primary-active",
  { displayName: "FileTreeNode" }
);

const TreeLabel = styled(
  Text,
  "file-tree-label font-code text-lg font-extralight",
  { displayName: "FileTreeLabel" }
);

const TreeChildren = styled(
  View,
  // Zero the other widths first: a solid border style gives an unset width
  // the browser's 3px `medium`.
  "ml-2xl flex-col gap-lg border-[0px] border-l-[1px] border-solid border-l-hairline pl-2xl",
  { displayName: "FileTreeChildren" }
);

const FileTreeOpenContext = createContext(false);

const defaultFolderIcon = <FolderIcon aria-hidden size="2xl" animated={true} />;

const defaultFolderOpenIcon = (
  <FolderOpenIcon aria-hidden size="2xl" animated={true} />
);

const getTreeIcon = (icon: ReactNode, color: string): ReactNode =>
  isValidElement<{ color?: string }>(icon)
    ? // eslint-disable-next-line react/no-clone-element
      cloneElement(icon, { color })
    : icon;

// An interface, so the component's declaration names it instead of inlining
// the frame's props.
export interface FileTreeProps extends ComponentPropsWithoutRef<
  typeof FileTreeFrame
> {}

/** Container for a hierarchical file structure. */
export const FileTree = forwardRef<TailwindViewElement, FileTreeProps>(
  (props, forwardedRef) => (
    <FileTreeFrame role="tree" {...props} ref={forwardedRef} />
  )
);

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
            size: "2xl"
          }),
        color
      )}
      <TreeLabel className={`text-${color}`}>{name}</TreeLabel>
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
    <View role="none" className="flex-col">
      {isWeb && <style nonce={nonce}>{FILE_TREE_MOTION}</style>}
      <TreeNode
        role="treeitem"
        aria-expanded={open}
        tabIndex={0}
        className="cursor-pointer"
        onPress={toggle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onKeyDown={event => onKeyDown(event)}>
        <View
          // Native has no CSS to turn the chevron or, below, close the branch.
          className={`file-tree-chevron ${!isWeb && open ? "rotate-[90deg]" : ""}`}
          data-open={open ? "true" : undefined}>
          <ChevronRight color={color} size="lg" aria-hidden />
        </View>
        <View
          className="flex-row"
          aria-hidden
          data-file-tree-folder-icon={open ? "open" : "closed"}>
          {getTreeIcon(
            open ? (openIcon ?? defaultFolderOpenIcon) : icon,
            color
          )}
        </View>
        <TreeLabel className={`text-${color}`}>{name}</TreeLabel>
      </TreeNode>
      <View
        className={`file-tree-branch ${isWeb || open ? "" : "hidden"}`}
        data-open={open ? "true" : undefined}>
        <View className="file-tree-branch-clip" {...{ inert: !open }}>
          <FileTreeOpenContext.Provider value={open || parentOpen}>
            <TreeChildren role="group">{children}</TreeChildren>
          </FileTreeOpenContext.Provider>
        </View>
      </View>
    </View>
  );
};

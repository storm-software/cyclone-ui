import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./FileTree.tsx", import.meta.url), "utf8");
const storiesSource = readFileSync(
  new URL("./FileTree.stories.tsx", import.meta.url),
  "utf8"
);

describe("FileTree color states", () => {
  it("colors every part of an expanded folder as active", () => {
    expect(source).toContain(
      'const color = open || hovered || parentOpen ? "primary" : "subtle";'
    );
    expect(source).toContain(
      "getTreeIcon(\n            open ? (openIcon ?? defaultFolderOpenIcon) : icon,\n            color"
    );
    expect(source).toContain("<TreeLabel color={color}>{name}</TreeLabel>");
  });

  it("colors each file tree row and its contents as active on hover", () => {
    expect(source).toContain(
      'const color = hovered || parentOpen ? "primary" : "subtle";'
    );
    expect(source).toContain(
      "const getTreeIcon = (icon: ReactNode, color: string): ReactNode =>"
    );
    expect(source).toContain("onMouseEnter={() => setHovered(true)}");
    expect(source).toContain("onMouseLeave={() => setHovered(false)}");
  });

  it("animates folder height, row color, and hover background", () => {
    expect(source).toContain("grid-template-rows: 0fr");
    expect(source).toContain('grid-template-rows: 1fr');
    expect(source).toContain('data-open={open ? "true" : undefined}');
    expect(source).toContain('className: "file-tree-node"');
    expect(source).toContain('className: "file-tree-label"');
    expect(source).toContain("transition: rotate 400ms ease");
    expect(source).toContain("transition: background-color 400ms ease");
    expect(source).toContain("transition: color 400ms ease");
  });

  it("colors rendered descendants as active while their folder is expanded", () => {
    expect(source).toContain(
      "const FileTreeOpenContext = createContext(false);"
    );
    expect(source).toContain(
      "const parentOpen = useContext(FileTreeOpenContext);"
    );
    expect(source).toContain(
      'const color = hovered || parentOpen ? "primary" : "subtle";'
    );
    expect(source).toContain(
      "<FileTreeOpenContext.Provider value={open || parentOpen}>"
    );
  });
});

describe("FileTree Storybook validation", () => {
  it("uses a role query compatible with the configured native type environment", () => {
    expect(storiesSource).toContain(
      'canvas.getByRole("treeitem", { name: "components" })'
    );
    expect(storiesSource).not.toContain(".closest(");
  });

  // Tamagui's `onKeyDown` takes the browser event's type directly, so no cast
  // is needed (removed in c694f50b4); folders must still get their key events.
  it("toggles folders from the keyboard with Enter and Space", () => {
    expect(source).toContain("onKeyDown={event => onKeyDown(event)}");
    expect(source).toContain('event.key === "Enter" || event.key === " "');
  });
});

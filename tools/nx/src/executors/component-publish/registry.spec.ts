import { describe, expect, it } from "vitest";
import { importsPackage } from "./registry";

describe("importsPackage", () => {
  it("matches imports, re-exports, dynamic imports and requires, with subpaths", () => {
    expect(importsPackage(`import { StyleSheet } from "react-native";`, "react-native")).toBe(true);
    expect(importsPackage(`import type { ViewStyle } from 'react-native';`, "react-native")).toBe(true);
    expect(importsPackage(`export * from "@scope/pkg/sub";`, "@scope/pkg")).toBe(true);
    expect(importsPackage(`import "motion";`, "motion")).toBe(true);
    expect(importsPackage(`const m = await import("motion/react");`, "motion")).toBe(true);
    expect(importsPackage(`const m = require("motion");`, "motion")).toBe(true);
  });

  it("ignores strings and other packages that only start with the name", () => {
    // FileIcon's file-name map, which made `prettier` a runtime dependency.
    expect(importsPackage(`[Prettier, "prettier.config .prettierrc"],`, "prettier")).toBe(false);
    expect(importsPackage(`import Svg from "react-native-svg";`, "react-native")).toBe(false);
    expect(importsPackage(`const name = "motion";`, "motion")).toBe(false);
  });
});

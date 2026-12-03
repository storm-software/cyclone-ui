import { expect, it } from "vitest";
import { getFileExtensionIcon } from "./FileExtensionIcon";
import { Docker } from "./icons/Docker";
import { File } from "./icons/File";
import { FileDocument } from "./icons/FileDocument";
import { FileZip } from "./icons/FileZip";
import { Git } from "./icons/Git";
import { Jpeg } from "./icons/Jpeg";
import { Json } from "./icons/Json";
import { LanguageTypescript } from "./icons/LanguageTypescript";
import { Svg } from "./icons/Svg";

it("maps extensions, file names and paths to file type icons", () => {
  expect(getFileExtensionIcon("pdf")).toBe(FileDocument);
  expect(getFileExtensionIcon(".PDF")).toBe(FileDocument);
  expect(getFileExtensionIcon("src/index.ts")).toBe(LanguageTypescript);
  expect(getFileExtensionIcon("C:\\repo\\Dockerfile")).toBe(Docker);
  expect(getFileExtensionIcon("notes/data.json")).toBe(Json);
  expect(getFileExtensionIcon("icon.svg")).toBe(Svg);
  expect(getFileExtensionIcon("photo.jpeg")).toBe(Jpeg);
  expect(getFileExtensionIcon("app.zip")).toBe(FileZip);
  expect(getFileExtensionIcon(".gitignore")).toBe(Git);
  expect(getFileExtensionIcon("unknown")).toBe(File);
  expect(getFileExtensionIcon("")).toBe(File);
  expect(getFileExtensionIcon("constructor")).toBe(File);
});

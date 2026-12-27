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

import type { GetProps } from "@tamagui/core";
import { createStyledHOC, styled, View } from "@tamagui/core";
import { Android } from "./icons/Android";
import { ApacheAvro } from "./icons/ApacheAvro";
import { ApacheParquet } from "./icons/ApacheParquet";
import { Appimage } from "./icons/Appimage";
import { Archive } from "./icons/Archive";
import { Asciinema } from "./icons/Asciinema";
import { AudioLines } from "./icons/AudioLines";
import { Babel } from "./icons/Babel";
import { Blender } from "./icons/Blender";
import { Calendar } from "./icons/Calendar";
import { CardAccountDetails } from "./icons/CardAccountDetails";
import { Certificate } from "./icons/Certificate";
import { Cmake } from "./icons/Cmake";
import { Cocoapods } from "./icons/Cocoapods";
import { Cog } from "./icons/Cog";
import { Commitlint } from "./icons/Commitlint";
import { Computer } from "./icons/Computer";
import { Console } from "./icons/Console";
import { Database } from "./icons/Database";
import { Debian } from "./icons/Debian";
import { Diff } from "./icons/Diff";
import { Docker } from "./icons/Docker";
import { DocumentCode } from "./icons/DocumentCode";
import { DocumentReport } from "./icons/DocumentReport";
import { Dotenv } from "./icons/Dotenv";
import { Dotnet } from "./icons/Dotnet";
import { Duckdb } from "./icons/Duckdb";
import { Editorconfig } from "./icons/Editorconfig";
import { Email } from "./icons/Email";
import { Eslint } from "./icons/Eslint";
import { Figma } from "./icons/Figma";
import { File } from "./icons/File";
import { FileDocument } from "./icons/FileDocument";
import { FileZip } from "./icons/FileZip";
import { Flatpak } from "./icons/Flatpak";
import { Git } from "./icons/Git";
import { GnuBash } from "./icons/GnuBash";
import { Graphql } from "./icons/Graphql";
import { Grid3 } from "./icons/Grid3";
import { Handlebars } from "./icons/Handlebars";
import { HardDrive } from "./icons/HardDrive";
import { Homebrew } from "./icons/Homebrew";
import { Image } from "./icons/Image";
import { IntellijIdea } from "./icons/IntellijIdea";
import { Ios } from "./icons/Ios";
import { Jinja } from "./icons/Jinja";
import { Jpeg } from "./icons/Jpeg";
import { Json } from "./icons/Json";
import { JsonWebTokens } from "./icons/JsonWebTokens";
import { Jupyter } from "./icons/Jupyter";
import { Keepassxc } from "./icons/Keepassxc";
import { Key } from "./icons/Key";
import { LanguageC } from "./icons/LanguageC";
import { LanguageCpp } from "./icons/LanguageCpp";
import { LanguageCsharp } from "./icons/LanguageCsharp";
import { LanguageGo } from "./icons/LanguageGo";
import { LanguageHtml5 } from "./icons/LanguageHtml5";
import { LanguageJava } from "./icons/LanguageJava";
import { LanguageJavascript } from "./icons/LanguageJavascript";
import { LanguageJsx } from "./icons/LanguageJsx";
import { LanguageMarkdown } from "./icons/LanguageMarkdown";
import { LanguagePhp } from "./icons/LanguagePhp";
import { LanguagePython } from "./icons/LanguagePython";
import { LanguageRust } from "./icons/LanguageRust";
import { LanguageTypescript } from "./icons/LanguageTypescript";
import { Link } from "./icons/Link";
import { Llvm } from "./icons/Llvm";
import { Lock } from "./icons/Lock";
import { Macos } from "./icons/Macos";
import { Make } from "./icons/Make";
import { Mermaid } from "./icons/Mermaid";
import { Msi } from "./icons/Msi";
import { Nix } from "./icons/Nix";
import { Notebook } from "./icons/Notebook";
import { Npmjs } from "./icons/Npmjs";
import { Nuget } from "./icons/Nuget";
import { Onnx } from "./icons/Onnx";
import { Openstreetmap } from "./icons/Openstreetmap";
import { Opentofu } from "./icons/Opentofu";
import { Openvpn } from "./icons/Openvpn";
import { PaletteSwatch } from "./icons/PaletteSwatch";
import { Postgresql } from "./icons/Postgresql";
import { Powershell } from "./icons/Powershell";
import { Prettier } from "./icons/Prettier";
import { Prisma } from "./icons/Prisma";
import { Pytorch } from "./icons/Pytorch";
import { RedHat } from "./icons/RedHat";
import { Rss } from "./icons/Rss";
import { Snapcraft } from "./icons/Snapcraft";
import { Solidity } from "./icons/Solidity";
import { Stylelint } from "./icons/Stylelint";
import { Svg } from "./icons/Svg";
import { Terraform } from "./icons/Terraform";
import { TextBox } from "./icons/TextBox";
import { Video } from "./icons/Video";
import { VisualStudio } from "./icons/VisualStudio";
import { Vscode } from "./icons/Vscode";
import { Webassembly } from "./icons/Webassembly";
import { Windows } from "./icons/Windows";
import { Yarn } from "./icons/Yarn";
import type { IconComponent, IconProps } from "./types";

const FILE_EXTENSION_ICONS = new Map<string, IconComponent>(
  (
    [
      [FileDocument, "pdf doc docx odt rtf pages wpd"],
      [TextBox, "txt text log nfo"],
      [Grid3, "xls xlsx xlsm ods csv tsv numbers"],
      [DocumentReport, "ppt pptx pps ppsx odp"],
      [Notebook, "epub mobi azw azw3"],
      [Jupyter, "ipynb"],
      [Image, "png gif webp bmp ico tif tiff heic heif avif raw"],
      [Jpeg, "jpg jpeg jfif"],
      [Svg, "svg"],
      [PaletteSwatch, "psd ai sketch xd eps indd"],
      [Figma, "fig"],
      [Blender, "blend"],
      [AudioLines, "mp3 wav flac ogg oga m4a aac wma aiff aif opus mid midi"],
      [Video, "mp4 m4v mov avi mkv webm wmv flv mpg mpeg 3gp ogv"],
      [Asciinema, "cast"],
      [FileZip, "zip"],
      [Archive, "rar 7z tar gz tgz bz2 xz zst lz cab"],
      [HardDrive, "iso img vhd vmdk"],
      // ponytail: one logo per package format (apk is also Alpine)
      [Windows, "exe com"],
      [Msi, "msi"],
      [Macos, "app dmg"],
      [Android, "apk"],
      [Ios, "ipa"],
      [Debian, "deb"],
      [RedHat, "rpm"],
      [Appimage, "appimage"],
      [Snapcraft, "snap"],
      [Flatpak, "flatpak flatpakref"],
      [Computer, "bin"],
      [Database, "db sqlite sqlite3 mdb accdb sql dump"],
      [Duckdb, "duckdb"],
      [Console, "zsh fish bat cmd command"],
      [GnuBash, "sh bash"],
      [Powershell, "ps1 psm1 psd1"],
      [Cog, "ini cfg conf config properties plist"],
      [Dotenv, "env"],
      [Editorconfig, "editorconfig"],
      [Lock, "lock lockb"],
      [Certificate, "pem crt cer der csr p7b p12 pfx"],
      [Key, "key pub gpg pgp asc"],
      [Keepassxc, "kdbx"],
      [JsonWebTokens, "jwt"],
      [Email, "eml msg mbox emlx"],
      [Calendar, "ics ical ifb vcs"],
      [CardAccountDetails, "vcf vcard"],
      [Link, "url webloc lnk desktop"],
      [Git, "gitignore gitattributes gitmodules gitkeep gitconfig mailmap"],
      [Docker, "dockerfile containerfile dockerignore"],
      [Make, "makefile gnumakefile mk"],
      [Cmake, "cmake"],
      [Homebrew, "brewfile"],
      [Eslint, "eslintrc eslintignore"],
      [Prettier, "prettierrc prettierignore"],
      [Stylelint, "stylelintrc stylelintignore"],
      [Babel, "babelrc"],
      [Commitlint, "commitlintrc"],
      [Npmjs, "npmrc npmignore"],
      [Yarn, "yarnrc"],
      [LanguageJavascript, "js mjs cjs"],
      [LanguageTypescript, "ts mts cts"],
      [LanguageJsx, "jsx tsx"],
      [LanguagePython, "py pyw pyi pyc whl"],
      [LanguageRust, "rs"],
      [LanguageGo, "go mod"],
      [LanguageJava, "java jar class war"],
      [LanguageC, "c h"],
      [LanguageCpp, "cpp cc cxx c++ hpp hh hxx"],
      [LanguageCsharp, "cs csx"],
      [Dotnet, "csproj fsproj vbproj"],
      [VisualStudio, "sln"],
      [Vscode, "code-workspace"],
      [IntellijIdea, "iml"],
      [LanguagePhp, "php phtml"],
      [LanguageHtml5, "html htm xhtml"],
      [LanguageMarkdown, "md mdx markdown"],
      [Nix, "nix"],
      [Terraform, "tf tfvars hcl"],
      [Opentofu, "tofu"],
      [Openvpn, "ovpn"],
      [Openstreetmap, "osm"],
      [Postgresql, "pgsql"],
      [Json, "json jsonc json5"],
      [Graphql, "graphql gql"],
      [Prisma, "prisma"],
      [Solidity, "sol"],
      [Webassembly, "wasm wat"],
      [Llvm, "ll"],
      [Handlebars, "hbs handlebars"],
      [Jinja, "j2 jinja jinja2"],
      [Mermaid, "mmd mermaid"],
      [ApacheAvro, "avro"],
      [ApacheParquet, "parquet"],
      [Onnx, "onnx"],
      [Pytorch, "pt pth"],
      [Nuget, "nupkg nuspec"],
      [Cocoapods, "podspec"],
      [Diff, "diff patch"],
      [Rss, "rss"],
      [
        DocumentCode,
        "xml yaml yml toml css scss sass less vue svelte astro rb swift kt kts scala dart lua pl r jl ex exs erl hs clj zig proto"
      ]
    ] as const
  ).flatMap(([icon, extensions]) =>
    extensions.split(" ").map(extension => [extension, icon])
  )
);

/**
 * Get the icon that represents a file extension.
 *
 * @param extension - A file extension (`"pdf"`, `".PDF"`), or a file name or path (`"docs/report.pdf"`, `"Dockerfile"`).
 * @returns The icon for the type of file, or the generic `File` icon when the extension is not recognized.
 */
export const getFileExtensionIcon = (extension: string): IconComponent => {
  const name = extension.trim().toLowerCase().split(/[/\\]/).pop() ?? "";

  return (
    FILE_EXTENSION_ICONS.get(name.slice(name.lastIndexOf(".") + 1)) ?? File
  );
};

const FileExtensionIconFrame = styled(View, {
  transition: "200ms",
  alignItems: "center",
  opacity: "enter:0 exit:0",
  scale: "enter:0.5 exit:0.5"
});

interface FileExtensionIconExtraProps {
  /**
   * A file extension (`"pdf"`, `".PDF"`), or a file name or path (`"docs/report.pdf"`).
   */
  extension: string;
}

type FileExtensionIconRenderProps = GetProps<typeof FileExtensionIconFrame> &
  Pick<
    IconProps,
    "color" | "size" | "variant" | "animated" | "mirrored" | "brandColor"
  > &
  FileExtensionIconExtraProps;

export const getIconByFileExtension = ({
  extension,
  ...props
}: IconProps & FileExtensionIconExtraProps) => {
  const Icon = getFileExtensionIcon(extension);

  return <Icon {...props} />;
};

export const FileExtensionIcon = createStyledHOC(
  FileExtensionIconFrame,
  (
    {
      extension,
      color,
      size,
      variant,
      animated,
      mirrored = false,
      brandColor,
      ...props
    }: FileExtensionIconRenderProps,
    forwardedRef
  ) => {
    return (
      <FileExtensionIconFrame ref={forwardedRef} {...props}>
        {getIconByFileExtension({
          extension,
          size,
          color,
          variant,
          animated,
          mirrored,
          brandColor
        })}
      </FileExtensionIconFrame>
    );
  }
);

export type FileExtensionIconProps = GetProps<typeof FileExtensionIcon>;

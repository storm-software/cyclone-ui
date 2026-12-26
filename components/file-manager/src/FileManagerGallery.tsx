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
import { getFilePreviewKind } from "@cyclone-ui/file-viewer-dialog";
import type { IconComponent } from "@cyclone-ui/icons";
import { Folder, getFileIcon } from "@cyclone-ui/icons";
import { prettyBytes } from "@stryke/string-format/pretty-bytes";
import { isWeb, Text, View } from "@tamagui/core";
import type { FileManagerObject } from "./types";
import { fileManagerDate, KIND_THEMES } from "./FileManagerTable";
import { getFileManagerName } from "./utils";

const GalleryCard = ({
  name,
  details,
  icon: Icon,
  theme,
  thumbnail,
  onPress
}: {
  name: string;
  details: string;
  icon: IconComponent;
  theme?: string;
  /** An image's URL, shown in place of the icon. */
  thumbnail?: string;
  onPress?: () => void;
}) => (
  <View
    {...(onPress
      ? {
          render: "button",
          role: "button",
          type: "button",
          "aria-label": `Open ${name}`,
          cursor: "pointer",
          onPress
        }
      : {})}
    group="card"
    flexDirection="column"
    alignItems="stretch"
    minWidth={0}
    {...(!isWeb && { width: "47%" })}
    gap="xl"
    padding="lg"
    paddingBottom="2xl"
    borderWidth={1}
    borderColor="hairline"
    borderRadius="card"
    backgroundColor={
      onPress ? "surface hover:surface-hovered press:surface-active" : "surface"
    }
    textAlign="left"
    transition="200ms"
    outlineStyle="solid"
    outlineColor="primary"
    outlineOffset={2}
    outlineWidth="0px focus-visible:2px">
    <View
      theme={theme}
      position="relative"
      alignItems="center"
      justifyContent="center"
      width="100%"
      aspectRatio={4 / 3}
      overflow="hidden"
      borderRadius="md"
      backgroundColor="sunken">
      {thumbnail ? (
        <View
          render="img"
          {...({ src: thumbnail, alt: "", loading: "lazy" } as object)}
          // Out of flow, so the image's own size can't stretch the card.
          position="absolute"
          inset={0}
          width="100%"
          height="100%"
          style={{ objectFit: "cover" }}
        />
      ) : (
        <Text display="flex" color="subtle group-hover/card:primary">
          <Icon
            aria-hidden={true}
            size={32}
            color="currentColor"
            animated={false}
          />
        </Text>
      )}
    </View>
    <View gap="xs" paddingHorizontal="md">
      <BodyText
        size="sm"
        color="emphasis"
        fontWeight="medium"
        numberOfLines={1}>
        {name}
      </BodyText>
      <BodyText
        size="xs"
        color="subtle"
        numberOfLines={1}
        fontVariant={["tabular-nums"]}>
        {details}
      </BodyText>
    </View>
  </View>
);

export interface FileManagerGalleryProps {
  folders: string[];
  files: FileManagerObject[];
  onOpenFolder: (prefix: string) => void;
  onOpenFile?: (file: FileManagerObject) => void;
  /** A file's URL, to show images as thumbnails. */
  getUrl?: (key: string) => string | undefined;
}

/** The open folder's subfolders and files as a grid of cards. */
export const FileManagerGallery = ({
  folders,
  files,
  onOpenFolder,
  onOpenFile,
  getUrl
}: FileManagerGalleryProps) => (
  <View
    render="section"
    aria-label="Folders and files"
    // Two columns on a phone.
    {...(isWeb
      ? {
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(min(200px, 40%), 1fr))"
        }
      : { flexDirection: "row", flexWrap: "wrap" })}
    gap="2xl">
    {folders.map(folder => (
      <GalleryCard
        key={folder}
        name={getFileManagerName(folder)}
        details="Folder"
        icon={Folder}
        onPress={() => onOpenFolder(folder)}
      />
    ))}
    {files.map(file => {
      const name = getFileManagerName(file.key);
      const kind = getFilePreviewKind(name, file.httpMetadata?.contentType);

      return (
        <GalleryCard
          key={file.key}
          name={name}
          details={`${prettyBytes(file.size)} · ${fileManagerDate.format(new Date(file.uploaded))}`}
          icon={getFileIcon(name)}
          theme={KIND_THEMES[kind]}
          thumbnail={
            isWeb && kind === "image" ? getUrl?.(file.key) : undefined
          }
          onPress={onOpenFile ? () => onOpenFile(file) : undefined}
        />
      );
    })}
  </View>
);

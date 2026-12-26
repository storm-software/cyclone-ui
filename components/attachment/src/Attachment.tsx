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
import { BytesText } from "@cyclone-ui/bytes-text";
import {
  downloadFile,
  FileViewerDialog,
  getFilePreviewKind,
  useUnsafeFileConfirmation
} from "@cyclone-ui/file-viewer-dialog";
import type { FormControlSize } from "@cyclone-ui/helpers";
import { getFormSizeScale } from "@cyclone-ui/helpers";
import {
  AlertCircle,
  Close,
  Download,
  FileIcon,
  Lock,
  Uploading
} from "@cyclone-ui/icons";
import type { ClientFileResult } from "@cyclone-ui/state";
import type { ViewProps } from "@tamagui/core";
import { isWeb, Text, Theme, View } from "@tamagui/core";
import { Image } from "@tamagui/image";
import { useEffect, useState } from "react";

export type AttachmentProps = Omit<ViewProps, "children"> &
  Partial<Omit<ClientFileResult, "id">> & {
    /** The form control size the attachment is scaled to. Defaults to `md`. */
    controlSize?: FormControlSize;
    /** Hides the remove button. */
    disabled?: boolean;
    /** Called by the remove button; without it, no remove button is shown. */
    onRemove?: () => void;
    /**
     * Called by the cancel button that replaces the remove button while the
     * file uploads. Falls back to `onRemove`.
     */
    onCancel?: () => void;
    /**
     * Called when it's pressed, instead of opening its own `FileViewerDialog`,
     * such as to close a dialog or drawer it's in before opening one.
     */
    onOpen?: () => void;
    /**
     * Marks the file as potentially unsafe: no thumbnail is shown, and opening
     * or downloading it asks for confirmation first.
     */
    unsafe?: boolean;
  };

const TITLE_SIZE = { xs: "xxs", sm: "xs", md: "sm", lg: "md" } as const;
const DESCRIPTION_SIZE = { xs: "xxs", sm: "xs", md: "xs", lg: "sm" } as const;

// A `File` (such as one just picked) has no URL until one is made for it.
const useObjectUrl = (file?: File) => {
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    if (!isWeb || !file || typeof URL.createObjectURL !== "function") {
      return;
    }

    const next = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect, react/set-state-in-effect
    setUrl(next);

    return () => URL.revokeObjectURL(next);
  }, [file]);

  // Native can't make one (Expo's throws), but `pickNativeFiles` keeps the
  // file's own `uri` on it.
  if (!isWeb) {
    return (file as { uri?: string } | undefined)?.uri;
  }

  return file ? url : undefined;
};

// `PNG` from `photo.png`, else `PDF` from `application/pdf`.
const getTypeLabel = (name = "", mimeType = "") => {
  const dot = name.lastIndexOf(".");
  const type =
    dot > 0
      ? name.slice(dot + 1)
      : (mimeType.split("/")[1]?.split(/[+;.]/)[0] ?? "");

  return type.toUpperCase();
};

/**
 * A compact chip for a file: a thumbnail (for images) or the icon for its
 * extension, its name, and its type and size, with download and remove
 * buttons. Pressing it opens the file in a `FileViewerDialog`.
 *
 * @remarks
 * Pass a `uri`, or a `file` (such as one just picked) to preview it from an
 * object URL; only a `uri` gets a download button. While `progress` is between 0 and 100 it shows the uploaded
 * percentage, and the remove button cancels the upload instead. A `failed`
 * status outlines it in the danger color and shows the first danger issue's
 * message.
 */
export const Attachment = ({
  uri: uriProp,
  file,
  name: nameProp,
  size: sizeProp,
  mimeType: mimeTypeProp,
  progress,
  status,
  issues,
  controlSize = "md",
  disabled = false,
  onRemove,
  onCancel,
  onOpen,
  unsafe = false,
  lastModified: _lastModified,
  ...props
}: AttachmentProps) => {
  const objectUrl = useObjectUrl(uriProp ? undefined : file);
  const uri = uriProp ?? objectUrl;
  const name = nameProp ?? file?.name ?? "";
  const size = sizeProp ?? file?.size;
  const mimeType = mimeTypeProp ?? (file?.type || undefined);
  const label = name || "file";
  const [viewerOpen, setViewerOpen] = useState(false);
  // An image that fails to load shows the icon for its extension instead.
  const [brokenUri, setBrokenUri] = useState<string>();

  const { confirm, dialog } = useUnsafeFileConfirmation(unsafe);

  const scale = getFormSizeScale(controlSize);
  const mediaSize = 40 * scale;
  const buttonSize = 28 * scale;

  const failed = status === "failed";
  const uploading = !failed && progress !== undefined && progress < 100;
  const handleRemove = uploading ? (onCancel ?? onRemove) : onRemove;
  // Only a file from elsewhere can be downloaded, not one just picked.
  const downloadable = Boolean(uriProp) && !uploading;
  const isImage = getFilePreviewKind(name, mimeType) === "image";
  const type = getTypeLabel(name, mimeType);

  let description;
  if (failed) {
    description = (
      <Theme name="danger">
        <BodyText
          size={DESCRIPTION_SIZE[controlSize]}
          color="primary"
          numberOfLines={1}
          role="alert">
          {issues?.find(issue => issue.type === "danger")?.message ||
            "Upload failed"}
        </BodyText>
      </Theme>
    );
  } else {
    description = (
      <BodyText
        size={DESCRIPTION_SIZE[controlSize]}
        color="subtle"
        numberOfLines={1}
        aria-live={uploading ? "polite" : undefined}>
        {uploading ? (
          `Uploading… ${Math.round(Math.max(progress, 0))}%`
        ) : (
          <>
            {type}
            {type && size !== undefined ? " · " : null}
            {size !== undefined ? (
              <BytesText
                render="span"
                size={DESCRIPTION_SIZE[controlSize]}
                color="inherit">
                {size}
              </BytesText>
            ) : null}
          </>
        )}
      </BodyText>
    );
  }

  return (
    <View
      position="relative"
      flexDirection="row"
      alignItems="center"
      gap="2xl"
      padding="lg"
      paddingRight={(!disabled && handleRemove) || downloadable ? "lg" : "2xl"}
      maxWidth="100%"
      minWidth={0}
      alignSelf="flex-start"
      borderRadius="card"
      borderWidth={1}
      borderColor="hairline hover:hairline-hovered"
      backgroundColor="surface"
      transition="200ms"
      {...props}>
      <View
        width={mediaSize}
        height={mediaSize}
        flexShrink={0}
        alignItems="center"
        justifyContent="center"
        overflow="hidden"
        borderRadius="md"
        backgroundColor={unsafe ? "black" : "sunken"}
        aria-hidden={true}>
        {failed ? (
          <Theme name="danger">
            {/* Icons only resolve a plain theme key, so the color is set on a
                wrapper whose CSS color the icon inherits. */}
            <Text display="flex" color="primary">
              <AlertCircle
                size={20 * scale}
                color="currentColor"
                variant="bold"
                animated={true}
              />
            </Text>
          </Theme>
        ) : uploading ? (
          <Uploading variant="loop" size={20 * scale} color="subtle" />
        ) : unsafe ? (
          <Lock size={20 * scale} color="white" animated={true} />
        ) : isImage && uri && uri !== brokenUri ? (
          <Image
            src={uri}
            onError={() => setBrokenUri(uri)}
            width={mediaSize}
            height={mediaSize}
            objectFit="cover"
          />
        ) : (
          <FileIcon
            fileName={name}
            size={20 * scale}
            color="subtle"
            animated={true}
          />
        )}
      </View>

      <View flexShrink={1} minWidth={0}>
        <BodyText
          size={TITLE_SIZE[controlSize]}
          fontWeight="500"
          color="emphasis"
          numberOfLines={1}>
          {name || "Unnamed file"}
        </BodyText>
        {description}
      </View>

      {/* Covers the card behind the buttons, so a press anywhere opens it. */}
      {uri && (
        <View
          render="button"
          // Not the default `submit`, inside a form such as a `PromptInput`.
          {...{ type: "button" }}
          aria-label={`Open ${label}`}
          aria-haspopup="dialog"
          position="absolute"
          inset={0}
          zIndex={1}
          borderRadius="card"
          backgroundColor="transparent"
          borderWidth={0}
          cursor="pointer"
          boxShadow="none focus-visible:ring-offset"
          onPress={() => confirm(onOpen ?? (() => setViewerOpen(true)))}
        />
      )}

      {downloadable || (!disabled && handleRemove) ? (
        <View
          position="relative"
          zIndex={2}
          flexDirection="row"
          alignItems="center"
          flexShrink={0}
          marginLeft="auto">
          {downloadable && (
            <Button
              render="a"
              href={uri}
              // Button types `download` as a boolean; the `<a>` attribute also
              // accepts the suggested file name.
              {...{ download: name }}
              tooltip={`Download ${label}`}
              aria-label={`Download ${label}`}
              variant="ghost"
              size={buttonSize}
              tight={true}
              circular={true}
              onPress={(event: { preventDefault: () => void }) => {
                if (unsafe) {
                  event.preventDefault();
                  confirm(() => downloadFile(uri!, name));
                }
              }}>
              <Button.Icon>
                <Download />
              </Button.Icon>
            </Button>
          )}
          {!disabled && handleRemove && (
            <Button
              variant="ghost"
              aria-label={`${uploading ? "Cancel uploading" : "Remove"} ${label}`}
              tooltip={`${uploading ? "Cancel uploading" : "Remove"} ${label}`}
              size={buttonSize}
              tight={true}
              circular={true}
              onPress={handleRemove}>
              <Button.Icon>
                <Close />
              </Button.Icon>
            </Button>
          )}
        </View>
      ) : null}

      {/* An overlay, so the card itself never switches theme (which would
          remount its thumbnail). */}
      <Theme name="danger">
        <View
          transition="200ms"
          opacity={failed ? 1 : 0}
          position="absolute"
          inset={-1}
          zIndex={3}
          borderRadius="card"
          borderWidth={1}
          borderColor="primary"
          pointerEvents="none"
        />
      </Theme>

      {/* Inside the card, so clicks in the (portaled) dialog bubble through
          it like the rest of the attachment. */}
      {uri && !onOpen && (
        <FileViewerDialog
          open={viewerOpen}
          onOpenChange={setViewerOpen}
          uri={uri}
          name={name}
          mimeType={mimeType}
          size={size}
        />
      )}
      {dialog}
    </View>
  );
};

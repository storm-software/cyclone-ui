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

import { Accordion } from "@cyclone-ui/accordion";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { HeadingTitleText } from "@cyclone-ui/heading-text";
import {
  Computer,
  DeviceIcon,
  Download,
  DownloadOutline,
  getDeviceIcon
} from "@cyclone-ui/icons";
import { Link } from "@cyclone-ui/link";
import { Tag } from "@cyclone-ui/tag";
import type { ViewProps } from "@tamagui/core";
import { View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";

export type ApplicationDownloadArchitecture = "arm64" | "x64";

export interface ApplicationDownloadFile {
  /** Such as "Mac (ARM64)" or "Linux .deb (x64)". */
  label: string;
  href: string;
  /**
   * The CPU architecture the file is built for. Defaults to the one named in
   * `label` (`ARM64`/`aarch64`, or `x64`/`x86_64`/`amd64`).
   */
  arch?: ApplicationDownloadArchitecture;
}

export interface ApplicationDownloadPlatform {
  /** The operating system (`"macOS"`, `"Windows"`, `"Linux"`), which picks the icon and matches the visitor's device. */
  os: string;
  /** The card's title. Defaults to `os`. */
  label?: string;
  /** The downloads, recommended first: the header button links to the first one. */
  files: ApplicationDownloadFile[];
}

export interface ApplicationDownloadRelease {
  /** Such as "2.4". */
  version: string;
  platforms: ApplicationDownloadPlatform[];
  releaseNotesHref?: string;
}

export interface ApplicationDownloadProps extends Omit<ViewProps, "children"> {
  /** The application's name, shown as "Download \{name\}". */
  name: string;
  /** The application's icon, drawn in a tile beside the title. */
  icon?: ReactNode;
  /** Defaults to "Available for …" with the latest release's platforms. */
  description?: string;
  /** Newest first. The first is open and marked "Latest". */
  releases: ApplicationDownloadRelease[];
  /**
   * The visitor's operating system name or user-agent string. Defaults to
   * `navigator.userAgent` in the browser (nothing is suggested on the server).
   */
  os?: string;
  /**
   * The visitor's CPU architecture, which picks the header button's file.
   * Without `os`, it defaults to the one Chromium browsers report through
   * User-Agent Client Hints. Other browsers don't report it reliably, so the
   * button then links to the platform's first file.
   */
  arch?: ApplicationDownloadArchitecture;
  /**
   * Fills the page edge to edge: drops the releases' outer border and rounded
   * corners, for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

const LINUX =
  /linux|ubuntu|debian|fedora|\barch|manjaro|cachyos|mint|centos|red ?hat|rhel|suse|alpine|kali|nixos/i;

/**
 * The platform for a device: the one with the same icon as `os` (Ubuntu for
 * Ubuntu), or else any Linux platform for a Linux device.
 */
export const getSuggestedPlatform = (
  platforms: ApplicationDownloadPlatform[],
  os: string | undefined
): ApplicationDownloadPlatform | undefined => {
  if (!os) {
    return undefined;
  }

  const icon = getDeviceIcon(os);
  if (icon === Computer) {
    return undefined;
  }

  return (
    platforms.find(platform => getDeviceIcon(platform.os) === icon) ??
    (!/android/i.test(os) && LINUX.test(os)
      ? platforms.find(platform => LINUX.test(platform.os))
      : undefined)
  );
};

const ARCHITECTURES: [ApplicationDownloadArchitecture, RegExp][] = [
  ["arm64", /\b(?:arm64|aarch64)\b/i],
  ["x64", /\b(?:x64|x86[_-]64|amd64)\b/i]
];

const archOf = (file: ApplicationDownloadFile) =>
  file.arch ??
  ARCHITECTURES.find(([, pattern]) => pattern.test(file.label))?.[0];

/** The platform's file for `arch`, or `undefined` when none is built for it. */
export const getSuggestedFile = (
  platform: ApplicationDownloadPlatform,
  arch: ApplicationDownloadArchitecture | undefined
) => (arch ? platform.files.find(file => archOf(file) === arch) : undefined);

interface UADataValues {
  architecture?: string;
  bitness?: string;
}

/**
 * The architecture from User-Agent Client Hints (Chromium only), or
 * `undefined` when the browser doesn't report one we can trust.
 */
const useClientHintsArchitecture = (enabled: boolean) => {
  const [arch, setArch] = useState<ApplicationDownloadArchitecture>();

  useEffect(() => {
    const data = (
      navigator as {
        userAgentData?: {
          getHighEntropyValues: (hints: string[]) => Promise<UADataValues>;
        };
      }
    ).userAgentData;
    if (!enabled || !data) {
      return undefined;
    }

    let current = true;
    data
      .getHighEntropyValues(["architecture", "bitness"])
      .then(({ architecture, bitness }) => {
        if (current && bitness === "64") {
          setArch(
            architecture === "arm"
              ? "arm64"
              : architecture === "x86"
                ? "x64"
                : undefined
          );
        }
      })
      // The browser may refuse the hints (NotAllowedError): keep the OS only.
      .catch(() => {});

    return () => {
      current = false;
    };
  }, [enabled]);

  return enabled ? arch : undefined;
};

const subscribe = () => () => {};

/** The user agent in the browser, `undefined` on the server and while hydrating. */
const useUserAgent = () =>
  useSyncExternalStore(
    subscribe,
    () => navigator.userAgent,
    () => undefined
  );

const labelOf = (platform: ApplicationDownloadPlatform) =>
  platform.label ?? platform.os;

// Hermes (React Native) has no `Intl.ListFormat`.
const formatList = (items: string[]) =>
  typeof Intl.ListFormat === "function"
    ? new Intl.ListFormat("en", { type: "conjunction" }).format(items)
    : items.join(", ");

const PlatformCard = ({
  platform,
  suggested,
  suggestedFile
}: {
  platform: ApplicationDownloadPlatform;
  suggested: boolean;
  /** The file built for the visitor's architecture, marked "For your device". */
  suggestedFile?: ApplicationDownloadFile;
}) => (
  <View
    role="listitem"
    aria-label={
      suggested ? `${labelOf(platform)}, suggested for you` : undefined
    }
    flexGrow={1}
    flexBasis={240}
    minWidth={0}
    borderRadius="card"
    borderWidth={1}
    borderColor={suggested ? "primary" : "hairline"}
    backgroundColor="elevated"
    overflow="hidden">
    <View
      flexDirection="row"
      alignItems="center"
      gap="lg"
      minHeight={48}
      paddingHorizontal="2xl"
      paddingVertical="md">
      <DeviceIcon os={platform.os} size={20} color="ink" aria-hidden={true} />
      <BodyText render="h4" color="emphasis" fontWeight="medium" flexShrink={1}>
        {labelOf(platform)}
      </BodyText>
      {suggested ? (
        <Tag variant="tertiary" circular={true} marginLeft="auto">
          <Tag.Text size="xs" color="primary">
            Suggested for you
          </Tag.Text>
        </Tag>
      ) : null}
    </View>
    <View role="list">
      {platform.files.map(file => {
        const best = file === suggestedFile;

        return (
          <View
            key={file.href}
            role="listitem"
            render="a"
            {...({ href: file.href, download: "" } as object)}
            aria-label={`Download ${file.label}${best ? ", for your device" : ""}`}
            flexDirection="row"
            alignItems="center"
            justifyContent="space-between"
            gap="lg"
            paddingHorizontal="2xl"
            paddingVertical="xl"
            borderTopWidth={1}
            borderColor="hairline"
            cursor="pointer"
            textDecorationLine="none"
            backgroundColor={
              best
                ? "floating hover:floating-hovered"
                : "transparent hover:floating-hovered"
            }
            outlineStyle="solid"
            outlineColor="primary"
            outlineOffset={-2}
            outlineWidth="0px focus-visible:2px">
            <BodyText
              render="span"
              color={best ? "emphasis" : "ink"}
              fontWeight={best ? "medium" : undefined}
              numberOfLines={1}
              flexShrink={1}>
              {file.label}
            </BodyText>
            <View
              flexDirection="row"
              alignItems="center"
              gap="lg"
              flexShrink={0}>
              {best ? (
                <BodyText render="span" size="xs" color="primary">
                  For your device
                </BodyText>
              ) : null}
              <DownloadOutline
                aria-hidden={true}
                size={20}
                color={best ? "primary" : "subtle"}
              />
            </View>
          </View>
        );
      })}
    </View>
  </View>
);

/**
 * A download page for an application: its icon, "Download" and the name and a
 * button for the visitor's operating system, then an accordion of releases
 * (newest first, the first open and marked "Latest"). Each release has a card
 * of download links per operating system, with a `DeviceIcon`. The card that
 * matches the visitor's device, or the closest one (any Linux card for a
 * Linux distribution), is marked "Suggested for you".
 */
export const ApplicationDownload = ({
  name,
  icon,
  description,
  releases,
  os,
  arch,
  fullScreen = false,
  ...props
}: ApplicationDownloadProps) => {
  const userAgent = useUserAgent();
  const device = os ?? userAgent;
  // A given `os` is not this browser's, so its hints don't apply.
  const hintedArch = useClientHintsArchitecture(os === undefined);
  const deviceArch = arch ?? hintedArch;
  const latest = releases[0];
  const suggested = latest
    ? getSuggestedPlatform(latest.platforms, device)
    : undefined;
  const archFile = suggested
    ? getSuggestedFile(suggested, deviceArch)
    : undefined;
  const primaryFile = archFile ?? suggested?.files[0];

  return (
    <View gap="5xl" {...props}>
      <View
        render="header"
        flexDirection="row"
        flexWrap="wrap"
        alignItems="center"
        gap="3xl">
        {icon ? (
          <View
            width={96}
            height={96}
            borderRadius="container"
            backgroundColor="floating"
            alignItems="center"
            justifyContent="center"
            flexShrink={0}>
            {icon}
          </View>
        ) : null}
        <View gap="lg" flexShrink={1} minWidth={0} alignItems="flex-start">
          <HeadingTitleText render="h1">Download {name}</HeadingTitleText>
          <BodyText color="subtle">
            {description ??
              (latest
                ? `Available for ${formatList(latest.platforms.map(labelOf))}.`
                : null)}
          </BodyText>
          {suggested && primaryFile ? (
            <Button
              render="a"
              // `Button` defaults to the button role, even as an anchor.
              role="link"
              href={primaryFile.href}
              {...{ download: "" }}
              aria-label={`Download ${name} for ${labelOf(suggested)} (${primaryFile.label})`}
              flexGrow={0}
              marginTop="md"
              textDecorationLine="none">
              <Button.Text>
                Download for {archFile ? archFile.label : labelOf(suggested)}
              </Button.Text>
              <Button.Icon>
                <Download />
              </Button.Icon>
            </Button>
          ) : null}
        </View>
      </View>
      {releases.length > 0 ? (
        <Accordion
          icon="chevron"
          defaultValue={latest ? [latest.version] : []}
          borderRadius={fullScreen ? 0 : "container"}>
          {releases.map((release, index) => {
            const match = getSuggestedPlatform(release.platforms, device);

            return (
              <Accordion.Item key={release.version} value={release.version}>
                <Accordion.Item.Header>
                  <View flexDirection="row" alignItems="center" gap="xl">
                    <Accordion.Item.Header.Heading>
                      {release.version}
                    </Accordion.Item.Header.Heading>
                    {index === 0 ? (
                      <Tag variant="tertiary" circular={true}>
                        <Tag.Text size="xs" color="emphasis">
                          Latest
                        </Tag.Text>
                      </Tag>
                    ) : null}
                  </View>
                </Accordion.Item.Header>
                <Accordion.Item.Content>
                  <View gap="3xl">
                    <View
                      role="list"
                      aria-label={`${name} ${release.version} downloads`}
                      flexDirection="row"
                      flexWrap="wrap"
                      gap="2xl">
                      {release.platforms.map(platform => (
                        <PlatformCard
                          key={platform.os}
                          platform={platform}
                          suggested={platform === match}
                          suggestedFile={
                            platform === match
                              ? getSuggestedFile(platform, deviceArch)
                              : undefined
                          }
                        />
                      ))}
                    </View>
                    {release.releaseNotesHref ? (
                      <Link
                        href={release.releaseNotesHref}
                        alignSelf="flex-start">
                        View release notes →
                      </Link>
                    ) : null}
                  </View>
                </Accordion.Item.Content>
              </Accordion.Item>
            );
          })}
        </Accordion>
      ) : null}
    </View>
  );
};

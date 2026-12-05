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
import { AlpineLinux } from "./icons/AlpineLinux";
import { Android } from "./icons/Android";
import { ArchLinux } from "./icons/ArchLinux";
import { Cachyos } from "./icons/Cachyos";
import { Centos } from "./icons/Centos";
import { Computer } from "./icons/Computer";
import { Debian } from "./icons/Debian";
import { Fedora } from "./icons/Fedora";
import { Freebsd } from "./icons/Freebsd";
import { Ios } from "./icons/Ios";
import { KaliLinux } from "./icons/KaliLinux";
import { Linux } from "./icons/Linux";
import { LinuxMint } from "./icons/LinuxMint";
import { Macos } from "./icons/Macos";
import { Manjaro } from "./icons/Manjaro";
import { Nixos } from "./icons/Nixos";
import { Openbsd } from "./icons/Openbsd";
import { Opensuse } from "./icons/Opensuse";
import { RedHat } from "./icons/RedHat";
import { Suse } from "./icons/Suse";
import { Ubuntu } from "./icons/Ubuntu";
import { Windows } from "./icons/Windows";
import type { IconComponent, IconProps } from "./types";

/**
 * Operating systems, tested in order against the lower-case name. iOS and Android come first, because their user agents also say `like Mac OS X` and `Linux`, and the distributions come before `Linux`.
 */
const OPERATING_SYSTEMS: [IconComponent, RegExp][] = [
  [Ios, /\b(?:ios|ipados|iphone|ipad|ipod)\b/],
  [Android, /\bandroid\b/],
  [Windows, /\bwin(?:dows|32|64|nt)\b/],
  [Macos, /\bmac ?os\b|\bmacintosh\b|\bdarwin\b/],
  [Ubuntu, /ubuntu/],
  [Debian, /\bdebian\b/],
  [Fedora, /\bfedora\b/],
  [ArchLinux, /\barch(?:linux|\b)/],
  [Manjaro, /\bmanjaro\b/],
  [Cachyos, /\bcachyos\b/],
  [LinuxMint, /\bmint\b/],
  [Centos, /\bcentos\b/],
  [RedHat, /\bred ?hat\b|\brhel\b/],
  [Opensuse, /\bopensuse\b/],
  [Suse, /\bsuse\b|\bsles\b/],
  [AlpineLinux, /\balpine\b/],
  [KaliLinux, /\bkali\b/],
  [Nixos, /\bnixos\b/],
  [Freebsd, /\bfreebsd\b/],
  [Openbsd, /\bopenbsd\b/],
  [Linux, /\blinux\b/]
];

/**
 * Get the icon that represents a device's operating system.
 *
 * @param os - An operating system name, as a user-agent parser reports it (`"Mac OS"`, `"iOS"`, `"Ubuntu"`), or a whole user-agent string.
 * @returns The icon for the operating system (`Macos` for `"Mac OS"`), or the generic `Computer` icon when it is not recognized.
 */
export const getDeviceIcon = (os: string): IconComponent => {
  const name = os.trim().toLowerCase();

  return (
    OPERATING_SYSTEMS.find(([, pattern]) => pattern.test(name))?.[0] ?? Computer
  );
};

const DeviceIconFrame = styled(View, {
  transition: "200ms",
  alignItems: "center",
  opacity: "enter:0 exit:0",
  scale: "enter:0.5 exit:0.5"
});

interface DeviceIconExtraProps {
  /**
   * The device's operating system name (`"Windows"`, `"Mac OS"`, `"Android"`), or a whole user-agent string.
   */
  os: string;
}

type DeviceIconRenderProps = GetProps<typeof DeviceIconFrame> &
  Pick<IconProps, "color" | "size" | "variant" | "animated" | "mirrored"> &
  DeviceIconExtraProps;

export const getIconByDevice = ({
  os,
  ...props
}: IconProps & DeviceIconExtraProps) => {
  const Icon = getDeviceIcon(os);

  return <Icon {...props} />;
};

/**
 * An icon for a device's operating system, from its name or a user-agent string (`"iOS"`, `"Mozilla/5.0 (Windows NT 10.0; Win64; x64) …"`). Unrecognized systems get the generic `Computer` icon.
 */
export const DeviceIcon = createStyledHOC(
  DeviceIconFrame,
  (
    {
      os,
      color,
      size,
      variant = "regular",
      animated = false,
      mirrored = false,
      ...props
    }: DeviceIconRenderProps,
    forwardedRef
  ) => {
    return (
      <DeviceIconFrame ref={forwardedRef} {...props}>
        {getIconByDevice({
          os,
          size,
          color,
          variant,
          animated,
          mirrored
        })}
      </DeviceIconFrame>
    );
  }
);

export type DeviceIconProps = GetProps<typeof DeviceIcon>;

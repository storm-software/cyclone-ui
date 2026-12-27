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
import { AndroidVariant } from "./icons/AndroidVariant";
import { Apple } from "./icons/Apple";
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
const OPERATING_SYSTEMS: [IconComponent, RegExp, "filled" | "regular"][] = [
  [Ios, /\b(?:ios|ipados|iphone|ipad|ipod)\b/, "filled"],
  [AndroidVariant, /\bandroid\b/, "filled"],
  [Windows, /\bwin(?:dows|32|64|nt)\b/, "filled"],
  [Apple, /\bmac ?os\b|\bmacintosh\b|\bdarwin\b/, "filled"],
  [Ubuntu, /ubuntu/, "filled"],
  [Debian, /\bdebian\b/, "filled"],
  [Fedora, /\bfedora\b/, "filled"],
  [ArchLinux, /\barch(?:linux|\b)/, "filled"],
  [Manjaro, /\bmanjaro\b/, "filled"],
  [Cachyos, /\bcachyos\b/, "filled"],
  [LinuxMint, /\bmint\b/, "filled"],
  [Centos, /\bcentos\b/, "filled"],
  [RedHat, /\bred ?hat\b|\brhel\b/, "filled"],
  [Opensuse, /\bopensuse\b/, "filled"],
  [Suse, /\bsuse\b|\bsles\b/, "filled"],
  [AlpineLinux, /\balpine\b/, "filled"],
  [KaliLinux, /\bkali\b/, "filled"],
  [Nixos, /\bnixos\b/, "filled"],
  [Freebsd, /\bfreebsd\b/, "filled"],
  [Openbsd, /\bopenbsd\b/, "filled"],
  [Linux, /\blinux\b/, "filled"]
];

const matchOperatingSystem = (os: string) => {
  const name = os.trim().toLowerCase();

  return OPERATING_SYSTEMS.find(([, pattern]) => pattern.test(name));
};

/**
 * Get the icon that represents a device's operating system.
 *
 * @param os - An operating system name, as a user-agent parser reports it (`"Mac OS"`, `"iOS"`, `"Ubuntu"`), or a whole user-agent string.
 * @returns The icon for the operating system (`Apple` for `"Mac OS"`), or the generic `Computer` icon when it is not recognized.
 */
export const getDeviceIcon = (os: string): IconComponent => {
  return matchOperatingSystem(os)?.[0] ?? Computer;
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
  Pick<
    IconProps,
    "color" | "size" | "variant" | "animated" | "mirrored" | "brandColor"
  > &
  DeviceIconExtraProps;

export const getIconByDevice = ({
  os,
  variant,
  ...props
}: IconProps & DeviceIconExtraProps) => {
  const match = matchOperatingSystem(os);
  const Icon = match?.[0] ?? Computer;

  return <Icon variant={variant ?? match?.[2] ?? "regular"} {...props} />;
};

/**
 * An icon for a device's operating system, from its name or a user-agent string (`"iOS"`, `"Mozilla/5.0 (Windows NT 10.0; Win64; x64) …"`). A recognized system uses the `filled` or `regular` variant listed for it. Unrecognized systems get the generic `Computer` icon.
 */
export const DeviceIcon = createStyledHOC(
  DeviceIconFrame,
  (
    {
      os,
      color,
      size,
      variant,
      animated,
      mirrored = false,
      brandColor,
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
          mirrored,
          brandColor
        })}
      </DeviceIconFrame>
    );
  }
);

export type DeviceIconProps = GetProps<typeof DeviceIcon>;

import { expect, it } from "vitest";
import { getDeviceIcon } from "./DeviceIcon";
import { AndroidVariant } from "./icons/AndroidVariant";
import { Apple } from "./icons/Apple";
import { ArchLinux } from "./icons/ArchLinux";
import { Computer } from "./icons/Computer";
import { Fedora } from "./icons/Fedora";
import { Ios } from "./icons/Ios";
import { Linux } from "./icons/Linux";
import { Opensuse } from "./icons/Opensuse";
import { RedHat } from "./icons/RedHat";
import { Suse } from "./icons/Suse";
import { Ubuntu } from "./icons/Ubuntu";
import { Windows } from "./icons/Windows";

it("maps operating system names to icons", () => {
  expect(getDeviceIcon("Windows")).toBe(Windows);
  expect(getDeviceIcon("Mac OS")).toBe(Apple);
  expect(getDeviceIcon("macOS")).toBe(Apple);
  expect(getDeviceIcon("iOS")).toBe(Ios);
  expect(getDeviceIcon("iPadOS")).toBe(Ios);
  expect(getDeviceIcon(" Android ")).toBe(AndroidVariant);
  expect(getDeviceIcon("Arch")).toBe(ArchLinux);
  expect(getDeviceIcon("Red Hat")).toBe(RedHat);
  expect(getDeviceIcon("openSUSE")).toBe(Opensuse);
  expect(getDeviceIcon("SUSE")).toBe(Suse);
  expect(getDeviceIcon("Linux")).toBe(Linux);
  expect(getDeviceIcon("Chrome OS")).toBe(Computer);
  expect(getDeviceIcon("")).toBe(Computer);
});

it("reads the operating system from a user-agent string", () => {
  expect(
    getDeviceIcon(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    )
  ).toBe(Windows);
  expect(
    getDeviceIcon(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15"
    )
  ).toBe(Apple);
  expect(
    getDeviceIcon(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
    )
  ).toBe(Ios);
  expect(
    getDeviceIcon(
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
    )
  ).toBe(AndroidVariant);
  expect(
    getDeviceIcon(
      "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0"
    )
  ).toBe(Ubuntu);
  expect(
    getDeviceIcon(
      "Mozilla/5.0 (X11; Fedora; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0"
    )
  ).toBe(Fedora);
  expect(
    getDeviceIcon(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    )
  ).toBe(Linux);
  expect(
    getDeviceIcon(
      "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    )
  ).toBe(Computer);
});

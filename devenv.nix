{ pkgs, lib, ... }:
{
  name = "storm-software/cyclone-ui";

  dotenv = {
    enable = lib.mkDefault true;
    filename = [
      ".env"
      ".env.local"
    ];
    disableHint = true;
  };

  packages = with pkgs; [
    ttfautohint
    (callPackage ./font-maker.nix { })
  ];

  # Orca confines MCP config reads to the workspace. The default Nix-store
  # symlink escapes that boundary; copy on each shell entry to keep it current.
  files.".mcp.json".copyMode = "copy";

  # The production profile installs dependencies as a visible task.
  # Disable the implicit install during shell capture for every profile.
  languages.javascript.pnpm.install.enable = lib.mkForce false;

  # apps/storybook-native on an Android emulator
  # (`devenv --profile mobile shell`). A profile, so the base shell and CI never
  # download the Android SDK. Versions follow React Native 0.88 (Expo SDK 58):
  # compileSdk 37, build-tools 36/37, NDK 27.1, JDK 17 (the NDK and build
  # tools are only used by `expo run:android` dev builds; Expo Go needs neither).
  # The SDK is read-only in the Nix store: add missing pieces here, not with
  # Android Studio's SDK Manager.
  #
  # `storybook-avd` creates the "cyclone" emulator once (AVDs live in
  # ./.android), `storybook-emulator` starts it, and
  # `pnpm nx run storybook-native:android` opens the Storybook on it.
  profiles.mobile.module = {
    android = {
      enable = true;
      reactNative.enable = true;
      platforms.version = [
        "36"
        "37"
      ];
      buildTools.version = [
        "36.0.0"
        "37.0.0"
      ];
      ndk.version = [ "27.1.12297006" ];
      emulator.enable = true;
      # x86_64 only: it runs on KVM, arm64 images would be emulated. Google
      # APIs (not Play Store) images, which allow `adb root`.
      systemImages.enable = true;
      systemImageTypes = [ "google_apis" ];
      abis = [ "x86_64" ];
      googleTVAddOns.enable = false;
    };
    # Gradle for React Native 0.88 wants JDK 17; the base shell's JDK 25 is
    # for the Maven tooling.
    languages.java.jdk.package = lib.mkForce pkgs.jdk17;

    scripts.storybook-avd = {
      description = "Create the \"cyclone\" Android emulator (API 36, x86_64)";
      exec = ''
        echo no | avdmanager create avd --force --name cyclone \
          --package "system-images;android-36;google_apis;x86_64" \
          --device pixel_7
      '';
    };
    scripts.storybook-emulator = {
      description = "Start the \"cyclone\" Android emulator";
      # The android module puts build-tools/lib64 and the NDK's lib on
      # LD_LIBRARY_PATH; their older libc++ shadows the emulator's own
      # ("undefined symbol: …__hash_memory"). Drop them for the emulator only.
      exec = ''
        LD_LIBRARY_PATH=$(printf %s "$LD_LIBRARY_PATH" | tr : "\n" \
          | grep -vE "/(build-tools|ndk-bundle)/" | paste -sd:) \
          exec emulator -avd cyclone -gpu auto "$@"
      '';
    };
  };

  languages = {
    python = {
      venv.enable = true;
      manylinux.enable = lib.mkForce false;
    };
    java = {
      enable = true;
      jdk.package = pkgs.jdk25;
      lsp.enable = true;
      maven.enable = true;
    };
  };
}

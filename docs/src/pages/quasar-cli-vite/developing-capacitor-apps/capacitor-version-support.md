---
title: Capacitor versions
desc: (@quasar/app-vite) Supported Capacitor versions in Quasar. How to upgrade to a newer Capacitor version.
---

The officially supported versions of Capacitor are v5+.

## Upgrading Capacitor

If you previously used a lower version of Capacitor and you want to upgrade to a newer version, then:

Follow Capacitor's official [upgrade guide](https://capacitorjs.com/docs/updating/9-0) for the target major version, using the documentation version selector when upgrading to an older supported major. The guides cover dependency updates, native project migrations, and required toolchain changes that cannot be handled safely by changing package versions alone.

Before upgrading, commit or back up `/src-capacitor`, including any native changes. Run the migration commands from `/src-capacitor`, use the lockfile and package manager already selected by the project, and verify both native targets after the upgrade.

It would also be wise to check the changelog of Capacitor itself to see what breaking changes it has.

When adding Capacitor mode, Quasar CLI scaffolds the latest Capacitor version that your Node.js version can run: v9 on Node v24+, v8 otherwise.

## Capacitor v9

> [!IMPORTANT]
> **Requirements**
>
> - Node v24+
> - Xcode 27+ (for iOS)
> - Xcode Command Line Tools
> - iOS 16+
> - Android Studio 2026.1.4+
> - Android SDK (minimum API 26; compile and target API 37)

Assuming that you've installed Capacitor mode already, this is how your dependencies in `/src-capacitor/package.json` should look like:

```json /src-capacitor/package.json
{
  "dependencies": {
    "@capacitor/app": "^9.0.0",
    "@capacitor/core": "^9.0.0",
    "@capacitor/splash-screen": "^9.0.0"
  },
  "devDependencies": {
    "@capacitor/cli": "^9.0.0"
  }
}
```

The `@capacitor/app` and `@capacitor/splash-screen` plugins are optional, but Quasar can provide additional UI behavior when they are installed.

On Android, the System Bars `insetsHandling` option now defaults to `'native'`, so Capacitor no longer supplies the `--safe-area-inset-*` CSS variables. Quasar components fall back to the standard `env(safe-area-inset-*)` values, so no change is needed on the Quasar side.

> [!WARNING]
> **HTTPS dev server on Android**
>
> When `devServer.https` is enabled, Quasar installs `@jcesarmobile/ssl-skip` into `/src-capacitor`. Its latest release (v0.9.0) does not build with the Android Gradle Plugin 9 that Capacitor v9 requires. Until the plugin is updated, use a plain HTTP dev server for Android with Capacitor v9.

## Capacitor v8

> [!IMPORTANT]
> **Requirements**
>
> - Node v22.22+
> - Xcode 26+ (for iOS)
> - Xcode Command Line Tools
> - iOS 15+
> - Android Studio Otter 2025.2.1+
> - Android SDK (minimum API 24; compile and target API 36)

Capacitor v8 uses Swift Package Manager by default when adding a new iOS platform. CocoaPods is only required when maintaining or explicitly creating a CocoaPods-based iOS project.

Assuming that you've installed Capacitor mode already, this is how your dependencies in `/src-capacitor/package.json` should look like:

```json /src-capacitor/package.json
{
  "dependencies": {
    "@capacitor/app": "^8.0.0",
    "@capacitor/core": "^8.0.0",
    "@capacitor/splash-screen": "^8.0.0"
  },
  "devDependencies": {
    "@capacitor/cli": "^8.0.0"
  }
}
```

The `@capacitor/app` and `@capacitor/splash-screen` plugins are optional, but Quasar can provide additional UI behavior when they are installed.

## Capacitor v7

> [!IMPORTANT]
> **Requirements**
>
> - Xcode 16+ (for iOS)
> - Xcode Command Line Tools
> - Homebrew
> - CocoaPods
> - Android Studio 2024.2.1+
> - Android SDK (API 23+)

Assuming that you've installed Capacitor mode already, this is how your dependencies in `/src-capacitor/package.json` should look like:

```json /src-capacitor/package.json
{
  "dependencies": {
    "@capacitor/app": "^7.0.0",
    "@capacitor/core": "^7.0.0",
    "@capacitor/splash-screen": "^7.0.0"
  },
  "devDependencies": {
    "@capacitor/cli": "^7.0.0"
  }
}
```

The `@capacitor/app` and `@capacitor/splash-screen` plugins are optional, but Quasar can provide additional UI behavior when they are installed.

## Capacitor v6

> [!IMPORTANT]
> **Requirements**
>
> - Xcode 15+ (for iOS)
> - Android Studio Jellyfish 2023.3.1.18 or newer (for Android)

Assuming that you've installed Capacitor mode already, this is how your dependencies in `/src-capacitor/package.json` should look like:

```json /src-capacitor/package.json
{
  "dependencies": {
    "@capacitor/app": "^6.0.0",
    "@capacitor/core": "^6.0.0",
    "@capacitor/splash-screen": "^6.0.0"
  },
  "devDependencies": {
    "@capacitor/cli": "^6.0.0"
  }
}
```

The `@capacitor/app` and `@capacitor/splash-screen` plugins are optional, but Quasar can provide additional UI behavior when they are installed.

## Capacitor v5

> [!IMPORTANT]
> **Requirements**
>
> - Xcode 14.1+ (for iOS)
> - Android Studio Flamingo 2022.2.1 or newer (for Android)

Assuming that you've installed Capacitor mode already, this is how your dependencies in `/src-capacitor/package.json` should look like:

```json /src-capacitor/package.json
{
  "dependencies": {
    "@capacitor/app": "^5.0.0",
    "@capacitor/core": "^5.0.0",
    "@capacitor/splash-screen": "^5.0.0"
  },
  "devDependencies": {
    "@capacitor/cli": "^5.0.0"
  }
}
```

The `@capacitor/app` and `@capacitor/splash-screen` plugins are optional, but Quasar can provide additional UI behavior when they are installed.

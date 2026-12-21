<p align="center"><img src="docs/images/luma.svg" width="100%" alt="Luma for Windows and Android"></p>

<p align="center"><a href="README.md">Русский</a> · <a href="https://github.com/kharibik/Luma/releases/tag/v2.2">Download</a> · <a href="docs/downloads.md">Install and verify</a> · <a href="LICENSE">0BSD</a></p>

**Luma** is an experimental browser for Windows and Android. It has a Russian interface, private tabs, customizable shortcuts and manual bookmark and tab sharing over a local network. The Android versions have separate application IDs and can be installed together.

## New in [Luma 2.2](https://github.com/kharibik/Luma/releases/tag/v2.2)

Drag Windows tabs to reorder them. On Android, swipe across the bottom bar to switch tabs or drag a sheet down by its header to dismiss it. Both interfaces respect reduced motion.

Interface demos with sample tabs · [Windows](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Windows-2.2-preview.mp4) · [Android](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Android-2.2-preview.mp4) · [Motion implementation](Motion/README.md)

## Choose a build

| Release | Minimum system | Features |
| --- | --- | --- |
| [Windows 2.2](docs/downloads.md#windows) | Windows 10 x64 (standard editions from 1709) or Windows 11 x64, .NET Framework 4.8+, current WebView2 Runtime | Chromium through WebView2, selected Manifest V3 extensions, including uBlock Origin Lite |
| [Android WebView 2.2](docs/downloads.md#webview) | Android 13 / API 33+, current Android System WebView, multiple profiles for private tabs | Universal APK, local domain filter, optional Dark Reader library and SponsorBlock integration |
| [Android GeckoView 2.2](docs/downloads.md#geckoview) | Android 13 / API 33+, ARM64 OS and Android System WebView for the local UI | GeckoView 162 and compatible Firefox for Android extensions, including uBlock Origin |

To update from 2.1, install the same edition. GeckoView also updates Luma 2.0 signed with the same key. Both editions keep independent profiles. The builds were tested on Windows 11 x64 and an Android 17 x86_64 emulator. A physical ARM64 device and the oldest supported systems were not tested.

## Share between devices

Connect both devices to a trusted LAN. Select **Меню → Синхронизация → Начать обмен** on the PC. Enter the displayed IP address and key in **Синхронизация** on the phone and verify the six-digit code on both screens. Approve on the PC only if the codes match. The exchange merges bookmarks and lists the other device’s regular tabs. It includes full URLs, which may contain sensitive parameters. History, private tabs, passwords and cookies stay local.

## Build

- From `Windows` on a Windows PC, run `.\build.ps1`. The build script downloads the pinned WebView2 SDK package from NuGet and verifies its SHA-256.
- From `Android`, use JDK 21, Android SDK Platform 37.2 and Build Tools 37.0.0. Run `./gradlew :app:assembleWebviewRelease :app:assembleGeckoRelease`. On Windows use `.\gradlew.bat`. Release APKs must be signed with your own key. Debug variants are available for development.
- [Windows guide](Windows/README.md) · [Android guide](Android/README.md) · [Reporting security issues](SECURITY.md)

Luma’s own code is available under the [Zero-Clause BSD license](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for additional licenses and source locations.

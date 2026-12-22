<p align="center"><img src="docs/images/luma.svg" width="100%" alt="Luma for Windows and Android"></p>

<p align="center"><a href="README.md">Русский</a> · <a href="https://github.com/kharibik/Luma/releases/tag/v2.3">Download</a> · <a href="docs/downloads.md">Install and verify</a> · <a href="LICENSE">0BSD</a></p>

**Luma 2.3** is an experimental browser for Windows and Android with a Russian interface. Cookie Guard is enabled in all four builds. It selects a clear rejection or necessary-only option on recognized banners. It leaves ambiguous prompts to you and cannot revoke previous consent. Turn it off in settings and reload the page if needed.

| Edition | Download | Requirements |
| --- | --- | --- |
| Windows WebView2 | [MSI](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-WebView2-x64.msi) · [EXE](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-WebView2-x64.exe) | Windows 10 x64 (standard editions from 1709) or 11 x64, .NET Framework 4.8+, WebView2 Runtime |
| Windows Gecko (experimental) | [MSI](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-Gecko-x64.msi) · [EXE](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-Gecko-x64.exe) | Windows 10 or 11 x64, .NET Framework 4.8+, current Firefox x64. Tested with Firefox 162 on Windows 11. |
| Android WebView | [APK](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Android-2.3-WebView.apk) | Android 13+, current Android System WebView, multiple profile support for private tabs |
| Android GeckoView | [APK](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Android-2.3-GeckoView-arm64.apk) | Android 13+, ARM64 OS, Android System WebView for the local UI. GeckoView is bundled. |

**Windows Gecko** launches installed Firefox with an isolated profile, native Firefox controls and a temporary extension for the Luma start page, theme and Cookie Guard. After first-run consent, WebDriver BiDi listens on loopback until Firefox exits. Use only on a trusted PC. [Local control risks](https://firefox-source-docs.mozilla.org/remote/Security.html).

Windows MSI installers are per-user. Both MSI and EXE files are unsigned. The two Android editions can coexist. To update, install the same edition. [Verify downloads](https://github.com/kharibik/Luma/releases/download/v2.3/SHA256SUMS.txt).

## Share between devices

Use Windows WebView2 with either Android edition. Connect both devices to a trusted LAN. Select **Меню → Синхронизация → Начать обмен** on the PC. Enter the displayed IP address and key in **Синхронизация** on the phone and verify the six-digit code on both screens. Approve on the PC only if the codes match. The exchange merges bookmarks and lists the other device’s regular tabs. It includes full URLs, which may contain sensitive parameters. History, private tabs, passwords and cookies stay local.

## Build

Keep `Privacy` and `Motion` alongside both platform directories. Build Gecko from `Windows/Gecko` with `.\build.ps1`. See the Windows guide for WiX instructions.

- From `Windows` on a Windows PC, run `.\build.ps1`. The build script downloads the pinned WebView2 SDK package from NuGet and verifies its SHA-256.
- From `Android`, use JDK 21, Android SDK Platform 37.2 and Build Tools 37.0.0. Run `./gradlew :app:assembleWebviewRelease :app:assembleGeckoRelease`. On Windows use `.\gradlew.bat`. Release APKs must be signed with your own key. Debug variants are available for development.
- [Windows guide](Windows/README.md) · [Android guide](Android/README.md) · [Reporting security issues](SECURITY.md)

Luma’s own code is available under the [Zero-Clause BSD license](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for additional licenses and source locations.

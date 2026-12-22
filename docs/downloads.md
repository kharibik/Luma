# Установка Luma 2.3

[Главная](../README.md) · [Что изменилось](../CHANGELOG.md) · [Сведения о данных](privacy.md)

| Версия | Скачать | Особенности |
| --- | --- | --- |
| Windows WebView2 | [MSI](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-WebView2-x64.msi) · [EXE](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-WebView2-x64.exe) | Интерфейс Luma, вкладки Fluent, обмен с телефоном по Wi-Fi и совместимые расширения Chrome Manifest V3. |
| Windows Gecko · экспериментальная | [MSI](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-Gecko-x64.msi) · [EXE](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-Gecko-x64.exe) | Отдельный профиль установленного Firefox, его вкладки и дополнения. Стартовая страница, тема и быстрые ссылки Luma. |
| Android WebView | [APK](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Android-2.3-WebView.apk) | Универсальный APK на системном движке. Фильтр доменов, Dark Reader и SponsorBlock. |
| Android GeckoView | [APK](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Android-2.3-GeckoView-arm64.apk) | Встроенный движок Mozilla для ARM64. Поддержка совместимых расширений Firefox, включая uBlock Origin. |

На Windows установите MSI для текущего пользователя или запустите EXE без установки. Оба варианта Windows можно установить рядом. Установщики создают ярлыки на рабочем столе и в меню «Пуск». Удаление через «Установленные приложения» сохраняет профиль. EXE и MSI без подписи Authenticode. Перед запуском сверьте контрольные суммы.

На Android установите APK того же варианта поверх 2.2. Подпись сохранена. WebView и GeckoView можно установить рядом, их настройки и история независимы. Android Studio для установки не требуется.

<a id="windows"></a>
## Windows x64

Закройте предыдущие окна Luma. Обе версии требуют [.NET Framework 4.8](https://dotnet.microsoft.com/download/dotnet-framework/net48) или новее. Рекомендуется Windows 11 x64.

- **WebView2** работает на Windows 10 x64 (обычные редакции от 1709) и Windows 11 с актуальным [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Сохраняет профиль Luma 2.2 в `%LOCALAPPDATA%\LumaBrowser`.
- **Gecko** рассчитан на Windows 10/11 x64. Установите Firefox в стандартную папку. Профиль `%LOCALAPPDATA%\LumaGecko\Profile` создаётся отдельно. Запускайте браузер через ярлык Luma Gecko для подключения дополнения.

**Windows Gecko** требует установленного [Firefox x64](https://www.mozilla.org/firefox/new/) и использует его собственную адресную строку. При первом запуске Luma запрашивает разрешение на локальное управление через WebDriver BiDi для загрузки дополнения. Порт на `127.0.0.1` остаётся открытым до закрытия Firefox. Используйте эту сборку только на доверенном компьютере. Для обмена Luma по Wi-Fi с телефоном выберите WebView2. [Подробнее о профиле и локальном управлении](https://github.com/kharibik/Luma/blob/v2.3/Windows/Gecko/README.md).

## Android 13 и новее

Обновите Android System WebView. Сохраните важные закладки перед обновлением. Удаление старого приложения стирает его локальные данные.

<a id="webview"></a>
- **WebView** (`io.luma.glass.webview`) поставляется как универсальный APK. Для инкогнито нужна поддержка отдельных профилей.
<a id="geckoview"></a>
- **GeckoView** (`io.luma.glass`) требует 64-разрядного Android на ARM64. Движок для сайтов уже в APK. Версия сохраняет идентификатор Luma 2.0.

**Cookie Guard** включён во всех четырёх сборках. На распознанном баннере он выбирает отказ от необязательных cookie или «Только необходимые». Если выбор неоднозначен, баннер остаётся на экране. Модуль можно отключить в настройках. Он не отзывает ранее выданные согласия и не удаляет сохранённые cookie. [Как это работает](https://github.com/kharibik/Luma/blob/v2.3/Privacy/README.md).

## Архивы и проверка

- Приложения — [ZIP](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-apps.zip) · [RAR](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-apps.rar) · [TAR.GZ](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-apps.tar.gz)
- Исходники — [ZIP](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-source.zip) · [RAR](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-source.rar) · [TAR.GZ](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-source.tar.gz)
- [Контрольные суммы SHA-256](https://github.com/kharibik/Luma/releases/download/v2.3/SHA256SUMS.txt)

Пример для PowerShell в папке загрузки

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Luma-Windows-2.3-Gecko-x64.msi
```

Сверьте результат для своего файла с таблицей SHA-256. При несовпадении не запускайте файл.

```text
1db03fe773283eff2675b3f46c7711c6e84575316a75b9317521689c296390e0  Luma-Android-2.3-GeckoView-arm64.apk
36a45d22a604c3b3c039f50d312bb39a09cfb71b18d7ff78bb12432cffae5925  Luma-Android-2.3-WebView.apk
94370b3d0bf68834b14fa07fb931ba06d42ed0d3effc13af3cd26d1a55c90ec2  Luma-Windows-2.3-Gecko-x64.exe
c7e894488cc882ce653735cc99b94dbd5b74653769c146d5a4b81c27620bbb6b  Luma-Windows-2.3-Gecko-x64.msi
f148f37d95a704052c4373174ecdfeb438da65c256cee6cb3f8100cd6c361a11  Luma-Windows-2.3-WebView2-x64.exe
2410b764670f367d2eb5103ef383ade80c388bf51fb15b80e180e743c1ee8940  Luma-Windows-2.3-WebView2-x64.msi
```

Отпечаток SHA-256 сертификата обоих APK можно проверить командой `apksigner verify --print-certs` с путём к APK.

```text
df507aba96adcfd7f22e71a6a6924372bfbc7923eaa1a97f742c6be109d5a076
```

## Проверки выпуска

Проверены распаковка обоих MSI и совпадение EXE, подписи APK, логика навигации и обработка тестовых баннеров. Автоотказ проверен в настольном Firefox 162. Полная установка MSI, запуск версии 2.3 на Android и обработка баннера внутри нативного WebView2 отдельно не проверялись.

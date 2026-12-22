<p align="center">
  <img src="docs/images/luma.svg" width="100%" alt="Luma — браузер для Windows и Android">
</p>

<p align="center">
  <a href="https://github.com/kharibik/Luma/releases/tag/v2.3"><b>Скачать</b></a> ·
  <a href="#requirements">Требования</a> ·
  <a href="#sync">Обмен по Wi-Fi</a> ·
  <a href="#build">Сборка</a> ·
  <a href="README.en.md">English</a>
</p>

**Luma** — экспериментальный браузер для Windows и Android с русским интерфейсом. Для компьютера и телефона можно выбрать Chromium или Gecko. В Windows WebView2 и обеих версиях Android можно передавать вкладки и закладки по локальной сети без аккаунта.

<a id="downloads"></a>
## [Скачать Luma 2.3](https://github.com/kharibik/Luma/releases/tag/v2.3)

| Версия | Скачать | Особенности |
| --- | --- | --- |
| Windows WebView2 | [MSI](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-WebView2-x64.msi) · [EXE](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-WebView2-x64.exe) | Интерфейс Luma, вкладки Fluent, обмен с телефоном по Wi-Fi и совместимые расширения Chrome Manifest V3. |
| Windows Gecko · экспериментальная | [MSI](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-Gecko-x64.msi) · [EXE](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Windows-2.3-Gecko-x64.exe) | Отдельный профиль установленного Firefox, его вкладки и дополнения. Стартовая страница, тема и быстрые ссылки Luma. |
| Android WebView | [APK](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Android-2.3-WebView.apk) | Универсальный APK на системном движке. Фильтр доменов, Dark Reader и SponsorBlock. |
| Android GeckoView | [APK](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-Android-2.3-GeckoView-arm64.apk) | Встроенный движок Mozilla для ARM64. Поддержка совместимых расширений Firefox, включая uBlock Origin. |

**Windows Gecko** требует установленного [Firefox x64](https://www.mozilla.org/firefox/new/) и использует его собственную адресную строку. При первом запуске Luma запрашивает разрешение на локальное управление через WebDriver BiDi для загрузки дополнения. Порт на `127.0.0.1` остаётся открытым до закрытия Firefox. Используйте эту сборку только на доверенном компьютере. Для обмена Luma по Wi-Fi с телефоном выберите WebView2. [Подробнее о профиле и локальном управлении](https://github.com/kharibik/Luma/blob/v2.3/Windows/Gecko/README.md).

**Cookie Guard** включён во всех четырёх сборках. На распознанном баннере он выбирает отказ от необязательных cookie или «Только необходимые». Если выбор неоднозначен, баннер остаётся на экране. Модуль можно отключить в настройках. Он не отзывает ранее выданные согласия и не удаляет сохранённые cookie. [Как это работает](https://github.com/kharibik/Luma/blob/v2.3/Privacy/README.md).

[Установка и проверка файлов](docs/downloads.md) · [Что изменилось](CHANGELOG.md) · [Исходники ZIP](https://github.com/kharibik/Luma/releases/download/v2.3/Luma-source.zip) · [Анимации](Motion/README.md)

### Новая вкладка Windows Gecko и дополнения Android WebView

<p align="center">
  <img src="docs/images/gecko-windows.png" width="72%" alt="Стартовая страница Luma для Firefox">
  <img src="docs/images/android-tools.png" width="20%" alt="Переключатель Cookie Guard в панели дополнений">
</p>

<details>
<summary><b>Другие экраны и видео интерфейса 2.2</b></summary>

| Windows WebView2 | Android WebView | Android GeckoView |
| :---: | :---: | :---: |
| <img src="docs/images/windows-menu.png" width="450" alt="Меню Windows"> | <img src="docs/images/webview-tabs.png" width="170" alt="Вкладки WebView"> | <img src="docs/images/geckoview-settings.png" width="170" alt="Настройки GeckoView"> |

[Windows, 9 с](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Windows-2.2-preview.mp4) · [Android, 9 с](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Android-2.2-preview.mp4)

</details>

<a id="requirements"></a>
## Минимальные требования

| Сборка | ОС и процессор | Что должно быть установлено |
| --- | --- | --- |
| Windows WebView2 | Windows 10 x64, для обычных выпусков от 1709, или Windows 11 x64 | [.NET Framework 4.8 или новее](https://dotnet.microsoft.com/download/dotnet-framework/net48) и актуальный [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) |
| Windows Gecko | Windows 10 или 11 x64, проверено на Windows 11 | .NET Framework 4.8+ и актуальный [Firefox x64](https://www.mozilla.org/firefox/new/) в стандартной папке. Тестировалось с Firefox 162. |
| Android WebView | Android 13 (API 33) или новее. APK не ограничен конкретной архитектурой | Актуальный Android System WebView. Для инкогнито нужна поддержка отдельных профилей. |
| Android GeckoView | Android 13 (API 33) или новее, 64-разрядная система ARM64 (`arm64-v8a`) | Android System WebView для интерфейса. GeckoView для сайтов входит в APK. |

Версии ОС указаны по [поддержке WebView2](https://learn.microsoft.com/microsoft-edge/webview2/) и [манифесту Android](Android/app/build.gradle). Для Windows лучше использовать поддерживаемую редакцию с обновлениями безопасности. Проверки выпуска 2.3 описаны в [инструкции](docs/downloads.md). Самые ранние версии ОС и физические устройства ARM64 отдельно не проверялись.

**Ориентиры по ресурсам.** Для нескольких вкладок разумно иметь 4 ГБ ОЗУ на ПК или 3 ГБ на телефоне и от 500 МБ свободного места для профиля, установки и кэша. Это рекомендации без нагрузочных замеров. Число вкладок, расширения и видео влияют на расход памяти. Android Studio для установки APK не требуется.

<a id="sync"></a>
## Обмен по Wi-Fi

1. Подключите телефон и компьютер к одной доверенной сети. Компьютер может быть подключён к роутеру кабелем.
2. В Luma WebView2 для Windows откройте **Меню → Синхронизация → Начать обмен**.
3. На Android откройте **Меню → Синхронизация** и введите адрес ПК и ключ из 16 символов. На Android 17 при первом подключении разрешите доступ к локальной сети.
4. Сравните шестизначные коды. Если они совпали, подтвердите обмен на ПК.

В течение трёх минут компьютер ждёт одно подключение. Передаются названия и полные адреса обычных вкладок и закладок. Инкогнито, история, пароли и cookies в обмен не входят. [Подробнее о данных и ограничениях](docs/privacy.md).

<a id="build"></a>
## Сборка из исходников

| Платформа | Команда из соответствующей папки | Подробности |
| --- | --- | --- |
| Windows Gecko | `.\Gecko\build.ps1` | [Windows/Gecko/README.md](Windows/Gecko/README.md) |
| Windows WebView2 | `.\build.ps1` | [Windows/README.md](Windows/README.md) |
| Android WebView | `.\gradlew.bat :app:assembleWebviewRelease` | [Android/README.md](Android/README.md) |
| Android GeckoView | `.\gradlew.bat :app:assembleGeckoRelease` | [Android/README.md](Android/README.md) |

Релизные APK при локальной сборке нужно подписать собственным ключом. Для отладки используйте задачи Gradle с суффиксом `Debug`. Ключ публикации в репозиторий не входит.

## Участие и лицензия

- [Как предложить изменение](CONTRIBUTING.md) · [Как сообщить об уязвимости](SECURITY.md) · [Что вошло в выпуск](CHANGELOG.md)
- Собственный код Luma распространяется под [BSD Zero Clause (0BSD)](LICENSE). Код можно использовать, менять и распространять, в том числе в коммерческих проектах, без обязательного указания автора.
- У движков, библиотек и сторонних материалов [свои условия](THIRD_PARTY_NOTICES.md). Luma — независимый проект.

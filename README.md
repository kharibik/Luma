<p align="center">
  <img src="docs/images/luma.svg" width="100%" alt="Luma — браузер для Windows и Android">
</p>

<p align="center">
  <a href="https://github.com/kharibik/Luma/releases/tag/v2.2"><b>Скачать</b></a> ·
  <a href="#requirements">Требования</a> ·
  <a href="#sync">Обмен по Wi-Fi</a> ·
  <a href="#build">Сборка</a> ·
  <a href="README.en.md">English</a>
</p>

**Luma** — экспериментальный браузер для Windows и Android. На компьютере можно открыть несколько вкладок, а затем передать их на телефон через домашнюю сеть. Для обмена не нужен аккаунт. Закладки объединяются, вкладки второго устройства появляются отдельным списком.

На Windows у Luma интерфейс в стиле Fluent, на Android — динамические цвета Material 3, анимации и тематический значок. В обоих приложениях можно поставить свои обои, выбрать поисковик и настроить быстрые ссылки.

### Что нового в [Luma 2.2](https://github.com/kharibik/Luma/releases/tag/v2.2)

В Windows вкладки следуют за курсором при перетаскивании. На Android проведите по нижней панели, чтобы сменить вкладку, или потяните меню вниз за заголовок, чтобы закрыть его. Обе версии учитывают системную настройку сокращённого движения.

**Видео интерфейса с тестовыми вкладками** · [Windows, 9 с](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Windows-2.2-preview.mp4) · [Android, 9 с](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Android-2.2-preview.mp4) · [Как устроены анимации](Motion/README.md)

<a id="downloads"></a>
## Выберите сборку

| Сборка | Размер | Как работает |
| --- | ---: | --- |
| [Windows 2.2 · x64](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Windows-2.2-x64.exe) | 3,6 МБ | Chromium через WebView2. Установка совместимых расширений Manifest V3 по ссылке из Chrome Web Store. |
| [Android 2.2 · WebView](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Android-2.2-WebView.apk) | 7,1 МБ | Лёгкая версия на системном движке. Локальный фильтр рекламы, библиотека Dark Reader и пропуск спонсорских вставок по данным SponsorBlock. |
| [Android 2.2 · GeckoView](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Android-2.2-GeckoView-arm64.apk) | 110,8 МБ | Встроенный движок Mozilla и совместимые расширения Firefox для Android. В каталоге есть uBlock Origin, Dark Reader и SponsorBlock. |

[Установка и проверка файлов](docs/downloads.md) · [Все файлы выпуска](https://github.com/kharibik/Luma/releases/tag/v2.2) · [Исходники ZIP](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-source.zip)

**Оба APK можно установить рядом.** Для обновления с 2.1 скачайте тот же вариант, который установлен на телефоне. Название движка видно рядом с логотипом. У WebView и GeckoView отдельные вкладки, история и настройки.

<p align="center">
  <img src="docs/images/windows.png" width="70%" alt="Стартовая страница Luma для Windows">
  &nbsp;
  <img src="docs/images/webview.png" width="20%" alt="Стартовая страница Luma WebView для Android">
</p>

<details>
<summary><b>Меню, вкладки и настройки</b></summary>

| Windows | Android WebView | Android GeckoView |
| :---: | :---: | :---: |
| <img src="docs/images/windows-menu.png" width="450" alt="Меню Windows"> | <img src="docs/images/webview-tabs.png" width="170" alt="Переключение вкладок в WebView"> | <img src="docs/images/geckoview-settings.png" width="170" alt="Настройки GeckoView"> |

Чтобы открыть дополнения, нажмите значок пазла. На ПК доступен uBlock Origin Lite. Полная версия uBlock Origin доступна в Android GeckoView. У Android WebView свой небольшой фильтр доменов. Список поддерживаемых API различается между движками. Прежде чем установить расширение, проверьте его права доступа к сайтам.

</details>

<a id="requirements"></a>
## Минимальные требования

| Сборка | ОС и процессор | Что должно быть установлено |
| --- | --- | --- |
| Windows | Windows 10 x64, для обычных выпусков от 1709, или Windows 11 x64 | [.NET Framework 4.8 или новее](https://dotnet.microsoft.com/download/dotnet-framework/net48) и актуальный [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) |
| Android WebView | Android 13 (API 33) или новее. APK не ограничен конкретной архитектурой | Актуальный Android System WebView. Для инкогнито нужна поддержка отдельных профилей. |
| Android GeckoView | Android 13 (API 33) или новее, 64-разрядная система ARM64 (`arm64-v8a`) | Android System WebView для интерфейса. GeckoView для сайтов входит в APK. |

Версии ОС указаны по [поддержке WebView2](https://learn.microsoft.com/microsoft-edge/webview2/) и [манифесту Android](Android/app/build.gradle). Для Windows лучше использовать поддерживаемую редакцию с обновлениями безопасности. Приложения проверялись на Windows 11 x64 и в эмуляторе Android 17 x86_64. Самые ранние версии ОС и физические устройства ARM64 отдельно не проверялись.

**Ориентиры по ресурсам.** Для нескольких вкладок разумно иметь 4 ГБ ОЗУ на ПК или 3 ГБ на телефоне и от 500 МБ свободного места для профиля, установки и кэша. Это рекомендации без нагрузочных замеров. Число вкладок, расширения и видео влияют на расход памяти. Android Studio для установки APK не требуется.

<a id="sync"></a>
## Обмен по Wi-Fi

1. Подключите телефон и компьютер к одной доверенной сети. Компьютер может быть подключён к роутеру кабелем.
2. На Windows откройте **Меню → Синхронизация → Начать обмен**.
3. На Android откройте **Меню → Синхронизация** и введите адрес ПК и ключ из 16 символов. На Android 17 при первом подключении разрешите доступ к локальной сети.
4. Сравните шестизначные коды. Если они совпали, подтвердите обмен на ПК.

В течение трёх минут компьютер ждёт одно подключение. Передаются названия и полные адреса обычных вкладок и закладок. Инкогнито, история, пароли и cookies в обмен не входят. [Подробнее о данных и ограничениях](docs/privacy.md).

<a id="build"></a>
## Сборка из исходников

| Платформа | Команда из соответствующей папки | Подробности |
| --- | --- | --- |
| Windows | `.\build.ps1` | [Windows/README.md](Windows/README.md) |
| Android WebView | `.\gradlew.bat :app:assembleWebviewRelease` | [Android/README.md](Android/README.md) |
| Android GeckoView | `.\gradlew.bat :app:assembleGeckoRelease` | [Android/README.md](Android/README.md) |

Релизные APK при локальной сборке нужно подписать собственным ключом. Для отладки используйте задачи Gradle с суффиксом `Debug`. Ключ публикации в репозиторий не входит.

## Участие и лицензия

- [Как предложить изменение](CONTRIBUTING.md) · [Как сообщить об уязвимости](SECURITY.md) · [Что вошло в выпуск](CHANGELOG.md)
- Собственный код Luma распространяется под [BSD Zero Clause (0BSD)](LICENSE). Код можно использовать, менять и распространять, в том числе в коммерческих проектах, без обязательного указания автора.
- У движков, библиотек и сторонних материалов [свои условия](THIRD_PARTY_NOTICES.md). Luma — независимый проект.

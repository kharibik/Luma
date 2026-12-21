# Установка Luma

[Главная](../README.md) · [Что изменилось](../CHANGELOG.md) · [Сведения о данных](privacy.md)

Файлы находятся в [Releases → Luma 2.2](https://github.com/kharibik/Luma/releases/tag/v2.2). Для установки достаточно одного подходящего EXE или APK. В архивах `Luma-source` лежат только исходники и документация. Архивы `Luma-apps` содержат три приложения, инструкцию и лицензионные уведомления. Содержимое одного набора одинаково в ZIP, RAR и TAR.GZ.

<a id="windows"></a>
## Windows 2.2

**Файл** — [`Luma-Windows-2.2-x64.exe`](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Windows-2.2-x64.exe).

- Для обычных выпусков минимальная версия Windows по требованиям [WebView2](https://learn.microsoft.com/microsoft-edge/webview2/) — Windows 10 версии 1709 x64. Рекомендуется актуальная Windows 11 x64. Windows 7, 8.1 и 32-битные установки не поддерживаются этой сборкой.
- Требуются .NET Framework 4.8 или новее и актуальный Microsoft Edge WebView2 Runtime. Если компонента нет, установите [Evergreen Runtime x64 от Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/).
- Закройте старые окна Luma и запустите EXE из отдельной папки. Приложение хранит настройки в `%LOCALAPPDATA%\LumaBrowser`. У EXE нет издательской подписи Authenticode. Не отключайте системные проверки безопасности.
- Для расширений откройте пазл в панели инструментов. Кнопка в Luma принимает адрес страницы совместимого расширения из Chrome Web Store. Обычная кнопка установки в Chrome относится к браузеру Google.

<a id="webview"></a>
## Android 2.2 · WebView

**Файл** — [`Luma-Android-2.2-WebView.apk`](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Android-2.2-WebView.apk).

Для обновления WebView 2.1 установите этот APK поверх прежней версии.

Минимум — Android 13 (API 33), актуальный Android System WebView. У APK нет собственных нативных библиотек для конкретного процессора. Для инкогнито WebView должен поддерживать [несколько профилей](https://developer.android.com/reference/androidx/webkit/ProfileStore). Если эта функция недоступна, приватная страница не откроется в обычной вкладке. Попробуйте обновить системный компонент.

Приложение `io.luma.glass.webview` использует отдельный профиль. Для переноса закладок сначала передайте их с прежней Luma на Windows и затем запустите новый обмен между ПК и WebView.

<a id="geckoview"></a>
## Android 2.2 · GeckoView

**Файл** — [`Luma-Android-2.2-GeckoView-arm64.apk`](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-Android-2.2-GeckoView-arm64.apk).

Минимум — Android 13 (API 33) с 64-разрядной системой ARM64. Вариант выпуска содержит `arm64-v8a`. Движок GeckoView встроен, для локального интерфейса нужен актуальный Android System WebView. Вариант для эмулятора x86_64 можно [собрать самостоятельно](../Android/README.md).

Приложение `io.luma.glass` обновляет подписанные тем же ключом версии Luma 1.1, 2.0 и GeckoView 2.1. Перед обновлением сохраните важные закладки. При переходе с 1.1 на GeckoView понадобится заново войти на сайты. Удаление прежней версии сотрёт её локальные данные.

## Как проверить файлы

Контрольные суммы SHA-256 исходных приложений в этом выпуске приведены ниже. В файле [`SHA256SUMS.txt`](https://github.com/kharibik/Luma/releases/download/v2.2/SHA256SUMS.txt) в Releases также указаны хеши шести архивов и двух видеозаписей.

```text
3b3bec2fd2a33540f278d5625b47f122e20581fda0920127b1477f962462a976  Luma-Windows-2.2-x64.exe
3ca2e36ba63eb446f6036ffa840307e596417901ddb4d0dbbfa57a233573e047  Luma-Android-2.2-WebView.apk
334579cc4012606153f906bdd43b29b054bebba110b43de73f6682e2d9afb1d6  Luma-Android-2.2-GeckoView-arm64.apk
```

Команда PowerShell для EXE из папки загрузки

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Luma-Windows-2.2-x64.exe
```

Оба APK подписаны одним сертификатом. Его отпечаток SHA-256

```text
df507aba96adcfd7f22e71a6a6924372bfbc7923eaa1a97f742c6be109d5a076
```

## Ресурсы и проверки

Для нескольких вкладок рекомендуется от 4 ГБ ОЗУ на ПК или от 3 ГБ на телефоне. Оставьте хотя бы 500 МБ свободного места для установки и профиля, дополнительно учитывайте место для загрузок. Это ориентиры, жёсткий минимум памяти не измерялся. Набор из всех приложений в архиве требует места и для файла архива, и для распакованного содержимого.

Тестовая среда — Windows 11 x64 и эмулятор Android 17 x86_64. Установка расширений, работа панелей, открытие сайтов и обмен через адрес хоста эмулятора проверялись в ходе разработки. Физический телефон ARM64, домашний роутер и самые старые заявленные версии ОС отдельно не проверялись. Тест пропуска сегментов в WebView выполнялся на модели проигрывателя.

## Архивы

| Содержимое | ZIP | RAR | TAR.GZ |
| --- | --- | --- | --- |
| Исходный код | [ZIP](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-source.zip) | [RAR](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-source.rar) | [TAR.GZ](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-source.tar.gz) |
| Готовые приложения | [ZIP](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-apps.zip) | [RAR](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-apps.rar) | [TAR.GZ](https://github.com/kharibik/Luma/releases/download/v2.2/Luma-apps.tar.gz) |

# Компоненты Luma

[0BSD](LICENSE) применяется к собственному коду Luma. У перечисленных ниже компонентов сохраняются исходные лицензии. Указание названий и знаков продуктов не означает, что их владельцы поддерживают Luma.

## Windows

- Вариант Gecko запускает установленный пользователем [Mozilla Firefox](https://www.mozilla.org/firefox/new/). Бинарные файлы Firefox распространяются Mozilla отдельно. Тема, новая вкладка и Cookie Guard входят в код Luma.
- Для создания MSI используется [WiX Toolset 3.14.1](https://github.com/wixtoolset/wix3/releases/tag/wix3141rtm).

- В выпуске используются библиотеки Microsoft Edge WebView2 SDK. См. [условия Microsoft](Windows/WebView2-LICENSE.txt) и [уведомления о стороннем коде](Windows/WebView2-NOTICE.txt). Среда WebView2 Runtime устанавливается отдельно.
- .NET Framework и системные компоненты Windows предоставляются Microsoft.

## Android

- **Mozilla GeckoView**. В APK GeckoView поставляется неизменённая библиотека `org.mozilla.geckoview:geckoview-arm64-v8a:162.0.20261214154921`. Файлы, подпадающие под [Mozilla Public License 2.0](Android/app/src/gecko/assets/MPL-2.0.txt), доступны в исходном виде у Mozilla. См. [точную ревизию исходного дерева](https://hg.mozilla.org/releases/mozilla-release/rev/fdd738b6e67272b321ff9d63b5fe032badd32d90), [архив дерева](https://hg.mozilla.org/releases/mozilla-release/archive/fdd738b6e67272b321ff9d63b5fe032badd32d90.tar.gz), [исходники Java](https://maven.mozilla.org/maven2/org/mozilla/geckoview/geckoview-arm64-v8a/162.0.20261214154921/geckoview-arm64-v8a-162.0.20261214154921-sources.jar) и [уведомления Mozilla](https://www.mozilla.org/credits/). Компоненты в дереве Mozilla также содержат собственные уведомления и лицензии.
- **Dark Reader**. В вариант WebView включена JavaScript-библиотека Dark Reader. [Лицензия MIT и уведомление авторов](Android/app/src/webview/assets/DarkReader-LICENSE.txt).
- **AndroidX, Kotlin, kotlinx.coroutines, JetBrains annotations, Guava, JSpecify, SnakeYAML и Gradle Wrapper**. См. [Apache License 2.0](docs/licenses/Apache-2.0.txt). Gradle Wrapper используется при сборке проекта.
- **Google Play services**. Транзитивные зависимости GeckoView включают компоненты Google Play services. Применяются [условия Google](https://developers.google.com/android/guides/terms) и [условия Android SDK](https://developer.android.com/studio/terms).
- Состав зависимостей времени выполнения для выпуска 2.2 приведён отдельно для [WebView](docs/licenses/webview.txt) и [GeckoView](docs/licenses/gecko.txt). В списки входят и транзитивные зависимости, разрешённые Gradle. Системный Android WebView поставляется отдельно.

## Расширения и сетевые службы

Пользователь самостоятельно устанавливает расширения из внешних каталогов. На них распространяются условия соответствующих авторов и каталогов. Встроенный в Android WebView пропуск сегментов обращается к [SponsorBlock](https://sponsor.ajay.app/). База данных SponsorBlock в архив не включена. Условия использования данных описаны [на сайте проекта](https://sponsor.ajay.app/database).

## Оформление

Иллюстрации для стартовой страницы созданы с помощью генератора изображений. Логотипы сторонних сайтов и сервисов, в том числе на снимках экрана, принадлежат соответствующим владельцам.

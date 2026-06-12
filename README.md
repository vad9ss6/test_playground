# Test Playground

Минимальное Flutter-приложение — полигон для отработки E2E-окружения:
**Maestro** (iOS/Android) и **Playwright** (Web).

Функционал: экран логина (`test@test.com` / `123456`) → экран Home
(welcome-текст, счётчик с кнопкой «+», Logout).

Каждый интерактивный/проверяемый элемент обёрнут в `Semantics` с
одинаковыми `identifier` и `label`:
`email_field`, `password_field`, `login_button`, `error_message`,
`welcome_text`, `counter_value`, `increment_button`, `logout_button`.

## Требования

- Flutter SDK (3.19+, проверено на stable)
- Node.js 18+ (для Playwright)
- [Maestro CLI](https://maestro.mobile.dev) (`curl -fsSL https://get.maestro.mobile.dev | bash`)
- Запущенный Android-эмулятор (+ `adb`) — для `test-android`
- Загруженный iOS-симулятор (`xcrun simctl boot <device>`) — для `test-ios`

## Запуск тестов

### Web (Playwright)

```bash
make install-web   # один раз: npm install + браузер chromium
make test-web      # playwright сам поднимет flutter web-server на :8080
```

Сервер запускается через `webServer` в `e2e-web/playwright.config.ts`:
`flutter build web --release` + статический `python3 -m http.server 8080`
(таймаут 180 с). Debug dev-сервер (`flutter run -d web-server`) для
тестов не используется — см. «Типичные проблемы».

### Android (Maestro)

```bash
# эмулятор должен быть запущен
make test-android  # build apk → adb install → maestro test maestro/
```

### iOS (Maestro)

```bash
# симулятор должен быть загружен (booted)
make test-ios      # build ios --simulator → simctl install → maestro test maestro/
```

### Всё сразу

```bash
make test-all
```

## Сценарии

| Maestro | Playwright | Что проверяет |
|---|---|---|
| `maestro/login_success.yaml` | `tests/login-success.spec.ts` | валидный логин → `welcome_text` |
| `maestro/login_fail.yaml` | `tests/login-fail.spec.ts` | неверный пароль → `error_message` |
| `maestro/counter.yaml` | `tests/counter.spec.ts` | логин → 3 × «+» → счётчик = 3 → logout |

## Типичные проблемы

- **Maestro не видит элементы.** Элемент должен иметь `Semantics` с
  `identifier` (Maestro селектор `id:`). Текстовые ассерты ловят только
  то, что попало в semantics-дерево; если обёртка `Semantics` ставит
  свой `label`, исходный текст остаётся дочерним узлом — оба видимы.
  Для отладки: `maestro studio` и `maestro hierarchy`.
- **Playwright не видит DOM (пустая страница, один `<canvas>`).**
  Flutter Web на CanvasKit рисует всё в canvas; DOM-узлы `flt-semantics`
  появляются только при включённой accessibility. В `main()` обязан быть
  вызов `SemanticsBinding.instance.ensureSemantics()` — без него
  Playwright не найдёт ни одного селектора.
- **Селекторы в Web.** `identifier` попадает в DOM как атрибут
  `flt-semantics-identifier`. `label` у кнопок — `aria-label`, а у
  статичного текста label/value/текст склеиваются в `textContent`
  внутреннего `<span>` (поэтому счётчик проверяем через
  `toContainText`, а не точное равенство). Хелперы —
  `e2e-web/tests/flutter.ts`.
- **Ввод текста в Web.** Обёртка `Semantics(textField: true)` рендерит
  *disabled*-заглушку `<input>`; настоящий редактируемый `<input>` —
  вложенный, от самого `TextField`. `fillField` в `flutter.ts` делает
  `fill()` именно по `input:not([disabled])` внутри узла — это проходит
  через text-input-пайплайн Flutter. Клик + `keyboard.type()` по
  обёртке НЕ работает: ввод уходит в заглушку.
- **Флаки на debug dev-сервере.** Первый bootstrap страницы против
  `flutter run -d web-server` периодически зависает (в консоли
  «DDC is about to load 1/2 scripts» — и тишина; белый экран). Поэтому
  Playwright гоняет тесты против статической release-сборки. Из-за
  `reuseExistingServer: true` тесты подцепятся к чему угодно на :8080 —
  если там висит зомби-`flutter run`, будут ложные падения
  (`flt-semantics not attached`): проверьте `lsof -iTCP:8080` и убейте
  лишнее.
- **Maestro + iOS.** Нужен booted-симулятор; `flutter build ios --simulator`
  не подписывает приложение, на реальное устройство так не поставить.
- **Разные bundle id.** Android: `com.example.test_playground`,
  iOS: `com.example.testPlayground` (iOS не допускает `_`). Поэтому в
  флоу `appId: ${APP_ID}`, а Makefile передаёт нужный id через
  `maestro test -e APP_ID=...`. При ручном запуске Maestro не забудьте
  `-e APP_ID=<bundle id>`.

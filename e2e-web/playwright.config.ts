import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  // Первый запрос к `flutter run -d web-server` инициирует компиляцию
  // (~минута на холодном старте) — закладываем запас.
  timeout: 120_000,
  expect: {
    timeout: 15_000,
  },
  use: {
    baseURL: 'http://localhost:8080',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    // Статическая release-сборка вместо `flutter run -d web-server`:
    // debug dev-сервер (dwds) флакает под автоматизацией — первый
    // bootstrap страницы периодически зависает на загрузке DDC-модулей.
    // Release-сборка детерминированна и быстра.
    // reuseExistingServer: если на :8080 уже что-то запущено
    // (например, `make run-web`), тесты подцепятся к нему.
    command:
      'flutter build web --release && python3 -m http.server 8080 --directory build/web',
    cwd: '..',
    url: 'http://localhost:8080',
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});

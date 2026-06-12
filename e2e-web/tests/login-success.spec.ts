import { test, expect } from '@playwright/test';
import { byId, byText, login } from './flutter';

test('login with valid credentials shows the welcome message', async ({
  page,
}) => {
  await login(page, 'test@test.com', '123456');

  await expect(byId(page, 'welcome_text')).toBeVisible();
  await expect(byText(page, 'Welcome, test@test.com')).toBeVisible();
});

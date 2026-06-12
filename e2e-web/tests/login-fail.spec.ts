import { test, expect } from '@playwright/test';
import { byId, byText, login } from './flutter';

test('login with a wrong password shows the error message', async ({
  page,
}) => {
  await login(page, 'test@test.com', 'wrongpass');

  await expect(byId(page, 'error_message')).toBeVisible();
  await expect(byText(page, 'Invalid credentials')).toBeVisible();
  // We must still be on the login screen.
  await expect(byId(page, 'login_button')).toBeVisible();
});

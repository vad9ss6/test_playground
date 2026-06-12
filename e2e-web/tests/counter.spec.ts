import { test, expect } from '@playwright/test';
import { byId, login } from './flutter';

test('counter increments three times, then logout returns to login', async ({
  page,
}) => {
  await login(page, 'test@test.com', '123456');

  // Label, value and child text merge into the node's textContent,
  // so assert containment rather than equality.
  await expect(byId(page, 'counter_value')).toContainText('0');

  for (let i = 0; i < 3; i++) {
    await byId(page, 'increment_button').click();
  }

  await expect(byId(page, 'counter_value')).toContainText('3');

  await byId(page, 'logout_button').click();
  await expect(byId(page, 'login_button')).toBeVisible();
});

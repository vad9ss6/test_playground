import { Page, Locator, expect } from '@playwright/test';

/**
 * Helpers for driving a Flutter Web (CanvasKit) app through its
 * accessibility (semantics) DOM. The app calls
 * SemanticsBinding.instance.ensureSemantics(), so flt-semantics nodes
 * exist from the first frame.
 *
 * How Flutter maps Semantics to the DOM (verified against this app):
 * - Semantics `identifier` -> `flt-semantics-identifier` attribute.
 * - Buttons get role="button" and aria-label = Semantics label.
 * - Static text nodes have NO aria-label: label, value and child text
 *   are merged into the textContent of an inner <span>.
 * - A Semantics(textField: true) wrapper renders a *disabled* dummy
 *   <input>; the real editable is the nested enabled <input> created
 *   by the TextField itself.
 */

/** Locate a semantics node by its Semantics identifier. */
export function byId(page: Page, id: string): Locator {
  return page
    .locator(`[flt-semantics-identifier="${id}"]`)
    .or(page.locator(`flt-semantics[aria-label="${id}"]`))
    .first();
}

/**
 * Locate visible text. Static Text widgets surface their content as the
 * text content of a flt-semantics node (newer engines) or as an
 * aria-label (older ones) — match both.
 */
export function byText(page: Page, text: string): Locator {
  return page
    .locator('flt-semantics', { hasText: text })
    .or(page.locator(`flt-semantics[aria-label="${text}"]`))
    .first();
}

/**
 * Wait until the Flutter semantics tree is rendered.
 *
 * The very first connection to a `flutter run -d web-server` dev server
 * can hang mid-bootstrap (dwds/DDC race: "DDC is about to load 1/2
 * scripts" and nothing after) — a reload recovers it, so retry instead
 * of waiting a single long timeout.
 */
export async function waitForFlutter(page: Page): Promise<void> {
  await page.goto('/');
  const semantics = page.locator('flt-semantics').first();
  for (let attempt = 1; ; attempt++) {
    try {
      await expect(semantics).toBeAttached({ timeout: 20_000 });
      return;
    } catch (e) {
      if (attempt >= 3) throw e;
      await page.reload();
    }
  }
}

/**
 * Type into a Flutter text field. The semantics wrapper contains a
 * disabled dummy <input>; the real editable is the enabled <input>
 * nested inside.
 *
 * Two races make naive input flaky (both reproduced):
 * - programmatic fill() can lose the whole value: the engine's
 *   focus/value sync ignores it (consistent on slow CI runners);
 * - click + immediate typing can drop the first keystrokes while the
 *   focus handshake (DOM -> framework -> editing host) completes.
 * So: click, wait for an editable to actually hold focus, type, then
 * verify the focused element's value and retry on mismatch — the
 * focused <input> is the element Flutter reads from, so its value is
 * the source of truth.
 */
export async function fillField(
  page: Page,
  id: string,
  value: string,
): Promise<void> {
  const input = byId(page, id).locator('input:not([disabled])');
  for (let attempt = 1; ; attempt++) {
    await input.click();
    await page.waitForFunction(
      () => document.activeElement instanceof HTMLInputElement,
      undefined,
      { timeout: 5_000 },
    );
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await page.keyboard.type(value, { delay: 30 });
    const actual = await page.evaluate(
      () => (document.activeElement as HTMLInputElement).value,
    );
    if (actual === value) return;
    if (attempt >= 3) {
      throw new Error(
        `fillField(${id}): expected "${value}", field holds "${actual}"`,
      );
    }
  }
}

export async function login(
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await waitForFlutter(page);
  await fillField(page, 'email_field', email);
  await fillField(page, 'password_field', password);
  await byId(page, 'login_button').click();
}

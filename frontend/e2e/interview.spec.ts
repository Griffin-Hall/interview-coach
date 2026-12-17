import { expect, test } from '@playwright/test';

const STRONG_ANSWER =
  'In my last role a customer received the wrong order three times. My task was to fix it and keep them. ' +
  'I called them directly, checked the warehouse logs and found a mislabelled product, then worked with the ' +
  'warehouse team to relabel stock. As a result wrong-order tickets dropped by 40% in two weeks and they renewed.';

test('practice a question, retry it, and find the session in history', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('radio', { name: /Behavioral/ }).click();
  await page.getByRole('button', { name: 'Check in and start' }).click();

  const answerBox = page.getByLabel('Your answer');
  await answerBox.fill('I would just try my best and stay positive about it, honestly.');
  await page.getByRole('button', { name: 'Submit answer' }).click();

  // The debrief opens as a modal that must be acted on before continuing.
  const debrief = page.getByRole('dialog', { name: 'Debrief' });
  await expect(debrief).toBeVisible();
  await expect(debrief.getByText('Fix next')).toBeVisible();
  await expect(debrief.getByText(/words ·/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(debrief).toBeVisible();

  // Retry the same question with a stronger answer and see before/after.
  await debrief.getByRole('button', { name: 'Try again' }).click();
  await expect(debrief).toBeHidden();
  await expect(page.getByText(/Attempt 2 · last score \d+\/100/)).toBeVisible();
  await answerBox.fill(STRONG_ANSWER);
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByLabel('Compared with your last attempt')).toBeVisible();
  await expect(page.getByLabel('Compared with your last attempt')).toContainText('last try');
  await page.getByRole('dialog', { name: 'Debrief' }).getByRole('button', { name: 'Next question' }).click();

  await page.getByRole('button', { name: 'End and see summary' }).click();
  await expect(page.getByText('Session average')).toBeVisible();
  await expect(page.getByText('attempt 2')).toBeVisible();

  // History survives a reload.
  await page.reload();
  await page.getByRole('button', { name: 'History' }).first().click();
  await expect(page.locator('.history-item')).toHaveCount(1);
});

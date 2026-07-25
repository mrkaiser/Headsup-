import { expect, test } from '@playwright/test';

/**
 * End-to-end cover for the tap-control path. Tilt cannot be driven from a
 * headless browser — that logic is covered by tests/tilt.test.ts — but every
 * other part of the round runs for real here: deck fetch, shuffle, countdown,
 * the clock, scoring and the results screen.
 */

async function startRound(page: import('@playwright/test').Page, deck = 'Animals') {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play' }).click();

  await expect(page.getByRole('heading', { name: 'Pick a deck' })).toBeVisible();
  await page.getByRole('button', { name: new RegExp(deck) }).first().click();

  const start = page.getByRole('button', { name: 'Start round' });
  await expect(start).toBeEnabled({ timeout: 10_000 });
  await start.click();

  // Countdown, then the first card.
  await expect(page.getByTestId('countdown')).toBeVisible();
  await expect(page.getByTestId('word')).toBeVisible({ timeout: 10_000 });
}

test('plays a full round and reports the score', async ({ page }) => {
  await page.goto('/');

  // Shorten the round so the test does not sit through 60 seconds.
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: '30s' }).click();
  await page.getByRole('button', { name: 'Back' }).click();

  await startRound(page);

  const seen: string[] = [];
  for (let i = 0; i < 3; i++) {
    const word = await page.getByTestId('word').textContent();
    expect(word?.trim()).toBeTruthy();
    seen.push(word!.trim());

    await page.getByTestId('tap-correct').click();
    // The green flash replaces the card, then the next word appears.
    await expect(page.getByTestId('flash')).toBeVisible();
    await expect(page.getByTestId('word')).toBeVisible();
  }

  // Three different cards, i.e. the deck actually advanced.
  expect(new Set(seen).size).toBe(3);
  await expect(page.getByTestId('score')).toHaveText('3 correct');

  // A pass advances without scoring.
  await page.getByTestId('tap-pass').click();
  await expect(page.getByTestId('flash')).toBeVisible();
  await expect(page.getByTestId('word')).toBeVisible();
  await expect(page.getByTestId('score')).toHaveText('3 correct');

  // Let the clock run out.
  await expect(page.getByTestId('final-score')).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId('final-score')).toHaveText('3');

  // Results list the four cards that were served.
  await expect(page.getByText('out of 4 cards', { exact: false })).toBeVisible();
});

test('the clock counts down and does not pause on an answer', async ({ page }) => {
  await startRound(page);

  // The clock renders "58" under a minute and "1:00" over it.
  const readClock = async () => {
    const raw = (await page.getByTestId('clock').textContent())?.trim() ?? '';
    const [minutes, seconds] = raw.includes(':') ? raw.split(':') : ['0', raw];
    return Number(minutes) * 60 + Number(seconds);
  };

  const before = await readClock();
  await page.getByTestId('tap-correct').click();
  await page.waitForTimeout(2_500);
  const after = await readClock();

  expect(after).toBeLessThan(before);
});

test('deck picker lists every deck plus Everything', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play' }).click();

  const cards = page.locator('.deck-card');
  await expect(cards).toHaveCount(18, { timeout: 10_000 }); // 17 decks + Everything
  await expect(page.getByRole('button', { name: /Everything/ })).toBeVisible();
});

import { expect, test, type Page } from '@playwright/test';
import { pressTab } from './fixtures';

// The date controls in a browser, by keyboard: a single date chosen on the calendar across a
// month and a year, an invalid typed date explained; an absolute range picked on the calendar
// and typed, an empty or reversed range explained on its field, a dismissed draft discarded;
// and a relative range. The example's range is in UTC.

const section = (page: Page) => page.locator('#example-dates');
const timedRange = (page: Page) => section(page).getByTestId('date-form');
/** The open range dialog's month grids, found without a role or name lookup. */
const gridElements = (page: Page) =>
  page.locator(':is(dialog, [role="dialog"]) .hielo-calendar__grid');

// Today in UTC, as the range calendar opens on it, and its day after.
const todayUtc = new Date().toISOString().slice(0, 10);
const dayAfter = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const medium = (date: string) =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );

test.beforeEach(async ({ page }) => {
  await page.goto('/#/primitives/dates');
});

test('a date is chosen on the calendar by keyboard, and an invalid one is explained', async ({
  page,
}) => {
  const input = section(page).getByRole('textbox', { name: 'Due date' });
  const trigger = section(page).getByRole('button', { name: 'Choose date' });
  const dialog = page.getByRole('dialog', { name: 'Choose date' });
  const grid = dialog.getByRole('grid');

  await trigger.focus();
  await page.keyboard.press('Enter');
  // Opening focuses the chosen date.
  await expect(grid.getByRole('gridcell', { name: 'Wednesday, November 25, 2026' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('PageDown');
  await expect(grid).toHaveAccessibleName('December 2026');
  await expect(grid.getByRole('gridcell', { name: 'Saturday, December 26, 2026' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(grid).toHaveAccessibleName('January 2027');
  await expect(grid.getByRole('gridcell', { name: 'Saturday, January 2, 2027' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('2027-01-02');

  // Escape leaves the value and returns to the trigger.
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(grid.getByRole('gridcell', { name: 'Saturday, January 2, 2027' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(input).toHaveValue('2027-01-02');

  // The month buttons keep focus, so they page again and again.
  await trigger.focus();
  await page.keyboard.press('Enter');
  const next = dialog.getByRole('button', { name: 'Next month' });
  await next.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(next).toBeFocused();
  await expect(grid).toHaveAccessibleName('March 2027');
  await page.keyboard.press('Escape');

  // A typed date is normalized on commit; one that does not exist is the application's to
  // explain, through the field, whose message region announces it.
  await input.fill('2026-3-5');
  await input.press('Tab');
  await expect(input).toHaveValue('2026-03-05');
  await expect(input).not.toHaveAttribute('aria-invalid');
  await input.fill('2026-02-30');
  await input.press('Tab');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription(/Enter a real date, such as 2026-11-25/);
  await expect(
    section(page).locator('[aria-live="polite"]', { hasText: 'Enter a real date, such as' }),
  ).toHaveCount(1);
});

test('calendar year and month controls keep focus and stop at the supported years', async ({
  page,
}) => {
  const input = section(page).getByRole('textbox', { name: 'Due date' });
  const trigger = section(page).getByRole('button', { name: 'Choose date' });
  const dialog = page.getByRole('dialog', { name: 'Choose date' });
  const grid = dialog.getByRole('grid');
  const roving = grid.locator('td[tabindex="0"]');

  async function openAt(date: string) {
    await input.fill(date);
    await input.press('Tab');
    await trigger.click();
    await expect(roving).toHaveAttribute('data-date', date);
    await expect(roving).toBeFocused();
  }

  await openAt('2024-02-29');
  const nextYear = dialog.getByRole('button', { name: 'Next year' });
  await nextYear.focus();
  await page.keyboard.press('Enter');
  await expect(nextYear).toBeFocused();
  await expect(grid).toHaveAccessibleName('February 2025');
  await expect(roving).toHaveAttribute('data-date', '2025-02-28');
  await roving.focus();
  await page.keyboard.press('Shift+PageUp');
  await expect(grid).toHaveAccessibleName('February 2024');
  await expect(roving).toHaveAttribute('data-date', '2024-02-28');
  await expect(roving).toBeFocused();
  await expect(input).toHaveValue('2024-02-29');
  await expect(section(page).getByTestId('date-commit')).toHaveText('"2024-02-29"');
  await page.keyboard.press('Escape');

  const boundaries = [
    {
      from: '9999-11-15',
      to: '9999-12-15',
      direction: 'Next',
      reverse: 'Previous',
      pageKey: 'PageDown',
    },
    {
      from: '0001-02-15',
      to: '0001-01-15',
      direction: 'Previous',
      reverse: 'Next',
      pageKey: 'PageUp',
    },
  ];
  for (const { from, to, direction, reverse, pageKey } of boundaries) {
    await openAt(from);
    const monthButton = dialog.getByRole('button', { name: direction + ' month' });
    const yearButton = dialog.getByRole('button', { name: direction + ' year' });
    await monthButton.focus();
    await page.keyboard.press('Enter');
    await expect(roving).toHaveAttribute('data-date', to);
    await expect(monthButton).toBeFocused();
    await expect(monthButton).toHaveAttribute('aria-disabled', 'true');
    await expect(yearButton).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(monthButton).toBeFocused();
    await expect(roving).toHaveAttribute('data-date', to);
    await roving.focus();
    await page.keyboard.press(pageKey);
    await page.keyboard.press('Shift+' + pageKey);
    await expect(roving).toBeFocused();
    await expect(roving).toHaveAttribute('data-date', to);
    await expect(grid.locator('td[data-date^="0000-"], td[data-date^="10000-"]')).toHaveCount(0);
    await dialog.getByRole('button', { name: reverse + ' month' }).click();
    await expect(roving).toHaveAttribute('data-date', from);
    await expect(input).toHaveValue(from);
    await page.keyboard.press('Escape');
  }
});

test('a predicate-only refusal survives adjacent-month focus and typed endpoint entry', async ({
  page,
}) => {
  const input = section(page).getByRole('textbox', { name: 'Due date' });
  const dialog = page.getByRole('dialog', { name: 'Choose date' });
  const grid = dialog.getByRole('grid');
  const commits = section(page).getByTestId('date-commit');
  const refused = '2026-12-01';
  await section(page)
    .getByRole('checkbox', { name: 'Mark November 26 and December 1 unavailable' })
    .check();
  await section(page).getByRole('button', { name: 'Choose date' }).click();
  const cell = grid.locator('td[data-date="2026-12-01"]');
  await cell.click({ force: true });
  await expect(grid).toHaveAccessibleName('December 2026');
  await expect(cell).toBeFocused();
  await expect(cell).toHaveAttribute('aria-disabled', 'true');
  await expect(cell).toHaveAccessibleDescription('Date unavailable');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(dialog).toBeVisible();
  await expect(commits).toBeEmpty();
  await expect(input).toHaveValue('2026-11-25');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('2026-12-02');
  await expect(commits).toHaveText('"2026-12-02"');

  await input.fill(refused);
  await input.press('Tab');
  await expect(input).toHaveValue(refused);
  await expect(input).toHaveAccessibleDescription(/Date unavailable/);
  await expect(commits).toHaveText('null');

  const range = page.getByRole('dialog', { name: 'Choose range' });
  await timedRange(page).getByRole('button', { name: 'Choose range' }).click();
  await expect(range.getByRole('button', { name: 'Next year' })).toHaveCount(0);
  const start = range.getByRole('textbox', { name: 'Start date', exact: true });
  const end = range.getByRole('textbox', { name: 'End date', exact: true });
  const summary = timedRange(page).locator('.hielo-date-range__summary');
  await start.fill(refused);
  await end.fill('2026-12-02');
  await end.press('Enter');
  await expect(start).toBeFocused();
  await expect(start).toHaveAccessibleDescription(/Date unavailable/);
  await expect(summary).toHaveText('No range chosen');

  await start.fill('2026-11-30');
  await end.fill(refused);
  await end.press('Enter');
  await expect(end).toBeFocused();
  await expect(end).toHaveAccessibleDescription(/Date unavailable/);
  await expect(summary).toHaveText('No range chosen');

  await end.fill('2026-12-02');
  await end.press('Enter');
  await expect(range).toBeHidden();
  await expect(summary).toHaveText('Nov 30, 2026, 00:00 – Dec 2, 2026, 23:59 (UTC)');
});

test('year navigation fits a narrow popup with localized controls', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const { language, choose, next } of [
    { language: 'en-US', choose: 'Choose date', next: 'Next year' },
    { language: 'ar-SA', choose: 'اختيار تاريخ', next: 'السنة التالية' },
  ]) {
    await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption(language);
    await section(page).getByRole('button', { name: choose, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: choose });
    const header = dialog.locator('.hielo-calendar__header');
    await expect(header.getByRole('button')).toHaveCount(4);
    await expect(header).toBeVisible();
    await expect(dialog).toHaveAttribute('data-placement', /^(top|bottom)-start$/);
    await expect(dialog.locator('td[tabindex="0"]')).toBeFocused();
    // The panel is visible before its anchored position has settled.
    await expect
      .poll(
        () =>
          header.evaluate((element) => {
            const panel = element.closest('[role="dialog"]')!.getBoundingClientRect();
            const bounds = Array.from(element.children, (child) =>
              child.getBoundingClientRect(),
            ).sort((first, second) => first.left - second.left);
            const tolerance = 0.5;
            return bounds.flatMap((rect, index) => {
              const fits =
                rect.left + tolerance >= Math.max(panel.left, 0) &&
                rect.right - tolerance <=
                  Math.min(panel.right, document.documentElement.clientWidth) &&
                rect.top + tolerance >= panel.top &&
                rect.bottom - tolerance <= panel.bottom &&
                (index === 0 || bounds[index - 1]!.right <= rect.left + tolerance);
              return fits ? [] : [rect.toJSON()];
            });
          }),
        { message: language + ' calendar header fits without overlap' },
      )
      .toEqual([]);
    const nextYear = header.getByRole('button', { name: next, exact: true });
    await nextYear.focus();
    await page.keyboard.press('Enter');
    await expect(nextYear).toBeFocused();
    await expect(dialog.locator('td[tabindex="0"]')).toHaveAttribute('data-date', '2027-11-25');
    await page.keyboard.press('Escape');
  }
});

test('horizontal arrows follow the visible neighbors in the Arabic calendar', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ar-SA');
  await expect(page.locator('main')).toHaveAttribute('lang', 'ar-SA');
  await section(page).getByRole('button', { name: 'اختيار تاريخ', exact: true }).click();

  const grid = page.getByRole('dialog', { name: 'اختيار تاريخ' }).getByRole('grid');
  await expect(grid).toHaveCSS('direction', 'rtl');
  const start = grid.locator('td[data-date="2026-11-25"]');
  await expect(start).toBeFocused();
  const neighbors = await start.evaluate((cell) => {
    const row = Array.from(cell.closest('tr')!.querySelectorAll<HTMLTableCellElement>('td'))
      .map((day) => ({ date: day.dataset['date'], x: day.getBoundingClientRect().x }))
      .sort((a, b) => a.x - b.x);
    const index = row.findIndex(({ date }) => date === cell.dataset['date']);
    return { left: row[index - 1]?.date, right: row[index + 1]?.date };
  });
  expect(neighbors).toEqual({ left: '2026-11-26', right: '2026-11-24' });

  const focusedDate = () => grid.locator('td:focus').getAttribute('data-date');
  await page.keyboard.press('ArrowLeft');
  const left = await focusedDate();
  await start.focus();
  await page.keyboard.press('ArrowRight');
  const right = await focusedDate();
  expect({ left, right }, 'the arrows focus the visually adjacent dates').toEqual(neighbors);
});

test('an unavailable day explains the refusal and never commits through the grid or input', async ({
  page,
}) => {
  const input = section(page).getByRole('textbox', { name: 'Due date' });
  const dialog = page.getByRole('dialog', { name: 'Choose date' });
  const grid = dialog.getByRole('grid');
  const lastCommit = section(page).getByTestId('date-commit');
  await section(page)
    .getByRole('checkbox', { name: 'Mark November 26 and December 1 unavailable' })
    .check();
  await section(page).getByRole('button', { name: 'Choose date' }).click();
  await expect(grid.getByRole('gridcell', { name: 'Wednesday, November 25, 2026' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  const blocked = grid.getByRole('gridcell', { name: 'Thursday, November 26, 2026' });
  await expect(blocked).toBeFocused();
  await expect(blocked).toHaveAttribute('aria-disabled', 'true');
  await expect(blocked).toHaveAccessibleDescription('No delivery that day');
  await expect(blocked).toHaveCSS('user-select', 'none');
  await expect(grid.getByRole('gridcell', { name: 'Wednesday, November 25, 2026' })).toHaveCSS(
    'user-select',
    'none',
  );
  await expect(dialog.getByText('No delivery that day', { exact: true })).not.toHaveCSS(
    'user-select',
    'none',
  );
  await expect(section(page).getByText('Due date', { exact: true })).not.toHaveCSS(
    'user-select',
    'none',
  );

  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await blocked.click({ force: true });
  await expect(dialog).toBeVisible();
  await expect(lastCommit).toBeEmpty();
  await expect(input).toHaveValue('2026-11-25');

  await blocked.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('2026-11-27');
  await expect(lastCommit).toHaveText('"2026-11-27"');

  await input.fill('2026-11-26');
  await input.press('Tab');
  await expect(input).toHaveValue('2026-11-26');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(lastCommit).toHaveText('null');
  await expect(input).toHaveAccessibleDescription(/No delivery that day/);

  await input.fill('2026-11-27');
  await input.press('Tab');
  await expect(lastCommit).toHaveText('"2026-11-27"');
  await expect(input).not.toHaveAttribute('aria-invalid');
});

test('an absolute range is picked and typed, and an invalid one is explained', async ({ page }) => {
  const trigger = timedRange(page).getByRole('button', { name: 'Choose range' });
  const summary = timedRange(page).locator('.hielo-date-range__summary');
  const dialog = page.getByRole('dialog', { name: 'Choose range' });
  const field = (name: string) => dialog.getByRole('textbox', { name, exact: true });

  await expect(summary).toHaveText('No range chosen');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByText('Time zone: UTC')).toBeVisible();
  // The calendar opens on today in the range's zone; two choices start and end the range.
  const grid = dialog.getByRole('grid');
  await expect(grid).toHaveCount(2);
  for (const month of await grid.all()) {
    await expect(month).toHaveAttribute('aria-multiselectable', 'true');
  }
  // From the dismiss button, Tab reaches the range kind, the month buttons, then the grid.
  // Opening focuses the panel's first control, its dismiss button.
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
  await pressTab(page);
  await expect(dialog.getByRole('radio', { name: 'Absolute range' })).toBeFocused();
  await pressTab(page);
  await pressTab(page);
  await pressTab(page);
  const cell = (date: string) => grid.locator(`td[data-date="${date}"]`);
  await expect(cell(todayUtc)).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(field('Start date')).toHaveValue(todayUtc);
  await expect(field('End date')).toHaveValue(dayAfter(todayUtc, 2));
  // Every day of the range is selected, and none beyond it.
  await expect(cell(dayAfter(todayUtc, 1))).toHaveAttribute('aria-selected', 'true');
  await expect(cell(dayAfter(todayUtc, 2))).toHaveAttribute('aria-selected', 'true');
  await expect(cell(dayAfter(todayUtc, 3))).toHaveAttribute('aria-selected', 'false');

  // A range ending as it starts is explained on End date, which takes focus.
  await field('End date').fill(todayUtc);
  await field('End time').fill('00:00');
  await field('End time').press('Enter');
  await expect(field('End date')).toBeFocused();
  await expect(field('End date')).toHaveAccessibleDescription(/The range must end after it starts/);
  await expect(dialog.locator('[aria-live="polite"]', { hasText: 'end after' })).toHaveCount(1);
  // A time outside the day is explained on its own field, as is a date that does not exist.
  await field('End time').fill('24:00');
  await field('End time').press('Enter');
  await expect(field('End time')).toHaveAccessibleDescription(/Enter a time as HH:MM/);
  await field('Start date').fill('2026-13-01');
  await field('Start date').press('Enter');
  await expect(field('Start date')).toHaveAccessibleDescription(/Enter a real date as YYYY-MM-DD/);

  await field('Start date').fill(todayUtc);
  await field('End time').fill('9:05');
  await field('End time').press('Enter');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  const applied = `${medium(todayUtc)}, 00:00 – ${medium(todayUtc)}, 09:05 (UTC)`;
  await expect(summary).toHaveText(applied);

  // A dismissed draft is discarded.
  await page.keyboard.press('Enter');
  await field('Start time').fill('13:00');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(summary).toHaveText(applied);
  await page.keyboard.press('Enter');
  await expect(field('Start time')).toHaveValue('00:00');

  // Omitting an endpoint remains invalid without the opt-in.
  await field('End date').fill('');
  await field('End time').fill('');
  await dialog.getByRole('button', { name: 'Apply' }).click();
  await expect(field('End date')).toHaveAccessibleDescription(/Enter a real date/);
  await expect(summary).toHaveText(applied);
});

test('open-ended absolute ranges keep canonical wall-clock endpoints and reopen the saved draft', async ({
  page,
}) => {
  await page.goto('/?open-ended-range#/primitives/dates');
  const trigger = timedRange(page).getByRole('button', { name: 'Choose range' });
  const summary = timedRange(page).locator('.hielo-date-range__summary');
  const dialog = page.getByRole('dialog', { name: 'Choose range' });
  const field = (name: string) => dialog.getByRole('textbox', { name, exact: true });
  const apply = dialog.getByRole('button', { name: 'Apply' });
  const events = page.getByTestId('range-events');
  const values = page.getByTestId('date-values');
  const day = '2026-11-25';
  const minute = `${day}T09:05`;
  const expectRange = (start: string, end: string) =>
    expect(values).toHaveText(
      JSON.stringify({ due: day, at: '09:30', period: { type: 'absolute', start, end } }),
    );

  await trigger.press('Enter');
  await apply.click();
  await expect(field('Start date')).toHaveAccessibleDescription(/Enter a real date/);
  await field('Start date').fill(day);
  await apply.click();
  await expect(field('Start time')).toHaveAccessibleDescription(/Enter a time/);
  await field('Start time').fill('9:05');
  await field('Start time').press('Enter');
  await expect(trigger).toBeFocused();
  await expectRange(minute, '');
  await expect(summary).toHaveText(`Start date: ${medium(day)}, 09:05 (UTC)`);

  await trigger.press('Enter');
  await expect(field('Start date')).toHaveValue(day);
  await expect(field('Start time')).toHaveValue('09:05');
  await expect(field('End date')).toHaveValue('');
  await expect(field('End time')).toHaveValue('');
  await field('Start date').fill('');
  await field('Start time').fill('');
  await field('End time').fill('09:05');
  await apply.click();
  await expect(field('End date')).toHaveAccessibleDescription(/Enter a real date/);
  await expectRange(minute, '');
  await field('End date').fill(day);
  await apply.click();
  await expectRange('', minute);
  await expect(summary).toHaveText(`End date: ${medium(day)}, 09:05 (UTC)`);

  await trigger.press('Enter');
  await expect(field('Start date')).toHaveValue('');
  await expect(field('Start time')).toHaveValue('');
  await expect(field('End date')).toHaveValue(day);
  await expect(field('End time')).toHaveValue('09:05');
  await expect(dialog.getByRole('grid').first()).toHaveAccessibleName('November 2026');
  await field('Start date').fill(day);
  await field('Start time').fill('09:06');
  await apply.click();
  await expect(field('End date')).toHaveAccessibleDescription(/The range must end after/);
  await expectRange('', minute);
  await field('Start time').fill('09:05');
  await apply.click();
  await expectRange(minute, minute);

  await trigger.press('Enter');
  await expect(field('Start time')).toHaveValue('09:05');
  await expect(field('End time')).toHaveValue('09:05');
  await dialog.getByRole('button', { name: 'Clear range' }).click();
  await expect(trigger).toBeFocused();
  await expect(summary).toHaveText('No range chosen');
  await expect(values).toHaveText(JSON.stringify({ due: day, at: '09:30' }));
  await expect(events).toHaveText('{"rangeApplies":3,"rangeClears":1}');

  // An opt-in for absolute ranges still accepts and reopens the ordinary relative choice.
  await trigger.press('Enter');
  await dialog.getByRole('radio', { name: 'Relative range' }).check();
  await dialog.getByRole('radio', { name: 'Last 7 days' }).check();
  await apply.click();
  await expect(summary).toHaveText('Last 7 days (UTC)');
  await trigger.press('Enter');
  await expect(dialog.getByRole('radio', { name: 'Last 7 days' })).toBeChecked();
});

test('two-month range keeps endpoints and one keyboard stop across a month boundary', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-30T12:00:00Z'));
  const trigger = timedRange(page).getByRole('button', { name: 'Choose range' });
  await trigger.click();

  const dialog = page.getByRole('dialog', { name: 'Choose range' });
  const grids = dialog.getByRole('grid');
  const roving = grids.locator('td[tabindex="0"]');
  const day = (value: string) => grids.locator(`td[data-date="${value}"]`);
  const prev = dialog.getByRole('button', { name: 'Previous month' });
  const next = dialog.getByRole('button', { name: 'Next month' });
  const start = dialog.getByRole('textbox', { name: 'Start date', exact: true });
  const end = dialog.getByRole('textbox', { name: 'End date', exact: true });
  const expectMonths = async (first: string, second: string) => {
    await expect(grids).toHaveCount(2);
    await expect(grids.nth(0)).toHaveAccessibleName(first);
    await expect(grids.nth(1)).toHaveAccessibleName(second);
    await expect(roving).toHaveCount(1);
  };

  await expectMonths('November 2026', 'December 2026');
  // The grids by their element: in Playwright 1.65.1's Firefox an evaluateAll within a dialog
  // found by its name crashes the page.
  await expect
    .poll(() =>
      gridElements(page).evaluateAll(
        ([first, second]) =>
          first?.getBoundingClientRect().top === second?.getBoundingClientRect().top,
      ),
    )
    .toBe(true);
  await expect(prev).toHaveCount(1);
  await expect(next).toHaveCount(1);
  await next.focus();
  await pressTab(page);
  await expect(day('2026-11-30')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await expect(day('2026-12-01')).toBeFocused();
  await expectMonths('November 2026', 'December 2026');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(day('2026-12-02')).toBeFocused();
  await expect(start).toHaveValue('2026-11-30');
  await expect(end).toHaveValue('2026-12-02');
  await expect(day('2026-11-30')).toHaveClass(/\bhielo-calendar__end\b/);
  await expect(day('2026-12-01')).toHaveAttribute('aria-selected', 'true');
  await expect(day('2026-12-02')).toHaveClass(/\bhielo-calendar__end\b/);

  await page.keyboard.press('PageDown');
  await expectMonths('December 2026', 'January 2027');
  await expect(day('2027-01-02')).toBeFocused();
  await page.keyboard.press('PageUp');
  await expectMonths('December 2026', 'January 2027');
  await expect(day('2026-12-02')).toBeFocused();
  await prev.focus();
  await page.keyboard.press('Enter');
  await expect(prev).toBeFocused();
  await expectMonths('November 2026', 'December 2026');
  await expect(day('2026-11-30')).toHaveAttribute('aria-selected', 'true');

  await end.fill('2027-03-15');
  await pressTab(page);
  await expect(dialog.getByRole('textbox', { name: 'End time' })).toBeFocused();
  await expectMonths('March 2027', 'April 2027');
  await expect(day('2027-03-15')).toHaveAttribute('tabindex', '0');
  await expect(day('2027-03-15')).toHaveClass(/\bhielo-calendar__end\b/);
  await end.fill('2026-12-02');
  await pressTab(page);
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(timedRange(page).locator('.hielo-date-range__summary')).toHaveText(
    'Nov 30, 2026, 00:00 – Dec 2, 2026, 23:59 (UTC)',
  );
});

test('two-month range fits a narrow popup at the last supported month', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const trigger = section(page)
    .getByRole('group', { name: 'Report dates', exact: true })
    .getByRole('button', { name: 'Choose range' });
  await trigger.click();

  const dialog = page.getByRole('dialog', { name: 'Choose range' });
  const start = dialog.getByRole('textbox', { name: 'Start date', exact: true });
  await start.fill('9999-12-31');
  await pressTab(page);

  const grids = dialog.getByRole('grid');
  await expect(grids).toHaveCount(2);
  await expect(grids.nth(0)).toHaveAccessibleName('November 9999');
  await expect(grids.nth(1)).toHaveAccessibleName('December 9999');
  const roving = grids.locator('td[tabindex="0"]');
  await expect(roving).toHaveAttribute('data-date', '9999-12-31');
  await expect(dialog.getByRole('button', { name: 'Next month' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await expect(dialog.getByRole('button', { name: 'Next year' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await expect(grids.locator('td[data-date^="10000-"]')).toHaveCount(0);
  await expect
    .poll(() =>
      gridElements(page).evaluateAll((elements) => {
        const [first, second] = elements.map((grid) => grid.getBoundingClientRect());
        return (
          first !== undefined &&
          second !== undefined &&
          first.top < second.top &&
          [first, second].every((rect) => rect.left >= 0 && rect.right <= window.innerWidth)
        );
      }),
    )
    .toBe(true);
  await roving.focus();
  await page.keyboard.press('ArrowRight');
  await expect(roving).toBeFocused();
  await expect(roving).toHaveAttribute('data-date', '9999-12-31');
});

test('an absolute range requires available endpoints and may span an unavailable day', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-25T12:00:00Z'));
  await section(page)
    .getByRole('checkbox', { name: 'Mark November 26 and December 1 unavailable' })
    .check();
  const trigger = timedRange(page).getByRole('button', { name: 'Choose range' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Choose range' });
  const start = dialog.getByRole('textbox', { name: 'Start date', exact: true });
  const end = dialog.getByRole('textbox', { name: 'End date', exact: true });
  const unavailable = dialog.getByRole('grid').locator('td[data-date="2026-11-26"]');
  await unavailable.click({ force: true });
  await expect(unavailable).toHaveAttribute('aria-disabled', 'true');
  await expect(unavailable).toHaveAccessibleDescription('No delivery that day');
  await expect(start).toHaveValue('');
  await unavailable.press('Enter');
  await expect(start).toHaveValue('');
  await expect(end).toHaveValue('');

  await start.fill('2026-11-26');
  await end.fill('2026-11-27');
  await end.press('Enter');
  await expect(start).toBeFocused();
  await expect(start).toHaveAccessibleDescription(/No delivery that day/);
  await expect(timedRange(page).locator('.hielo-date-range__summary')).toHaveText(
    'No range chosen',
  );

  await start.fill('2026-11-25');
  await end.fill('2026-11-26');
  await end.press('Enter');
  await expect(end).toBeFocused();
  await expect(end).toHaveAccessibleDescription(/No delivery that day/);
  await expect(start).not.toHaveAttribute('aria-invalid', 'true');

  await end.fill('2026-11-27');
  await end.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(timedRange(page).locator('.hielo-date-range__summary')).toHaveText(
    'Nov 25, 2026, 00:00 – Nov 27, 2026, 23:59 (UTC)',
  );
});

test('committing a timed range start shows its month without applying the draft', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-10-15T12:00:00Z'));
  await section(page)
    .getByRole('checkbox', { name: 'Mark November 26 and December 1 unavailable' })
    .check();
  const trigger = timedRange(page).getByRole('button', { name: 'Choose range' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Choose range' });
  const grid = dialog.getByRole('grid');
  const field = (name: string) => dialog.getByRole('textbox', { name, exact: true });
  const start = field('Start date');
  const startTime = field('Start time');
  const end = field('End date');
  const endTime = field('End time');
  const events = page.getByTestId('range-events');
  const values = page.getByTestId('date-values');
  const before = { due: '2026-11-25', at: '09:30' };

  await expect(dialog.getByRole('grid', { name: 'October 2026' })).toBeVisible();
  await start.fill('2026-11-31');
  await pressTab(page);
  await expect(startTime).toBeFocused();
  await expect(dialog.getByRole('grid', { name: 'October 2026' })).toBeVisible();
  await start.fill('2026-11-26');
  await pressTab(page);
  await expect(startTime).toBeFocused();
  await expect(dialog.getByRole('grid', { name: 'October 2026' })).toBeVisible();

  await startTime.fill('09:15');
  await end.fill('2026-12-02');
  await endTime.fill('17:45');
  await start.fill('2026-11-25');
  await pressTab(page);
  await expect(startTime).toBeFocused();
  await expect(dialog.getByRole('grid', { name: 'November 2026' })).toBeVisible();
  await expect(grid.locator('[tabindex="0"]')).toHaveAttribute('data-date', '2026-11-25');
  await expect(startTime).toHaveValue('09:15');
  await expect(end).toHaveValue('2026-12-02');
  await expect(endTime).toHaveValue('17:45');
  await expect(values).toHaveText(JSON.stringify(before));
  await expect(events).toHaveText('{"rangeApplies":0,"rangeClears":0}');

  await end.fill('');
  await grid.getByRole('gridcell', { name: 'Friday, November 27, 2026', exact: true }).click();
  await expect(end).toHaveValue('2026-11-27');
  await expect(events).toHaveText('{"rangeApplies":0,"rangeClears":0}');
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  const period = { type: 'absolute', start: '2026-11-25T09:15', end: '2026-11-27T17:45' };
  await expect(values).toHaveText(JSON.stringify({ ...before, period }));
  await expect(events).toHaveText('{"rangeApplies":1,"rangeClears":0}');
});

test.describe('New York report dates', () => {
  test.use({ timezoneId: 'Pacific/Kiritimati' });

  const seeded = {
    type: 'absolute',
    start: '2026-03-08T09:15',
    end: '2026-03-09T13:30',
  };
  const report = (page: Page) =>
    section(page).getByRole('group', { name: 'Report dates', exact: true }).getByRole('button', {
      name: 'Choose range',
    });

  test('date-only Apply keeps inclusive civil days across the DST boundary', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-03-08T04:30:00Z'));
    expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe(
      'Pacific/Kiritimati',
    );
    expect(await page.evaluate(() => new Date().getDate())).toBe(8);

    const result = section(page).getByTestId('report-dates');
    const before = JSON.stringify({ applied: seeded, changes: 0 });
    const trigger = report(page);
    const dialog = page.getByRole('dialog', { name: 'Choose range' });
    const grid = dialog.getByRole('grid', { name: 'March 2026' });
    const cell = (day: string) => grid.locator(`td[data-date="2026-03-${day}"]`);
    const start = dialog.getByRole('textbox', { name: 'Start date', exact: true });
    const end = dialog.getByRole('textbox', { name: 'End date', exact: true });
    const apply = dialog.getByRole('button', { name: 'Apply' });

    await trigger.click();
    await expect(dialog.getByText('Time zone: America/New_York')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Next year' })).toBeVisible();
    await expect(grid.locator('[aria-current="date"]')).toHaveAttribute('data-date', '2026-03-07');
    await expect(dialog.getByRole('textbox')).toHaveCount(2);
    await start.fill('2026-03-07');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(result).toHaveText(before);

    await trigger.click();
    await expect(start).toHaveValue('2026-03-08');
    await start.fill('2026-03-32');
    await apply.click();
    await expect(start).toBeFocused();
    await expect(start).toHaveAccessibleDescription(/Enter a real date as YYYY-MM-DD/);
    await expect(result).toHaveText(before);

    await start.fill('2026-03-09');
    await end.fill('2026-03-08');
    await apply.click();
    await expect(end).toBeFocused();
    await expect(end).toHaveAccessibleDescription(/The range must end after it starts/);
    await expect(result).toHaveText(before);

    await start.fill('2026-03-08');
    await end.fill('2026-03-09');
    await expect(cell('08')).toHaveAttribute('aria-selected', 'true');
    await expect(cell('09')).toHaveAttribute('aria-selected', 'true');
    await expect(cell('10')).toHaveAttribute('aria-selected', 'false');
    await apply.click();
    await expect(dialog).toBeHidden();
    const acrossDst = { type: 'absolute', start: '2026-03-08T00:00', end: '2026-03-09T23:59' };
    await expect(result).toHaveText(
      JSON.stringify({ applied: acrossDst, validated: acrossDst, changes: 1 }),
    );

    await trigger.click();
    await end.fill('2026-03-08');
    await apply.click();
    await expect(dialog).toBeHidden();
    const singleDay = { ...acrossDst, end: '2026-03-08T23:59' };
    await expect(result).toHaveText(
      JSON.stringify({ applied: singleDay, validated: singleDay, changes: 2 }),
    );
  });

  test('committing a typed report start shows nearby days without applying the draft', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2026-03-08T12:00:00Z'));
    await report(page).click();
    const dialog = page.getByRole('dialog', { name: 'Choose range' });
    const grid = dialog.getByRole('grid');
    const start = dialog.getByRole('textbox', { name: 'Start date', exact: true });
    const end = dialog.getByRole('textbox', { name: 'End date', exact: true });
    const apply = dialog.getByRole('button', { name: 'Apply' });
    const result = section(page).getByTestId('report-dates');
    const before = JSON.stringify({ applied: seeded, changes: 0 });

    await expect(dialog.getByRole('grid', { name: 'March 2026' })).toBeVisible();
    await start.fill('2026-04-31');
    await pressTab(page);
    await expect(end).toBeFocused();
    await expect(dialog.getByRole('grid', { name: 'March 2026' })).toBeVisible();
    await apply.click();
    await expect(start).toBeFocused();
    await expect(start).toHaveAccessibleDescription(/Enter a real date as YYYY-MM-DD/);
    await expect(result).toHaveText(before);

    await end.fill('2026-04-20');
    await start.fill('2026-4-15');
    await pressTab(page);
    await expect(end).toBeFocused();
    await expect(start).toHaveValue('2026-04-15');
    await expect(end).toHaveValue('2026-04-20');
    await expect(dialog.getByRole('grid', { name: 'April 2026' })).toBeVisible();
    await expect(grid.locator('[tabindex="0"]')).toHaveAttribute('data-date', '2026-04-15');
    await expect(result).toHaveText(before);

    await end.fill('');
    await grid.locator('td[data-date="2026-04-17"]').click();
    await expect(start).toHaveValue('2026-04-15');
    await expect(end).toHaveValue('2026-04-17');
    await expect(result).toHaveText(before);

    await apply.click();
    await expect(dialog).toBeHidden();
    const applied = { type: 'absolute', start: '2026-04-15T00:00', end: '2026-04-17T23:59' };
    await expect(result).toHaveText(JSON.stringify({ applied, validated: applied, changes: 1 }));
  });
});

for (const timezoneId of ['Pacific/Kiritimati', 'America/Los_Angeles']) {
  test.describe(`maintenance range in ${timezoneId}`, () => {
    test.use({ timezoneId });

    test('authored offsets across DST preserve canonical endpoints', async ({ page }) => {
      expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe(
        timezoneId,
      );

      const report = section(page).getByRole('group', {
        name: 'New York maintenance window',
        exact: true,
      });
      const result = section(page).getByTestId('maintenance-window');
      const trigger = report.getByRole('button', { name: 'Choose range' });
      const dialog = page.getByRole('dialog', { name: 'Choose range' });
      const preset = dialog.getByRole('button', { name: 'Use November maintenance window' });
      const endTime = dialog.getByRole('textbox', { name: 'End time', exact: true });
      const apply = dialog.getByRole('button', { name: 'Apply' });
      const spring = { type: 'absolute', start: '2026-03-08T01:30', end: '2026-03-08T03:30' };
      const fall = { type: 'absolute', start: '2026-11-01T01:30', end: '2026-11-01T02:30' };
      const springSummary = report.getByText(
        'Mar 8, 2026, 01:30 GMT-05:00 – Mar 8, 2026, 03:30 GMT-04:00 (America/New_York)',
        { exact: true },
      );

      await expect(springSummary).toBeVisible();
      await expect(result).toHaveText(JSON.stringify({ applied: spring }));

      await trigger.click();
      await preset.click();
      await expect(dialog.getByRole('textbox', { name: 'Start date', exact: true })).toHaveValue(
        '2026-11-01',
      );
      await expect(dialog.getByRole('textbox', { name: 'Start time', exact: true })).toHaveValue(
        '01:30',
      );
      await expect(endTime).toHaveValue('02:30');
      await expect(springSummary).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
      await expect(result).toHaveText(JSON.stringify({ applied: spring }));

      await trigger.click();
      await preset.click();
      await apply.click();
      await expect(dialog).toBeHidden();
      await expect(
        report.getByText(
          'Nov 1, 2026, 01:30 GMT-04:00 – Nov 1, 2026, 02:30 GMT-05:00 (America/New_York)',
          { exact: true },
        ),
      ).toBeVisible();
      await expect(result).toHaveText(JSON.stringify({ applied: fall, changed: fall }));

      await trigger.click();
      await endTime.fill('3:15');
      await apply.click();
      await expect(dialog).toBeHidden();
      const edited = { ...fall, end: '2026-11-01T03:15' };
      await expect(
        report.getByText('Nov 1, 2026, 01:30 GMT-04:00 – Nov 1, 2026, 03:15 (America/New_York)', {
          exact: true,
        }),
      ).toBeVisible();
      await expect(result).toHaveText(JSON.stringify({ applied: edited, changed: edited }));
    });
  });
}

test.describe('authored absolute range in a different browser zone', () => {
  test.use({ timezoneId: 'Pacific/Kiritimati' });

  test('applies the authored New York DST range and discards canceled drafts', async ({ page }) => {
    expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe(
      'Pacific/Kiritimati',
    );
    const report = section(page).getByRole('group', {
      name: 'Edit New York maintenance window',
      exact: true,
    });
    const result = section(page).getByTestId('edited-maintenance-window');
    const trigger = report.getByRole('button', { name: 'Choose range' });
    const dialog = page.getByRole('dialog', { name: 'Choose range' });
    const start = dialog.getByLabel('Window starts', { exact: true });
    const end = dialog.getByLabel('Window ends', { exact: true });
    const apply = dialog.getByRole('button', { name: 'Apply', exact: true });
    const fall = { type: 'absolute', start: '2026-11-01T01:30', end: '2026-11-01T02:30' };
    const spring = { type: 'absolute', start: '2026-03-08T01:30', end: '2026-03-08T03:30' };
    const before = JSON.stringify({ applied: fall, changes: 0 });

    await trigger.press('Enter');
    await expect(dialog.getByText('Time zone: America/New_York')).toBeVisible();
    await expect(dialog.getByRole('grid')).toHaveCount(0);
    await expect(dialog.getByLabel('Start date', { exact: true })).toHaveCount(0);
    await expect(start).toHaveValue(fall.start);

    await start.fill(spring.start);
    await expect(result).toHaveText(before);
    await dialog.getByRole('button', { name: 'Cancel' }).press('Enter');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.press('Enter');
    await expect(start).toHaveValue(fall.start);
    await end.fill(spring.end);
    await end.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(result).toHaveText(before);

    await trigger.press('Enter');
    await expect(end).toHaveValue(fall.end);
    await end.fill(spring.end);
    await apply.click();
    await expect(end).toBeFocused();
    await expect(end).toHaveAccessibleDescription(/The range must end after it starts/);
    await expect(result).toHaveText(before);

    await start.fill('2026-03-08T02:30');
    await apply.click();
    const gapError = dialog.getByText('That hour does not exist in New York on March 8, 2026.');
    await expect(gapError).toBeVisible();
    await expect(result).toHaveText(before);

    await start.fill(spring.start);
    await expect(gapError).toHaveCount(0);
    await start.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(result).toHaveText(
      JSON.stringify({ applied: spring, changed: spring, changes: 1 }),
    );
    await expect(
      report.getByText(
        'Mar 8, 2026, 01:30 GMT-05:00 – Mar 8, 2026, 03:30 GMT-04:00 (America/New_York)',
        { exact: true },
      ),
    ).toBeVisible();
  });
});

test('a relative range is chosen by keyboard', async ({ page }) => {
  await section(page)
    .getByRole('checkbox', { name: 'Mark November 26 and December 1 unavailable' })
    .check();
  const trigger = timedRange(page).getByRole('button', { name: 'Choose range' });
  const dialog = page.getByRole('dialog', { name: 'Choose range' });

  await trigger.focus();
  await page.keyboard.press('Enter');
  // Opening focuses the panel's first control, its dismiss button.
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
  await pressTab(page);
  await expect(dialog.getByRole('radio', { name: 'Absolute range' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('radio', { name: 'Relative range' })).toBeChecked();
  // Applying with no choice explains it and focuses the first choice.
  await dialog.getByRole('button', { name: 'Apply' }).press('Enter');
  await expect(dialog.getByRole('radio', { name: 'Last 15 minutes' })).toBeFocused();
  await expect(
    dialog.getByRole('radiogroup', { name: 'Relative range' }),
  ).toHaveAccessibleDescription(/Choose a relative range/);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('radio', { name: 'Last 7 days' })).toBeChecked();
  // The checked draft is no value of the enclosing form; the named date and time are.
  const entries = () =>
    page
      .getByTestId('date-form')
      .evaluate((form) => [...new FormData(form as HTMLFormElement)].map(([key]) => key));
  expect(await entries()).toEqual(['due', 'at']);
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(timedRange(page).locator('.hielo-date-range__summary')).toHaveText(
    'Last 7 days (UTC)',
  );
});

test('an authored relative unit uses native keys and validates the draft', async ({ page }) => {
  const range = section(page).getByTestId('custom-relative-range');
  const trigger = range.getByRole('button', { name: 'Choose range' });
  const dialog = page.getByRole('dialog', { name: 'Choose range' });
  const group = dialog.getByRole('radiogroup', { name: 'Relative range' });
  const summary = range.locator('.hielo-date-range__summary');
  const formatter = new Intl.RelativeTimeFormat('en-US');
  const twoQuarters = formatter.format(-2, 'quarter');
  const threeQuarters = formatter.format(-3, 'quarter');

  await trigger.press('Enter');
  await dialog.getByRole('button', { name: 'Apply' }).press('Enter');
  await expect(group).toHaveAccessibleDescription(/Choose a relative range/);
  await expect(group.getByRole('radio', { name: 'Last 7 days' })).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', { name: twoQuarters, exact: true })).toBeChecked();
  await expect(dialog.getByText('Last 6 months', { exact: true })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', { name: threeQuarters, exact: true })).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(
    dialog.locator('[aria-live="polite"]').getByText('Choose at most two quarters.'),
  ).toBeVisible();
  await expect(summary).toHaveText('No range chosen');

  await page.keyboard.press('ArrowUp');
  await expect(dialog.getByText('Choose at most two quarters.')).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(summary).toHaveText(`${twoQuarters} (UTC)`);

  await trigger.press('Enter');
  await expect(group.getByRole('radio', { name: twoQuarters, exact: true })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(summary).toHaveText(`${twoQuarters} (UTC)`);

  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('fr-FR');
  const frenchQuarters = new Intl.RelativeTimeFormat('fr-FR').format(-2, 'quarter');
  const frenchTrigger = range.getByRole('button', { name: 'Choisir une période' });
  await expect(summary).toHaveText(`${frenchQuarters} (UTC)`);
  await frenchTrigger.press('Enter');
  const frenchGroup = page.getByRole('radiogroup', { name: 'Période relative' });
  await expect(frenchGroup.getByRole('radio', { name: frenchQuarters, exact: true })).toBeChecked();
  await expect(frenchGroup.getByRole('radio', { name: 'Sur les 7 derniers jours' })).toBeVisible();
});

test('clearing an applied range discards its draft and emits only the clear event', async ({
  page,
}) => {
  const trigger = timedRange(page).getByRole('button', { name: 'Choose range' });
  const dialog = page.getByRole('dialog', { name: 'Choose range' });
  const clear = dialog.getByRole('button', { name: 'Clear range' });
  const summary = timedRange(page).locator('.hielo-date-range__summary');
  const events = page.getByTestId('range-events');

  await trigger.click();
  await expect(clear).toHaveCount(0);
  await dialog.getByRole('radio', { name: 'Relative range' }).check();
  await dialog.getByRole('radio', { name: 'Last 7 days' }).check();
  await dialog.getByRole('button', { name: 'Apply' }).click();
  await expect(summary).toHaveText('Last 7 days (UTC)');

  await trigger.press('Enter');
  await dialog.getByRole('radio', { name: 'Last 15 minutes' }).check();
  await clear.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(summary).toHaveText('No range chosen');
  await expect(events).toHaveText('{"rangeApplies":1,"rangeClears":1}');

  await trigger.press('Enter');
  await expect(clear).toHaveCount(0);
  await dialog.getByRole('radio', { name: 'Relative range' }).check();
  await expect(dialog.getByRole('radio', { name: 'Last 15 minutes' })).not.toBeChecked();
  await expect(dialog.getByRole('radio', { name: 'Last 7 days' })).not.toBeChecked();
});

test('a form reset restores the typed date and time and their bound values', async ({ page }) => {
  const values = page.getByTestId('date-values');
  const initial = JSON.stringify({ due: '2026-11-25', at: '09:30' });
  await expect(values).toHaveText(initial);
  await section(page).getByRole('textbox', { name: 'Due date' }).fill('2027-01-02');
  await section(page).getByRole('textbox', { name: 'Reminder time' }).fill('18:00');
  await expect(values).toHaveText(JSON.stringify({ due: '2027-01-02', at: '18:00' }));
  await section(page).getByRole('button', { name: 'Reset' }).click();
  await expect(values).toHaveText(initial);
  await expect(section(page).getByRole('textbox', { name: 'Due date' })).toHaveValue('2026-11-25');
  await expect(section(page).getByRole('textbox', { name: 'Reminder time' })).toHaveValue('09:30');
});

test('localized and slashed date drafts submit canonical dates and preserve invalid text', async ({
  page,
}) => {
  const form = section(page).getByTestId('formatted-date-form');
  const day = form.getByRole('textbox', { name: 'Report dates', exact: true });
  const month = form.getByRole('textbox', { name: 'Statement month', exact: true });
  const state = async () =>
    JSON.parse((await form.getByTestId('formatted-date-values').textContent())!);
  await expect(day).toHaveValue('November 25, 2026');
  await expect(month).toHaveValue('2026/11');
  await day.focus();
  await expect(day).toHaveValue('2026/11/25');
  await day.fill('February 29, 2028');
  await expect(day).toHaveValue('February 29, 2028');
  await day.press('Enter');
  await expect.poll(state).toMatchObject({
    reportDay: '2028-02-29',
    reportDayCommit: '2028-02-29',
    formattedSubmission: [
      ['day', '2028-02-29'],
      ['month', '2026-11'],
    ],
  });
  await month.fill('２０２７／３');
  await month.press('Enter');
  await expect(month).toHaveValue('2027/03');
  await expect.poll(state).toMatchObject({
    statementMonthCommit: '2027-03',
    formattedSubmission: [
      ['day', '2028-02-29'],
      ['month', '2027-03'],
    ],
  });
  await month.fill('2027/03/05');
  await month.press('Enter');
  await expect(month).toHaveValue('2027/03/05');
  await expect.poll(state).toMatchObject({
    statementMonthCommit: null,
    formattedSubmission: [
      ['day', '2028-02-29'],
      ['month', '2027/03/05'],
    ],
  });
  await form.evaluate((node) => (node as HTMLFormElement).reset());
  await expect(day).toHaveValue('November 25, 2026');
  await expect(month).toHaveValue('2026/11');
  await expect.poll(state).toMatchObject({ reportDay: '2026-11-25', statementMonth: '2026-11' });
});

test('localized DatePicker entry, selection and submission agree', async ({ page }) => {
  const form = section(page).getByTestId('formatted-picker-form');
  const field = form.getByRole('textbox');
  const trigger = form.getByRole('button', { name: 'Choisir une date', exact: true });
  const submit = form.getByRole('button', { name: 'Submit dates', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Choisir une date', exact: true });
  const grid = dialog.getByRole('grid');
  const state = async () =>
    JSON.parse((await form.getByTestId('formatted-picker-values').textContent())!);

  await expect(field).toHaveValue('25 novembre 2026');
  await expect(field).toHaveAttribute('placeholder', 'AAAA/MM/JJ');
  await field.focus();
  await expect(field).toHaveValue('2026/11/25');
  await field.fill('2027/3/5');
  await field.press('Enter');
  await expect.poll(state).toEqual({
    pickedDay: '2027-03-05',
    pickedDayCommit: '2027-03-05',
    pickedDaySubmission: ['2027-03-05'],
  });

  await field.fill('29 février 2028');
  await submit.click();
  await expect(field).toHaveValue('29 février 2028');
  await expect.poll(state).toEqual({
    pickedDay: '2028-02-29',
    pickedDayCommit: '2028-02-29',
    pickedDaySubmission: ['2028-02-29'],
  });

  await trigger.press('Enter');
  await expect(grid).toHaveAccessibleName('février 2028');
  await expect(grid.locator('[data-date="2028-02-29"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('2028/02/28');
  await submit.click();
  await expect(field).toHaveValue('28 février 2028');
  await expect.poll(state).toEqual({
    pickedDay: '2028-02-28',
    pickedDayCommit: '2028-02-28',
    pickedDaySubmission: ['2028-02-28'],
  });
});

test('date and time entry can follow a locale scoped inside the ambient locale', async ({
  page,
}) => {
  const example = section(page);
  const scoped = example.getByTestId('scoped-date-form');
  const date = scoped.getByRole('textbox', { name: 'تاريخ البدء', exact: true });
  const time = scoped.getByRole('textbox', { name: 'وقت البدء', exact: true });
  const ambientDate = example
    .getByTestId('formatted-date-form')
    .locator('input[type="text"]')
    .first();

  const arabicLongDate = (date: string) =>
    page.evaluate(
      (iso) =>
        new Intl.DateTimeFormat('ar-SA-u-nu-arab', {
          calendar: 'gregory',
          timeZone: 'UTC',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }).format(new Date(iso + 'T00:00:00Z')),
      date,
    );

  const initialDate = await arabicLongDate('2026-11-25');
  expect(initialDate).toContain('٢٥');
  expect(initialDate).toContain('نوفمبر');
  await expect(date).toHaveValue(initialDate);
  await expect(time).toHaveValue('1:30 م');
  await expect(ambientDate).toHaveValue('November 25, 2026');
  await expect(ambientDate).toHaveCSS('direction', 'ltr');

  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ja-JP');
  await expect(ambientDate).toHaveValue('2026年11月25日');
  await expect(date).toHaveValue(initialDate);
  await expect(time).toHaveValue('1:30 م');

  for (const field of [date, time]) {
    expect(await field.evaluate((node) => node.closest('[lang]')?.getAttribute('lang'))).toBe(
      'ar-SA',
    );
    await expect(field).toHaveCSS('direction', 'rtl');
  }

  const nextDate = await arabicLongDate('2028-02-29');
  await date.focus();
  await expect(date).toHaveValue('2026-11-25');
  await date.fill(nextDate);
  await date.press('Tab');
  await expect(time).toBeFocused();
  await expect(date).toHaveValue(nextDate);
  await time.fill('2:05 م');
  await time.press('Tab');

  expect(
    await scoped.evaluate((form) => [...new FormData(form as HTMLFormElement).entries()]),
  ).toEqual([
    ['scopedDate', '2028-02-29'],
    ['scopedTime', '14:05'],
  ]);
  await expect(ambientDate).toHaveValue('2026年11月25日');
});

test('a month commits, submits, empties and is explained, and a reset restores it', async ({
  page,
}) => {
  const input = section(page).getByRole('textbox', { name: 'Billing month', exact: true });
  const values = page.getByTestId('month-values');
  const state = async () => JSON.parse((await values.textContent())!);
  await expect(input).toHaveValue('2026-11');
  await expect(input).toHaveAttribute('placeholder', 'YYYY-MM');
  // Enter on uncommitted text commits it before the form reads its data, so the submission
  // carries the normalized month (Firefox reads the form before a microtask could apply it).
  await input.fill('2026-3');
  await input.press('Enter');
  await expect(input, 'a typed month commits as YYYY-MM').toHaveValue('2026-03');
  await expect
    .poll(state, { message: 'the commit reports the month and the form submits it' })
    .toMatchObject({
      billing: '2026-03',
      lastMonthCommit: '2026-03',
      monthSubmitted: { billing: '2026-03' },
    });
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  // An empty field commits ''.
  await input.fill('');
  await input.press('Enter');
  await expect.poll(state, { message: 'an empty month commits as empty' }).toMatchObject({
    lastMonthCommit: '',
  });
  // A day is no month: the application explains it, and the text stays as typed.
  await input.fill('2026-03-05');
  await input.press('Enter');
  await expect(input, 'a full date is not a month').toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription(/Enter a month, such as 2026-11/);
  await expect(input).toHaveValue('2026-03-05');
  await expect.poll(state).toMatchObject({ billing: '2026-03-05', lastMonthCommit: null });
  // A reset restores the initial text and bound month; it is no commit.
  const { monthCommits } = await state();
  await section(page).getByRole('button', { name: 'Revert month', exact: true }).click();
  await expect(input).toHaveValue('2026-11');
  await expect
    .poll(state, { message: 'a reset restores the bound month without a commit' })
    .toMatchObject({ billing: '2026-11', lastMonthCommit: null, monthCommits });
});

test('Japanese full-width month commits before native Enter submission', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ja-JP');
  await expect(page.locator('main')).toHaveAttribute('lang', 'ja-JP');
  const input = section(page).getByTestId('month-form').getByRole('textbox', {
    name: '請求月',
    exact: true,
  });
  const values = section(page).getByTestId('month-values');
  const draft = '２０２６－３';

  await expect(input).toHaveValue('2026-11');
  await input.fill(draft);
  await expect(input).toHaveValue(draft);
  await input.press('Enter');
  await expect(values).toContainText('monthSubmitted');
  expect({
    input: await input.inputValue(),
    invalid: await input.getAttribute('aria-invalid'),
    state: JSON.parse((await values.textContent())!),
  }).toEqual({
    input: '2026-03',
    invalid: null,
    state: {
      billing: '2026-03',
      lastMonthCommit: '2026-03',
      monthCommits: 1,
      monthSubmitted: { billing: '2026-03' },
    },
  });
});

test('Japanese full-width day commits within the existing date grammar', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ja-JP');
  const input = section(page).getByRole('textbox', { name: '期限日', exact: true });
  const values = section(page).getByTestId('date-values');
  const commit = section(page).getByTestId('date-commit');

  await expect(input).toHaveValue('2026-11-25');
  await input.fill('２０２６－３－５');
  await input.blur();
  await expect(commit).toHaveText('"2026-03-05"');
  await expect(input).toHaveValue('2026-03-05');
  await expect(values).toHaveText(JSON.stringify({ due: '2026-03-05', at: '09:30' }));
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');

  for (const draft of [
    '２０２６－０２－３０',
    '２０２６／３／５',
    '３－５－２０２６',
    '２０２６－③－５',
  ]) {
    await input.fill(draft);
    await input.blur();
    await expect(input).toHaveValue(draft);
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(commit).toHaveText('null');
    await expect(values).toHaveText(JSON.stringify({ due: draft, at: '09:30' }));
  }
});

for (const { action, draft, canonical } of [
  { action: 'click', draft: '12:00 PM', canonical: '12:00' },
  { action: 'Enter', draft: '12:00 AM', canonical: '00:00' },
]) {
  test(`an AM/PM time commits before native ${action} submission`, async ({ page }) => {
    const form = section(page).getByTestId('appointment-form');
    const input = form.getByRole('textbox', { name: 'Appointment time' });
    const submit = form.getByRole('button', { name: 'Submit time' });
    const values = section(page).getByTestId('appointment-values');

    await expect(input).toHaveValue('13:30');
    await expect(input).toHaveAccessibleDescription('Enter a time such as 1:05 PM.');
    await input.fill(draft);
    await expect(input).toBeFocused();
    await expect(input).toHaveValue(draft);
    await expect(values).toHaveText(JSON.stringify({ appointment: draft }));

    if (action === 'click') {
      await expect(submit).toHaveAttribute('type', 'submit');
      await submit.click();
    } else {
      await input.press('Enter');
    }

    await expect(
      values,
      `native ${action} reads the canonical time in the submit handler`,
    ).toHaveText(
      JSON.stringify({
        appointment: canonical,
        appointmentCommit: canonical,
        appointmentSubmitted: { appointment: canonical },
      }),
    );
    await expect(input).toHaveValue(canonical);
  });
}

function browserDayPeriodTime(page: Page, locale: string, hour: number) {
  return page.evaluate(
    ({ locale, hour }) => {
      const format = new Intl.DateTimeFormat(locale, {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        numberingSystem: 'latn',
        timeZone: 'UTC',
      });
      return format.format(new Date(Date.UTC(2026, 0, 1, hour, 5)));
    },
    { locale, hour },
  );
}

test('12-hour display submits canonical midnight and noon and preserves an invalid draft', async ({
  page,
}) => {
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ja-JP');
  const example = section(page);
  const form = example.getByTestId('appointment-form');
  const input = form.getByRole('textbox', { name: '予約時刻', exact: true });
  const values = example.getByTestId('appointment-values');

  await expect(input).toHaveValue('13:30');
  await example.getByRole('checkbox', { name: '12時間表示', exact: true }).check();
  await expect(input).toHaveValue('午後1:30');

  for (const [draft, visible, committed] of [
    ['午前１２：００', '午前12:00', '00:00'],
    ['午後１２：００', '午後12:00', '12:00'],
    ['午後１２：６０', '午後１２：６０', null],
  ] as const) {
    await input.fill(draft);
    await input.press('Enter');
    await expect(input).toHaveValue(visible);
    if (committed === null) {
      await expect(input).toHaveAttribute('aria-invalid', 'true');
    } else {
      await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    }
    const submitted = committed ?? draft;
    await expect(values).toHaveText(
      JSON.stringify({
        appointment: submitted,
        appointmentCommit: committed,
        appointmentSubmitted: { appointment: submitted },
      }),
    );
    expect(
      await form.evaluate((element) =>
        new FormData(element as HTMLFormElement).getAll('appointment'),
      ),
    ).toEqual([submitted]);
  }
});

test('Japanese day-period entry commits before native Enter submission', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ja-JP');
  await expect(page.locator('main')).toHaveAttribute('lang', 'ja-JP');
  const form = section(page).getByTestId('appointment-form');
  const input = form.getByRole('textbox', { name: '予約時刻', exact: true });
  const values = section(page).getByTestId('appointment-values');
  const draft = await browserDayPeriodTime(page, 'ja-JP', 13);
  expect(draft).toMatch(/^午後\s*1:05$/u);
  await input.fill(draft);
  await expect(input).toHaveValue(draft);
  await expect(values).toHaveText(JSON.stringify({ appointment: draft }));
  await input.press('Enter');
  await expect(values).toContainText('appointmentSubmitted');
  expect({
    input: await input.inputValue(),
    state: JSON.parse((await values.textContent())!),
    invalid: (await input.getAttribute('aria-invalid')) === 'true',
    error: await form.getByText('有効な時刻を入力してください。', { exact: true }).isVisible(),
  }).toEqual({
    input: '13:05',
    state: {
      appointment: '13:05',
      appointmentCommit: '13:05',
      appointmentSubmitted: { appointment: '13:05' },
    },
    invalid: false,
    error: false,
  });

  const morning = await browserDayPeriodTime(page, 'ja-JP', 1);
  for (const [clock, canonical] of [
    [morning.replace('1:05', '12:00'), '00:00'],
    [draft.replace('1:05', '12:00'), '12:00'],
    ['1:05 PM', '13:05'],
    ['9:05', '09:05'],
  ] as const) {
    await input.fill(clock);
    await input.press('Enter');
    await expect(input).toHaveValue(canonical);
    await expect(values).toHaveText(
      JSON.stringify({
        appointment: canonical,
        appointmentCommit: canonical,
        appointmentSubmitted: { appointment: canonical },
      }),
    );
  }
});

test('full-width Japanese time commits before native Enter submission', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ja-JP');
  const example = section(page);
  const form = example.getByTestId('appointment-form');
  const input = form.getByRole('textbox', { name: '予約時刻', exact: true });
  const values = example.getByTestId('appointment-values');
  const draft = '午後１：０５';

  await input.fill(draft);
  await expect(values).toHaveText(JSON.stringify({ appointment: draft }));
  await input.press('Enter');
  await expect(values).toHaveText(
    JSON.stringify({
      appointment: '13:05',
      appointmentCommit: '13:05',
      appointmentSubmitted: { appointment: '13:05' },
    }),
  );
  await expect(input).toHaveValue('13:05');
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
});

test('full-width 24-hour Reminder time commits with AM/PM disabled', async ({ page }) => {
  const example = section(page);
  const input = example.getByTestId('date-form').getByRole('textbox', { name: 'Reminder time' });
  const values = example.getByTestId('date-values');

  await input.fill('９：０５');
  await input.blur();
  await expect(input).toHaveValue('09:05');
  await expect(values).toHaveText(JSON.stringify({ due: '2026-11-25', at: '09:05' }));
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');

  for (const draft of ['２４：００', '９：５', '９：⓪５']) {
    await input.fill(draft);
    await input.blur();
    await expect(input).toHaveValue(draft);
    await expect(values).toHaveText(JSON.stringify({ due: '2026-11-25', at: draft }));
    await expect(input).toHaveAttribute('aria-invalid', 'true');
  }
});

test('Spanish day-period suffix commits before native Enter submission', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('es-ES');
  const example = section(page);
  const input = example.getByTestId('appointment-form').getByRole('textbox', {
    name: 'Hora de la cita',
    exact: true,
  });
  const draft = await browserDayPeriodTime(page, 'es-ES', 13);
  expect(draft).toMatch(/^1:05\s*p\.\s*m\.$/u);
  await input.fill(draft);
  await input.press('Enter');
  await expect(
    example.getByTestId('appointment-values'),
    'Spanish suffix commit and submission',
  ).toHaveText(
    JSON.stringify({
      appointment: '13:05',
      appointmentCommit: '13:05',
      appointmentSubmitted: { appointment: '13:05' },
    }),
  );
  await expect(input).toHaveValue('13:05');
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
});

test('Japanese day-period order and opt-in are enforced', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ja-JP');
  const example = section(page);
  const appointment = example.getByTestId('appointment-form').getByRole('textbox', {
    name: '予約時刻',
    exact: true,
  });
  for (const draft of ['１：０５午後', '午後１３：０５', '午後１：５', '午 後１：０５']) {
    await appointment.fill(draft);
    await appointment.press('Enter');
    await expect(appointment, 'misplaced or malformed day-period time stays raw').toHaveValue(
      draft,
    );
    await expect(appointment).toHaveAttribute('aria-invalid', 'true');
    await expect(example.getByTestId('appointment-values')).toHaveText(
      JSON.stringify({
        appointment: draft,
        appointmentCommit: null,
        appointmentSubmitted: { appointment: draft },
      }),
    );
  }

  const reminder = example.getByTestId('date-form').getByRole('textbox', {
    name: 'リマインダーの時刻',
    exact: true,
  });
  const draft = '午後１：０５';
  await reminder.fill(draft);
  await reminder.blur();
  await expect(reminder, 'localized day period stays raw when opt-in is off').toHaveValue(draft);
  await expect(reminder).toHaveAttribute('aria-invalid', 'true');
});

test('AM/PM entry keeps bare times and rejects malformed drafts and default suffixes', async ({
  page,
}) => {
  const example = section(page);
  const form = example.getByTestId('appointment-form');
  const input = form.getByRole('textbox', { name: 'Appointment time' });
  const values = example.getByTestId('appointment-values');
  for (const [draft, canonical] of [
    ['  1:05\tpM  ', '13:05'],
    ['7:04am', '07:04'],
    ['１：０５ PM', '13:05'],
    ['9:05', '09:05'],
  ] as const) {
    await input.fill(draft);
    await input.blur();
    await expect(input, `committing ${JSON.stringify(draft)}`).toHaveValue(canonical);
    await expect(values).toHaveText(
      JSON.stringify({ appointment: canonical, appointmentCommit: canonical }),
    );
  }

  for (const draft of [
    '0:15 AM',
    '13:15 PM',
    '12:60 PM',
    '1:05  PM',
    '1:05\u00a0PM',
    '午後１：０５',
    '1:05 ＰＭ',
    '1:05 PM!',
  ]) {
    await input.fill(draft);
    await input.blur();
    await expect(input, `rejecting ${JSON.stringify(draft)}`).toHaveValue(draft);
    await expect(values).toHaveText(
      JSON.stringify({ appointment: draft, appointmentCommit: null }),
    );
  }
  await expect(input).toHaveAccessibleDescription(/Enter a valid time\./);
  await input.press('Enter');
  await expect(values).toHaveText(
    JSON.stringify({
      appointment: '1:05 PM!',
      appointmentCommit: null,
      appointmentSubmitted: { appointment: '1:05 PM!' },
    }),
  );

  const reminder = example.getByTestId('date-form').getByRole('textbox', { name: 'Reminder time' });
  await reminder.fill('12:00 PM');
  await reminder.blur();
  await expect(reminder, 'the default editor keeps a suffixed draft raw').toHaveValue('12:00 PM');
  await expect(reminder).toHaveAttribute('aria-invalid', 'true');
});

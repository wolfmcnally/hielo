import { expect, test } from '@playwright/test';

import { catalog } from '../examples/catalog.mjs';

const CATALOG_NAMES = Object.keys(catalog).sort((a, b) => a.localeCompare(b));
const GALLERY_GROUPS = 8;
const GALLERY_SHARD_SIZE = Math.ceil(CATALOG_NAMES.length / GALLERY_GROUPS);

test('MoveDialog browses a source branch and validates the destination', async ({ page }) => {
  await page.goto('tree/move_dialog.html');
  const example = page.getByRole('region', { name: 'MoveDialog example' });
  const open = example.getByRole('button', { name: 'Move monthly report' });
  const dialog = page.getByRole('dialog', { name: 'Move' });
  const reports = dialog.locator('[role="treeitem"][data-label="Reports"]');
  const archive = dialog.locator('[role="treeitem"][data-label="Archive"]');
  const move = dialog.getByRole('button', { name: 'Move', exact: true });

  await open.click();
  await expect(reports).toHaveAccessibleName('Reports Already here');
  await reports.press('Space');
  await expect(move).toBeDisabled();
  await expect(reports).toHaveCount(1);
  await archive.press('ArrowRight');
  const nested = reports.and(dialog.locator('[aria-level="2"]'));
  await expect(nested).toBeVisible();
  await archive.press('ArrowRight');
  await expect(nested).toBeFocused();
  await nested.press('Space');
  await expect(move).toBeEnabled();
  await move.click();
  await expect(dialog).not.toBeVisible();
  await expect(example.getByText('Moved to Reports', { exact: true })).toBeVisible();

  await open.click();
  await expect(archive).toHaveAttribute('aria-expanded', 'false');
  await expect(nested).toHaveCount(0);
  await expect(move).toBeDisabled();
});

test('MoveDialog preselects a paged destination on each open and waits for confirmation', async ({
  page,
}) => {
  await page.goto('tree/move_dialog.html');
  const example = page.getByRole('region', { name: 'MoveDialog example' });
  await selectVariant(page, example, 'Suggested destination');
  const open = example.getByRole('button', { name: 'Move monthly report' });
  const dialog = page.getByRole('dialog', { name: 'Move' });
  const archive = dialog.locator('[role="treeitem"][data-label="Archive"]');
  const nested = dialog.locator('[role="treeitem"][data-label="Reports"][aria-level="2"]');
  const unrelated = dialog.locator('[role="treeitem"][data-label="Reports"][aria-level="1"]');
  const move = dialog.getByRole('button', { name: 'Move', exact: true });
  const result = example.getByText('Moved to Reports', { exact: true });

  await open.press('Enter');
  await expect(archive).toHaveAttribute('aria-expanded', 'true');
  await expect(nested).toHaveAttribute('aria-selected', 'true');
  await expect(unrelated).toHaveAttribute('aria-expanded', 'false');
  await expect(move).toBeEnabled();
  await expect(result).toHaveCount(0);
  await dialog.getByRole('radio', { name: 'Top level' }).check();
  await expect(nested).toHaveAttribute('aria-selected', 'false');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(open).toBeFocused();
  await expect(result).toHaveCount(0);

  await open.press('Enter');
  await expect(nested).toHaveAttribute('aria-selected', 'true');
  await expect(result).toHaveCount(0);
  await move.click();
  await expect(dialog).toBeHidden();
  await expect(result).toBeVisible();

  await open.press('Enter');
  await expect(nested).toHaveAccessibleName('Reports Already here');
  await expect(nested).toHaveAttribute('aria-selected', 'false');
  await expect(move).toBeDisabled();
});

// Choose a live example's variant from its always-visible buttons, by keyboard as a reader would.
async function selectVariant(page, scope, label) {
  const button = scope
    .getByRole('group', { name: / variants$/ })
    .getByRole('button', { name: label, exact: true });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
}

test('the action examples keep native command and link behavior and expose a loading result', async ({
  page,
}) => {
  await page.goto('foundations/button.html');
  const buttonPanel = page.getByRole('region', { name: 'Button example' });
  await selectVariant(page, buttonPanel, 'Loading');
  const refresh = buttonPanel.getByRole('button', { name: 'Refresh report', exact: true });
  await refresh.press('Enter');
  await expect(refresh).toHaveAttribute('aria-busy', 'true');
  await expect(buttonPanel.getByText('Report refreshed.', { exact: true })).toBeVisible();
  await expect(refresh).toBeFocused();

  await page.goto('foundations/menu.html');
  const menuPanel = page.getByRole('region', { name: 'Menu example' });
  await selectVariant(page, menuPanel, 'Links');
  const menu = menuPanel.getByRole('button', { name: 'Table help', exact: true });
  await menu.press('Enter');
  const guide = menuPanel.getByRole('menuitem', { name: 'ResourceTable guide', exact: true });
  await expect(guide).toHaveAttribute('href', '../table/overview.html');
  await menuPanel
    .getByRole('menuitem', { name: 'Show navigation tip', exact: true })
    .press('Enter');
  await expect(
    menuPanel.getByText('Use the arrow keys to move between rows.', { exact: true }),
  ).toBeVisible();
});

test('scoped icon overrides keep their drawings local and the pin toggle operable', async ({
  page,
}) => {
  const { catalog } = await import('../examples/catalog.mjs');
  await page.goto('foundations/icon_provider.html');
  const panel = page.getByRole('region', { name: 'IconProvider example' });
  await selectVariant(page, panel, 'Scoped overrides');

  const demo = panel.locator('.hielo-demo');
  const status = (label) =>
    demo.locator('.hielo-status').filter({ has: page.getByText(label, { exact: true }) });

  for (const [label, drawing] of [
    ['Daily backup complete', 'M3 8l3 3 7-7'],
    ['Archive verified', 'M3 8l3 3 7-7M3 14h10'],
    ['Deletion awaiting approval', 'M4 3h8M4 13h8M5 3v2l6 6v2M11 3v2l-6 6v2'],
    ['Retention review due', 'M8 1.8l6.5 12H1.5z'],
    ['Export complete', 'M5 8.2l2 2L11 6'],
  ]) {
    const row = status(label);
    await expect(row).toHaveText(label);
    const icon = row.locator('svg[aria-hidden="true"]');
    await expect(icon).toBeVisible();
    await expect(icon.locator('path').first()).toHaveAttribute('d', drawing);
  }

  const toggle = demo.getByRole('button', { name: 'Pin backup report', exact: true });
  const pin = toggle.locator('svg[aria-hidden="true"] path');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(pin).toHaveAttribute('d', 'M5 2h6v2l-1 1v3l2 2v1H4v-1l2-2V5L5 4V2zM8 11v3');
  await expect(pin).not.toHaveAttribute('fill', 'currentColor');
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toBeFocused();
  await expect(pin).toHaveAttribute('fill', 'currentColor');
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(pin).not.toHaveAttribute('fill', 'currentColor');

  expect(await panel.locator('code').textContent()).toBe(
    catalog.IconProvider.variants['Scoped overrides'],
  );
});

test('the option status example recovers its choices without losing the accepted value', async ({
  page,
}) => {
  await page.goto('forms/option_list.html');
  const panel = page.getByRole('region', { name: 'OptionList example' });
  await selectVariant(page, panel, 'Loading and retry');
  await panel.getByRole('button', { name: 'Simulate failed refresh', exact: true }).press('Enter');
  await expect(
    panel.getByText('The region directory could not be loaded.', { exact: true }),
  ).toBeVisible();
  await panel.getByRole('button', { name: 'Retry', exact: true }).press('Enter');
  await expect(panel.getByRole('option', { name: 'US East', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(panel.getByText('Chosen region: US East', { exact: true })).toBeVisible();
});

test('the ResourceTable configurations and mounted sample rows follow the handbook language', async ({
  page,
}) => {
  const { default: localeData } = await import('../examples/locale/generated.json', {
    with: { type: 'json' },
  });
  await page.goto('table/overview.html');
  const panel = page.locator('[data-hielo-example="ResourceTable"]');
  const picker = panel.locator('[data-hielo-language]');
  const variants = panel.locator('[data-hielo-variant]');
  const ids = await variants.evaluateAll((buttons) =>
    buttons.map((button) => button.dataset.hieloVariant),
  );
  expect(ids).toEqual([
    'ResourceTable.Sortable table',
    'ResourceTable.Multiple selection',
    'ResourceTable.Multiple sort keys',
    'ResourceTable.Nested column headings',
    'ResourceTable.Group pages and child pages',
  ]);
  await selectVariant(page, panel, 'Multiple sort keys');
  const originalTable = await panel.getByRole('table').elementHandle();
  const source = await panel.locator('code').textContent();
  for (const { tag, dir } of localeData.choices) {
    await picker.selectOption(tag);
    await expect(panel).toHaveAccessibleName(
      localeData.labels['manual.example'][tag].replace('{component}', 'ResourceTable'),
    );
    await expect(variants).toHaveText(
      ids.map((id) => localeData.labels[`manual.${id}.variant`][tag]),
    );
    await expect(variants.nth(2)).toHaveAttribute('aria-pressed', 'true');
    await expect(panel.locator('.hielo-demo')).toHaveCSS('direction', dir);
    await expect(
      panel.getByRole('rowheader', {
        name: localeData.labels['manual.Tabs.Default.report'][tag],
        exact: true,
      }),
    ).toBeVisible();
  }
  expect(
    await panel.getByRole('table').evaluate((table, earlier) => table === earlier, originalTable),
  ).toBe(true);
  expect(await panel.locator('code').textContent()).toBe(source);
  await expect(page.getByRole('heading', { name: 'ResourceTable', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await picker.selectOption('fr-FR');
  await expect(variants.nth(3)).toHaveText('En-têtes de colonnes imbriqués');
  await variants.nth(3).click();
  await expect(panel.getByRole('rowheader', { name: 'Actif 1', exact: true })).toBeVisible();
  await picker.selectOption('ar-SA');
  await expect(variants.nth(4)).toHaveText('صفحات المجموعات وعناصرها');
  await variants.nth(4).click();
  await expect(panel.getByRole('rowheader', { name: 'التقارير', exact: true })).toBeVisible();
  await panel.getByRole('button', { name: 'التالي', exact: true }).click();
  await expect(panel.getByRole('rowheader', { name: 'الأرشيف', exact: true })).toBeVisible();
  await picker.selectOption('fr-FR');
  await expect(panel.getByRole('rowheader', { name: 'Archives', exact: true })).toBeVisible();
  await expect(variants.nth(4)).toHaveAttribute('aria-pressed', 'true');
});

test('the handbook translates authored field help and updates a mounted recovery state', async ({
  page,
}) => {
  await page.goto('forms/form_field_component.html');
  const fields = page.locator('[data-hielo-example="FormField"]');
  await selectVariant(page, fields, 'Independent controls');
  const currentFolder = await fields
    .getByRole('textbox', { name: 'Archive folder' })
    .elementHandle();
  await fields.locator('[data-hielo-language]').selectOption('fr-FR');
  const folder = fields.getByRole('textbox', { name: 'Dossier d’archivage' });
  await expect(folder).toHaveAccessibleDescription(
    'Emplacement où le rapport planifié est enregistré. Utilisez un nom de dossier sans barre oblique.',
  );
  expect(await folder.evaluate((node, earlier) => node === earlier, currentFolder)).toBe(true);

  await page.goto('forms/option_list.html');
  const options = page.locator('[data-hielo-example="OptionList"]');
  await selectVariant(page, options, 'Loading and retry');
  await options.getByRole('button', { name: 'Simulate failed refresh' }).press('Enter');
  const error = options.getByText('The region directory could not be loaded.', { exact: true });
  await expect(error).toBeVisible();
  const originalError = await error.elementHandle();
  const picker = options.locator('[data-hielo-language]');
  await picker.selectOption('ar-SA');
  const arabicError = options.getByText('تعذّر تحميل دليل المناطق.', { exact: true });
  await expect(arabicError).toBeVisible();
  expect(await arabicError.evaluate((node, earlier) => node === earlier, originalError)).toBe(true);
  await expect(options.locator('.hielo-demo')).toHaveCSS('direction', 'rtl');
  await options.getByRole('button', { name: 'إعادة المحاولة', exact: true }).press('Enter');
  await expect(
    options.getByRole('listbox', { name: 'المناطق المتاحة' }).getByRole('option', {
      name: 'شرق الولايات المتحدة',
      exact: true,
    }),
  ).toHaveAttribute('aria-selected', 'true');

  await page.goto('foundations/icon_provider.html');
  const icons = page.locator('[data-hielo-example="IconProvider"]');
  await selectVariant(page, icons, 'Scoped overrides');
  await icons.locator('[data-hielo-language]').selectOption('fr-FR');
  await expect(icons.getByText('Sauvegarde quotidienne terminée', { exact: true })).toBeVisible();
  const pin = icons.getByRole('button', { name: 'Épingler le rapport de sauvegarde' });
  await pin.press('Space');
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
});

test('the Checkbox gallery entry opens a live keyboard example and copies the selected source', async ({
  context,
  page,
  browserName,
}) => {
  const { catalog } = await import('../examples/catalog.mjs');
  const source = catalog.Checkbox.variants['With description'];
  await page.setViewportSize({ width: 400, height: 400 });
  await page.goto('index.html');
  const gallery = page.locator('.hielo-gallery');
  const galleryLanguage = page.getByRole('combobox', { name: 'Language', exact: true });
  const preview = gallery.locator('[data-hielo-thumbnail="Checkbox"] .hielo-demo');
  await expect(galleryLanguage).toBeVisible();
  await expect(
    preview,
    'the Checkbox thumbnail mounted before changing the gallery language',
  ).toHaveCount(0);
  await galleryLanguage.selectOption('ar-SA');
  const galleryTools = page.locator('.hielo-gallery-tools');
  await expect(galleryTools).toHaveCSS('direction', 'rtl');
  const galleryInset = await galleryTools.locator('select').evaluate((select) => {
    const label = select.closest('label');
    return label.parentElement.getBoundingClientRect().right - label.getBoundingClientRect().right;
  });
  expect(
    Math.abs(galleryInset),
    'the gallery picker sits on the right in Arabic',
  ).toBeLessThanOrEqual(1);
  await expect(preview, 'the Checkbox thumbnail mounted before the deliberate scroll').toHaveCount(
    0,
  );
  const thumbnail = preview
    .locator('.hielo-checkbox')
    .filter({ hasText: 'أرسل إليّ إشعارًا بالتغييرات' });
  await gallery.getByRole('link', { name: 'Checkbox', exact: true }).scrollIntoViewIfNeeded();
  await expect(thumbnail, 'the lazy thumbnail did not receive the current language').toBeVisible();
  await expect(thumbnail.locator('xpath=ancestor::div[@lang][1]')).toHaveCSS('direction', 'rtl');
  await gallery.getByRole('link', { name: 'Checkbox', exact: true }).click();
  const panel = page.locator('[data-hielo-example="Checkbox"]');
  const demo = panel.locator('.hielo-demo');
  const selector = panel.getByRole('combobox');
  await expect(selector).toHaveAccessibleName('Language');
  await expect(demo).toHaveAttribute('lang', 'en-US');
  const checkbox = panel.getByRole('checkbox', { name: 'Email me about changes' });
  await checkbox.focus();
  await page.keyboard.press('Space');
  await expect(checkbox).toBeChecked();
  expect(await panel.locator('code').textContent()).toBe(source);
  const before = await checkbox.elementHandle();
  const variant = panel.locator('[data-hielo-variant="Checkbox.With description"]');
  await selector.selectOption('ar-SA');
  await expect(selector).toHaveAccessibleName('اللغة');
  await expect(selector.locator('..')).toHaveAttribute('lang', 'ar-SA');
  await expect(demo).toHaveAttribute('lang', 'ar-SA');
  await expect(demo).toHaveCSS('direction', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(variant).toHaveText('مع وصف');
  await expect(variant).toHaveAttribute('aria-pressed', 'true');
  const translated = panel.getByRole('checkbox', { name: 'أرسل إليّ إشعارًا بالتغييرات' });
  await expect(
    translated,
    'the mounted checkbox did not receive its translated label',
  ).toBeVisible();
  await expect(translated).toHaveAccessibleDescription('مرة واحدة يوميًا على الأكثر.');
  expect(
    await translated.evaluate((node, earlier) => node === earlier, before),
    'a locale-only change replaced the mounted checkbox',
  ).toBe(true);
  await expect(translated).toBeChecked();
  expect(
    await panel.locator('code').textContent(),
    'a locale-only change rewrote the copied source',
  ).toBe(source);
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await panel.getByRole('button', { name: 'انسخ مصدر Svelte' }).click();
    await expect(panel.getByRole('status')).toHaveText('تم النسخ');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(source);
  }
  await selector.selectOption('en-US');
  await expect(checkbox).toBeChecked();
  const accessibleNames = {
    'en-US': 'Email me about changes',
    'es-ES': 'Avísame de los cambios por correo',
    'de-DE': 'Änderungen per E-Mail melden',
    'fr-FR': 'Recevoir les changements par e-mail',
    'ru-RU': 'Сообщать об изменениях по почте',
    'hi-IN': 'बदलावों की सूचना ईमेल से दें',
    'ko-KR': '변경 사항을 이메일로 받기',
    'th-TH': 'แจ้งการเปลี่ยนแปลงทางอีเมล',
    'ja-JP': '変更をメールで受け取る',
    'zh-CN': '通过邮件通知我有变更',
    'he-IL': 'שלחו לי הודעות על שינויים בדוא״ל',
    'ar-SA': 'أرسل إليّ إشعارًا بالتغييرات',
  };
  await expect(selector.locator('option')).toHaveCount(Object.keys(accessibleNames).length);
  for (const [tag, name] of Object.entries(accessibleNames)) {
    await selector.selectOption(tag);
    await expect(demo).toHaveAttribute('lang', tag);
    await expect(demo).toHaveCSS('direction', tag === 'ar-SA' || tag === 'he-IL' ? 'rtl' : 'ltr');
    await expect(
      demo.getByRole('checkbox', { name, exact: true }),
      `the live manual rendered ${tag}`,
    ).toBeChecked();
    expect(await panel.locator('code').textContent()).toBe(source);
  }
  console.log(`Localized manual choices observed: ${Object.keys(accessibleNames).join(', ')}`);
  await selector.selectOption('en-US');
  await selectVariant(page, panel, 'Mixed');
  const mixed = panel.getByRole('checkbox', { name: 'Select all resources' });
  await expect(mixed).toBeChecked({ indeterminate: true });
  await expect(panel.locator('code')).toContainText('bind:indeterminate');
  await mixed.focus();
  await page.keyboard.press('Space');
  await expect(mixed).toBeChecked();
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await panel.getByRole('button', { name: 'Copy Svelte source' }).click();
    await expect(panel.getByRole('status')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await panel.locator('code').textContent(),
    );
  }
});

test('plain HTTP copies and pastes the exact source for each selected variant', async ({
  page,
  baseURL,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Headless clipboard paste is exercised in Chromium.');
  // Serve only the built book through Playwright at an origin Chromium treats as insecure.
  const origin = 'http://hielo.test';
  await page.route(`${origin}/**`, async (route) => {
    const { pathname, search } = new URL(route.request().url());
    const response = await page.request.get(new URL(pathname + search, baseURL).href);
    await route.fulfill({ response });
  });
  await page.goto(`${origin}/index.html`);
  await page.locator('.hielo-gallery').getByRole('link', { name: 'Checkbox', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Checkbox example' });
  await expect(panel.getByRole('button', { name: 'Copy Svelte source' })).toBeVisible();
  expect(await page.evaluate(() => window.isSecureContext)).toBe(false);

  await page.evaluate(() => {
    const scratch = document.createElement('textarea');
    scratch.setAttribute('aria-label', 'Clipboard scratch field');
    document.querySelector('main').prepend(scratch);
  });
  const scratch = page.getByRole('textbox', { name: 'Clipboard scratch field' });
  const sources = [];
  for (const label of ['With description', 'Mixed']) {
    await selectVariant(page, panel, label);
    const source = await panel.locator('code').textContent();
    sources.push(source);
    await panel.getByRole('button', { name: 'Copy Svelte source' }).click();
    await expect(panel.getByRole('status')).toHaveText('Copied');
    await scratch.fill('');
    await scratch.press('ControlOrMeta+v');
    await expect(scratch).toHaveValue(source);
  }
  expect(sources[0]).not.toBe(sources[1]);
});

test('DateInput examples show invalid dates and months and recover on commit', async ({
  context,
  page,
  browserName,
}) => {
  const { catalog } = await import('../examples/catalog.mjs');
  await page.goto('forms/date_input.html');
  const panel = page.locator('[data-hielo-example="DateInput"]');
  const demo = panel.locator('.hielo-demo');
  const language = panel.getByRole('combobox');
  const input = demo.getByRole('textbox');
  for (const [variant, label, invalid, valid, canonical, error, translated] of [
    [
      'Day',
      'Start date',
      '2026-02-30',
      '2026-2-9',
      '2026-02-09',
      'Enter a real date, such as 2026-11-25',
      '2026-11-25 のように有効な日付を入力してください',
    ],
    [
      'Month',
      'Billing month',
      '2026-13',
      '2026-3',
      '2026-03',
      'Enter a month, such as 2026-11',
      '2026-11 のように月を入力してください',
    ],
  ]) {
    await selectVariant(page, panel, variant);
    await expect(input).toHaveAccessibleName(label);
    await input.fill(invalid);
    await input.blur();
    await expect(input, `${variant} reports an invalid commit`).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await expect(input).toHaveValue(invalid);
    await expect(demo.getByText(error, { exact: true })).toBeVisible();
    await expect(input).toHaveAccessibleDescription(`Error ${error}`);

    await language.selectOption('ja-JP');
    await expect(demo.getByText(translated, { exact: true })).toBeVisible();
    await expect(input).toHaveAccessibleDescription(`エラー ${translated}`);
    await expect(input).toHaveValue(invalid);
    await language.selectOption('en-US');

    const source = catalog.DateInput.variants[variant];
    await expect.poll(() => panel.locator('pre code').textContent()).toBe(source);
    if (browserName === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await panel.getByRole('button', { name: 'Copy Svelte source' }).click();
      await expect(panel.getByRole('status')).toHaveText('Copied');
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(source);
    }

    await input.fill(valid);
    await input.blur();
    await expect(input).toHaveValue(canonical);
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    await expect(demo.getByText(error, { exact: true })).toBeHidden();
    await input.fill(invalid);
    await input.blur();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await input.fill('');
    await input.blur();
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    await expect(demo.getByText(error, { exact: true })).toBeHidden();
  }
});

test('the default TimeInput example reports invalid time and recovers on Tab', async ({
  context,
  page,
  browserName,
}) => {
  const { catalog } = await import('../examples/catalog.mjs');
  await page.goto('forms/time_input.html');
  const panel = page.locator('[data-hielo-example="TimeInput"]');
  const demo = panel.locator('.hielo-demo');
  const input = demo.getByRole('textbox', { name: 'Start time' });
  const error = demo.getByText('Enter a valid time.', { exact: true });
  const language = panel.getByRole('combobox');

  await input.fill('24:00');
  await input.press('Tab');
  await expect(input, 'Default reports an invalid time commit').toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(input).toHaveValue('24:00');
  await expect(error).toBeVisible();
  await expect(input).toHaveAccessibleDescription(/Enter a valid time\./);
  await expect(demo.getByText('HH:MM, 24-hour', { exact: true })).toBeVisible();

  await language.selectOption('ja-JP');
  await expect(demo.getByText('有効な時刻を入力してください。', { exact: true })).toBeVisible();
  await expect(demo.getByText('HH:MM（24時間形式）', { exact: true })).toBeVisible();
  await language.selectOption('en-US');

  await input.fill('9:05');
  await input.press('Tab');
  await expect(input).toHaveValue('09:05');
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  await expect(error).toBeHidden();

  const source = catalog.TimeInput.variants.Default;
  await expect.poll(() => panel.locator('pre code').textContent()).toBe(source);
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await panel.getByRole('button', { name: 'Copy Svelte source' }).click();
    await expect(panel.getByRole('status')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(source);
  }
});

test('a numeric Input uses native stepping and preserves the bound string', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('forms/input.html');
  const panel = page.getByRole('region', { name: 'Input example' });
  const preview = panel.locator('.hielo-demo');
  await selectVariant(page, panel, 'With prefix and suffix');
  const { catalog } = await import('../examples/catalog.mjs');
  await expect
    .poll(() => panel.locator('pre code').textContent())
    .toBe(catalog.Input.variants['With prefix and suffix']);

  const input = preview.getByRole('spinbutton', { name: 'Monthly budget' });
  const prefix = preview.getByText('$', { exact: true });
  const suffix = preview.getByText('/ month', { exact: true });
  const clear = preview.getByRole('button', { name: 'Clear budget' });
  const submit = preview.getByRole('button', { name: 'Submit' });
  const reset = preview.getByRole('button', { name: 'Reset' });
  const result = preview.getByText(/^Submitted value:/);
  await expect(
    input,
    'adorned input retains its accessible description',
  ).toHaveAccessibleDescription('Enter an amount in US dollars per month.');
  const [pane, ...row] = await Promise.all(
    [preview, prefix, input, suffix, clear].map((locator) => locator.boundingBox()),
  );
  const fitsInOrder = row.every((box, index) => {
    const previous = row[index - 1];
    return (
      box &&
      pane &&
      box.x >= pane.x &&
      box.x + box.width <= pane.x + pane.width &&
      (!previous || previous.x + previous.width <= box.x)
    );
  });
  expect(fitsInOrder, 'prefix, input, suffix and Clear fit in order in the narrow preview').toBe(
    true,
  );

  await preview.locator('label', { hasText: 'Monthly budget' }).click();
  await expect(input, 'clicking the field label focuses the adorned input').toBeFocused();
  await expect
    .poll(() => input.evaluate((element) => [element.inputMode, element.step]))
    .toEqual(['decimal', '0.25']);
  await input.press('ArrowUp');
  await expect(input).toHaveValue('25.25');

  await input.fill('');
  await input.press('Minus');
  await input.press('4');
  await expect(input, 'an incomplete minus sign survives the first input event').toHaveValue('-4');

  await input.fill('257.10');
  expect(await input.evaluate((element) => element.validity.stepMismatch)).toBe(true);
  await input.evaluate((element) => {
    const observed = { log: [], invalid: 0, submissions: [] };
    window.inputDemo = observed;
    for (const type of ['input', 'change']) {
      element.form.addEventListener(type, () => observed.log.push(`${type}:${element.value}`));
    }
    element.addEventListener('invalid', () => (observed.invalid += 1));
    element.form.addEventListener('submit', () => {
      observed.submissions.push([...new FormData(element.form).entries()]);
    });
  });

  await clear.click();
  const beforeBlur = await page.evaluate(() => window.inputDemo);
  expect(
    beforeBlur.log,
    'Clear reports the empty input and change immediately before blur',
  ).toEqual(['input:', 'change:']);
  await expect(input, 'Clear returns focus to the adorned input').toBeFocused();
  await submit.focus();
  expect(
    await page.evaluate(() => window.inputDemo.log),
    'leaving the cleared input appends no events',
  ).toEqual(beforeBlur.log);
  expect(beforeBlur.submissions, 'Clear leaves the form unsubmitted').toEqual([]);
  await page.keyboard.press('Enter');
  expect(
    {
      invalid: await page.evaluate(() => window.inputDemo.invalid),
      result: await result.textContent(),
    },
    'blank submit fires native invalid and leaves the result unchanged',
  ).toEqual({ invalid: 1, result: 'Submitted value: none' });

  await input.fill('42.50');
  await expect(input).toHaveValue('42.50');
  await submit.focus();
  await page.keyboard.press('Enter');
  expect(
    {
      submissions: await page.evaluate(() => window.inputDemo.submissions),
      result: await result.textContent(),
    },
    'FormData and the bound value preserve decimal text',
  ).toEqual({ submissions: [[['budget', '42.50']]], result: 'Submitted value: 42.50' });

  await clear.click();
  await expect(input).toHaveValue('');
  await expect(clear).toHaveCount(0);
  await reset.focus();
  await page.keyboard.press('Enter');
  await expect
    .poll(async () => ({ value: await input.inputValue(), clear: await clear.isVisible() }), {
      message: 'native reset restores the initial adorned value and Clear',
    })
    .toEqual({ value: '25', clear: true });
  await submit.focus();
  await page.keyboard.press('Enter');
  await expect(result).toHaveText('Submitted value: 25');

  await input.evaluate((element) => {
    element.readOnly = true;
  });
  expect(
    { suffix: await suffix.isVisible(), clear: await clear.isVisible() },
    'read-only adorned input keeps its suffix and hides Clear',
  ).toEqual({ suffix: true, clear: false });
  await input.evaluate((element) => {
    element.hidden = true;
  });
  expect(
    [await prefix.isVisible(), await suffix.isVisible()],
    'hidden native input hides both adornments',
  ).toEqual([false, false]);
});

test('the gallery lists every public component with a live thumbnail and unique reference link', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('index.html');
  const cards = page.locator('.hielo-gallery > article');
  await expect(cards.getByRole('link')).toHaveText(CATALOG_NAMES);
  const destinations = await cards
    .getByRole('link')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(new Set(destinations).size).toBe(CATALOG_NAMES.length);

  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded();
    const name = await card.getByRole('link').textContent();
    await expect(
      card.locator('.hielo-thumbnail .hielo-demo > *').first(),
      `Thumbnail for ${name}. Browser errors: ${errors.join('; ')}`,
    ).toBeAttached();
  }
  expect(errors).toEqual([]);
});

for (let group = 0; group < GALLERY_GROUPS; group += 1) {
  const groupNames = CATALOG_NAMES.slice(
    group * GALLERY_SHARD_SIZE,
    (group + 1) * GALLERY_SHARD_SIZE,
  );
  test(`live reference pages and variants work (group ${group + 1} of ${GALLERY_GROUPS})`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('index.html');
    const destinations = new Map(
      await page
        .locator('.hielo-gallery > article')
        .getByRole('link')
        .evaluateAll((links) =>
          links.map((link) => [link.textContent?.trim() ?? '', link.getAttribute('href')]),
        ),
    );

    for (const name of groupNames) {
      const href = destinations.get(name);
      expect(href, `Missing gallery link for ${name}`).toBeTruthy();
      expect((await page.goto(href)).ok(), name).toBe(true);
      const panel = page.getByRole('region', { name: `${name} example` });
      await expect(page.locator('main > h1:first-child')).toHaveText(name);
      await expect(page.locator('main > h1:first-child + p')).not.toBeEmpty();
      await expect(page.locator('main > h1:first-child + p + .hielo-example')).toHaveAttribute(
        'data-hielo-example',
        name,
      );
      await expect(panel.locator('.hielo-demo > *').first()).toBeAttached();
      await expect(panel.locator('code')).toContainText(name);
      for (const [variant, source] of Object.entries(catalog[name].variants).slice(1)) {
        await selectVariant(page, panel, variant);
        await expect.poll(() => panel.locator('code').textContent()).toBe(source);
        await expect(
          panel.locator('.hielo-demo > *').first(),
          `${name} variant ${variant}. Browser errors: ${errors.join('; ')}`,
        ).toBeAttached();
        if (variant === 'Window of a larger set') {
          const table = panel.getByRole('table', { name: 'Reports', exact: true });
          await expect(table).toHaveAttribute('aria-rowcount', '201');
          await expect(table.locator('tbody tr').first()).toHaveAttribute('aria-rowindex', '42');
          const columns = async (row) =>
            Promise.all(
              (await row.locator('th, td').all()).map(async (cell) => ({
                name: await cell.innerText(),
                index: await cell.getAttribute('aria-colindex'),
              })),
            );
          await expect
            .poll(
              async () => ({
                count: await table.getAttribute('aria-colcount'),
                head: await columns(table.locator('thead tr')),
                body: await columns(table.locator('tbody tr').first()),
              }),
              'Reports window rendered Name and Status column positions',
            )
            .toEqual({
              count: '5',
              head: [
                { name: 'Name', index: '1' },
                { name: 'Status', index: '5' },
              ],
              body: [
                { name: 'Report 41', index: '1' },
                { name: 'Ready', index: '5' },
              ],
            });
        }
      }
    }
    expect(errors).toEqual([]);
  });
}

test('the manual lays out the gallery and example panes at desktop and phone widths', async ({
  page,
}) => {
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('index.html');
    const cards = page.locator('.hielo-card');
    const first = await cards.nth(0).boundingBox();
    const second = await cards.nth(1).boundingBox();
    expect(first.y === second.y).toBe(width === 1280);
    if (process.env.HIELO_DOCS_SCREENSHOTS && width === 1280) {
      await page.screenshot({ path: `${process.env.HIELO_DOCS_SCREENSHOTS}/gallery.png` });
    }
    await page.goto('foundations/checkbox.html');
    const panes = page.locator('.hielo-example-panes');
    const source = await panes.locator(':scope > div').nth(1).boundingBox();
    expect(source.x + source.width).toBeLessThanOrEqual(width);
    await expect(page.evaluate(() => document.documentElement.scrollWidth)).resolves.toBe(width);
    if (process.env.HIELO_DOCS_SCREENSHOTS && width !== 320) {
      await page.screenshot({
        path: `${process.env.HIELO_DOCS_SCREENSHOTS}/checkbox-${width}.png`,
      });
    }
  }
});

test('a Dialog preview opens by keyboard and returns focus on Escape', async ({ page }) => {
  await page.goto('foundations/dialog.html');
  const panel = page.getByRole('region', { name: 'Dialog example' });
  const trigger = panel.getByRole('button', { name: 'Archive report' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(panel.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel.getByRole('dialog')).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('a busy Dialog preview refuses Escape until the upload finishes', async ({ page }) => {
  await page.goto('foundations/dialog.html');
  const panel = page.getByRole('region', { name: 'Dialog example' });
  await selectVariant(page, panel, 'Busy');
  const trigger = panel.getByRole('button', { name: 'Upload logs' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = panel.getByRole('dialog', { name: 'Upload logs' });
  await dialog.getByRole('button', { name: 'Start upload' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: 'Finish upload' })).toBeFocused();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  await expect(dialog, 'the busy gallery dialog closed on Escape').toBeVisible();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: 'Start upload' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(panel.locator('code')).toContainText('dismissDisabledReason');
});

test('previews follow the manual theme from first paint through system and menu changes', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    const firstFrame = new MutationObserver(() => {
      const checkbox = document.querySelector('.hielo-demo .hielo-checkbox');
      if (!checkbox) return;
      firstFrame.disconnect();
      requestAnimationFrame(() => {
        document.documentElement.dataset.firstPreviewColor = getComputedStyle(checkbox).color;
      });
    });
    firstFrame.observe(document, { childList: true, subtree: true });
  });
  await page.goto('foundations/checkbox.html');
  const panel = page.getByRole('region', { name: 'Checkbox example' });
  const preview = panel.locator('.hielo-preview');
  const checkbox = panel.locator('.hielo-checkbox');
  const light = 'rgb(14, 26, 39)';
  const dark = 'rgb(231, 238, 245)';
  await expect(page.locator('html')).toHaveAttribute('data-first-preview-color', dark);
  await expect(checkbox).toHaveCSS('color', dark);

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(checkbox).toHaveCSS('color', light);
  await expect(preview).toHaveCSS('background-color', 'rgb(244, 247, 250)');

  await page.getByRole('button', { name: 'Change theme' }).click();
  await page.getByRole('menuitem', { name: 'Light', exact: true }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(checkbox).toHaveCSS('color', light);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-first-preview-color', light);

  await page.getByRole('button', { name: 'Change theme' }).click();
  await page.getByRole('menuitem', { name: 'Coal', exact: true }).click();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(checkbox).toHaveCSS('color', dark);
  await expect(preview).toHaveCSS('background-color', 'rgb(14, 22, 32)');

  await selectVariant(page, panel, 'Mixed');
  const mixed = panel.getByRole('checkbox', { name: 'Select all resources' });
  await expect(mixed).toBeChecked({ indeterminate: true });
  await mixed.press('Space');
  await expect(mixed).toBeChecked();
  await expect(checkbox).toHaveCSS('color', dark);

  await page.goto('foundations/dialog.html');
  await page.getByRole('button', { name: 'Archive report' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveCSS('background-color', 'rgb(29, 42, 56)');
  await page.keyboard.press('Escape');
  await page.goto('index.html');
  const thumbnail = page.locator('[data-hielo-thumbnail="Alert"]');
  await expect(thumbnail).toHaveCSS('background-color', 'rgb(14, 22, 32)');
});

test('an Autosuggest gallery footer handles Escape before the handbook shortcuts', async ({
  page,
  browserName,
}) => {
  await page.goto('forms/autosuggest.html');
  const panel = page.locator('[data-hielo-example="Autosuggest"]');
  await selectVariant(page, panel, 'Large option list');
  const input = panel.getByRole('combobox', { name: 'Build agent', exact: true });
  const refresh = panel.getByRole('button', { name: 'Refresh agent directory', exact: true });
  const registered = panel.getByRole('option', { name: 'Build agent', exact: true });
  await input.fill('agent');
  await expect(registered).toHaveCount(0);
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(refresh).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(registered).toHaveAttribute('data-value', 'agent');
  await page.keyboard.press('Escape');
  await expect(
    input,
    'Escape returns to the combobox through the nested popup handler',
  ).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).toHaveValue('agent');

  await page.evaluate(() => {
    document.addEventListener('keydown', (event) => {
      if (event.key === 'x') document.body.dataset.demoKeyReachedBook = 'true';
    });
  });
  await page.keyboard.press('End');
  await page.keyboard.press('x');
  await expect(input).toHaveValue('agentx');
  await expect(page.locator('body')).not.toHaveAttribute('data-demo-key-reached-book');
});

test('a Menu preview changes a checkbox item in place and commits a radio item', async ({
  page,
}) => {
  await page.goto('foundations/menu.html');
  const panel = page.getByRole('region', { name: 'Menu example' });
  await selectVariant(page, panel, 'Checkbox and radio items');
  const trigger = panel.getByRole('button', { name: 'View' });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  const wrap = page.getByRole('menuitemcheckbox', { name: 'Wrap lines' });
  await expect(wrap, 'gallery checkbox item present').toBeVisible();
  await expect(page.getByRole('menu', { name: 'View' }).getByRole('separator')).toHaveCount(2);
  await page.keyboard.press('ArrowDown');
  await expect(wrap).toBeFocused();
  await page.keyboard.press('Space');
  await expect(wrap, 'gallery checkbox toggled in place').toHaveAttribute('aria-checked', 'false');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('menuitemradio', { name: 'Small' }).focus();
  await page.keyboard.press('Enter');
  await expect(trigger, 'gallery radio committed and closed').toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(trigger).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitemradio', { name: 'Small' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(panel.locator('code')).toContainText("kind: 'checkbox'");
});

test('a Menu preview shows icons, swatches and shortcuts outside item names and typeahead', async ({
  page,
}) => {
  await page.goto('foundations/menu.html');
  const panel = page.getByRole('region', { name: 'Menu example' });
  await selectVariant(page, panel, 'Icons, swatches and shortcuts');
  const trigger = panel.getByRole('button', { name: 'Edit', exact: true });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  const menu = page.getByRole('menu', { name: 'Edit' });
  const paste = menu.getByRole('menuitem', { name: 'Paste', exact: true });
  await expect(
    menu.getByRole('menuitem', { name: 'Undo', exact: true }),
    'shortcut outside the name',
  ).toBeFocused();
  await expect(paste, 'shortcut describes the item').toHaveAccessibleDescription('Ctrl+V');
  await page.keyboard.press('ArrowDown');
  await expect(paste, 'arrow reaches the decorated item').toBeFocused();
  await page.keyboard.press('c');
  await expect(paste, 'a typed character matched a gallery shortcut').toBeFocused();
  const green = menu.getByRole('menuitemradio', { name: 'Green', exact: true });
  await green.focus();
  await page.keyboard.press('Enter');
  await expect(trigger, 'gallery swatch radio committed and closed').toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await page.keyboard.press('ArrowDown');
  await expect(green, 'the committed colour shows checked').toHaveAttribute('aria-checked', 'true');
  await expect(
    menu.getByRole('menuitemradio', { name: 'Red', exact: true }),
    'the other colour unchecked',
  ).toHaveAttribute('aria-checked', 'false');
  await expect(panel.locator('code')).toContainText("shortcut: 'Ctrl+V'");
});

test('a ResourceTree preview acts on the whole selection from its selection menu', async ({
  page,
}) => {
  await page.goto('tree/overview.html');
  const panel = page.getByRole('region', { name: 'ResourceTree example' });
  await selectVariant(page, panel, 'Actions on the selection');
  const item = (name) => panel.locator(`[role="treeitem"][data-label="${name}"]`);
  await item('Reports').click();
  await item('Archive').click();
  const trigger = panel.getByRole('button', { name: 'Actions for 2 selected', exact: true });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await page
    .getByRole('menu', { name: 'Actions for 2 selected' })
    .getByRole('menuitem', { name: 'Share', exact: true })
    .click();
  await expect(
    panel.locator('p[aria-live]'),
    'The gallery selection menu must act on the selection',
  ).toHaveText('share: Reports, Archive');
  await expect(panel.locator('code')).toContainText("placement: 'row'");
});

test('a ResourceTree preview creates a folder in place under the focused item', async ({
  page,
}) => {
  await page.goto('tree/overview.html');
  const panel = page.getByRole('region', { name: 'ResourceTree example' });
  await selectVariant(page, panel, 'Inline create');
  const item = (name) => panel.locator(`[role="treeitem"][data-label="${name}"]`);
  await item('Archive').focus();
  await panel.getByRole('button', { name: 'New folder', exact: true }).click();
  const field = panel.getByRole('textbox', { name: 'New item in Archive', exact: true });
  await expect(
    field,
    'The gallery create must open its field under the focused item',
  ).toBeFocused();
  await field.fill('2026');
  await page.keyboard.press('Enter');
  await expect(
    item('2026'),
    'The gallery create must show the new item under its parent',
  ).toHaveAttribute('aria-level', '2');
  await expect(item('2026'), 'The gallery create must focus the new item').toBeFocused();
  await expect(
    panel.locator('.hielo-tree [aria-live="polite"]'),
    'The gallery create must announce its outcome',
  ).toContainText('Created 2026');
  await expect(panel.locator('code')).toContainText('startCreate()');
});

test('a Menu preview names icon and swatch triggers by their labels and shows the chosen ink', async ({
  page,
}) => {
  await page.goto('foundations/menu.html');
  const panel = page.getByRole('region', { name: 'Menu example' });
  await selectVariant(page, panel, 'Icon and swatch triggers');
  await expect(
    panel.getByRole('button', { name: 'Pen tools', exact: true }),
    'gallery icon trigger named by its label',
  ).toHaveText('');
  const ink = panel.getByRole('button', { name: 'Ink colour, Black', exact: true });
  await ink.focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('menu', { name: 'Ink colour, Black', exact: true }),
    'gallery swatch menu named by the trigger',
  ).toBeVisible();
  await page.getByRole('menuitemradio', { name: 'Blue', exact: true }).focus();
  await page.keyboard.press('Enter');
  const blue = panel.getByRole('button', { name: 'Ink colour, Blue', exact: true });
  await expect(blue, 'gallery swatch trigger renamed and focused').toBeFocused();
  await expect(blue.locator('.hielo-menu__swatch'), 'gallery swatch follows the ink').toHaveCSS(
    'background-color',
    'rgb(9, 105, 218)',
  );
  await expect(panel.locator('code')).toContainText('swatch={ink.colour}');
});

test('a SegmentedControl preview names icon-only segments and arrows select among them', async ({
  page,
}) => {
  await page.goto('foundations/segmented_control.html');
  const panel = page.getByRole('region', { name: 'SegmentedControl example' });
  await selectVariant(page, panel, 'Icon segments');
  const group = panel.getByRole('radiogroup', { name: 'Text alignment', exact: true });
  const start = group.getByRole('radio', { name: 'Align start', exact: true });
  const center = group.getByRole('radio', { name: 'Align center', exact: true });
  await expect(start, 'gallery icon-only segment named and selected').toHaveAttribute(
    'aria-checked',
    'true',
  );
  await start.focus();
  await page.keyboard.press('ArrowRight');
  await expect(center, 'gallery arrow selects the next icon segment').toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(center).toBeFocused();
  await expect(panel.getByTestId('segmented-align')).toHaveText('center');
  await expect(group.getByRole('radio', { name: 'Justify', exact: true })).toHaveAccessibleName(
    'Justify',
  );
  const { catalog } = await import('../examples/catalog.mjs');
  await expect
    .poll(() => panel.locator('code').textContent())
    .toBe(catalog.SegmentedControl.variants['Icon segments']);
});

test('a Tabs preview keeps its actions outside the tab list and operates them', async ({
  page,
}) => {
  await page.goto('navigation/tabs.html');
  const panel = page.getByRole('region', { name: 'Tabs example' });
  await selectVariant(page, panel, 'With actions');
  const overview = panel.getByRole('tab', { name: 'Overview' });
  const activity = panel.getByRole('tab', { name: 'Activity' });
  const refresh = panel.getByRole('button', { name: 'Refresh' });
  await expect(
    panel.getByRole('tablist').getByRole('button'),
    'tabs action stayed outside the tablist',
  ).toHaveCount(0);
  await overview.focus();
  await page.keyboard.press('ArrowRight');
  await expect(activity).toBeFocused();
  await expect(activity).toHaveAttribute('aria-selected', 'true');
  // The arrows wrap within the tabs and never reach the action.
  await page.keyboard.press('ArrowRight');
  await expect(overview, 'tabs arrow wrapped to the first tab').toBeFocused();
  await expect(overview).toHaveAttribute('aria-selected', 'true');
  await activity.click();
  await expect(activity).toHaveAttribute('aria-selected', 'true');
  // macOS WebKit does not focus a button on click, so focus it first.
  await refresh.focus();
  await refresh.click();
  await expect(panel.getByRole('tabpanel'), 'tabs action updated the panel').toHaveText(
    'Refreshed 1 time.',
  );
});

test('a Tabs preview removes panel padding and keeps manual keyboard activation', async ({
  page,
}) => {
  await page.goto('navigation/tabs.html');
  const example = page.getByRole('region', { name: 'Tabs example' });
  const demo = example.locator('.hielo-demo');
  const shown = demo.locator('[role="tabpanel"]:not([hidden])');

  await selectVariant(page, example, 'Default');
  const defaultSpacing = await shown.evaluate((panel) => {
    const probe = document.createElement('div');
    probe.style.paddingBlock = 'var(--hielo-space-3)';
    panel.append(probe);
    const token = getComputedStyle(probe).paddingBlockStart;
    probe.remove();
    const { paddingBlockStart, paddingBlockEnd } = getComputedStyle(panel);
    return { start: paddingBlockStart, end: paddingBlockEnd, token };
  });
  const { token, ...defaultEdges } = defaultSpacing;
  expect(
    { ...defaultEdges, hasSpacingToken: parseFloat(token) > 0 },
    'default tab panels need nonzero token block padding',
  ).toEqual({ start: token, end: token, hasSpacingToken: true });

  await selectVariant(page, example, 'Without panel padding');
  const blockEdges = () =>
    shown.evaluate((panel) => {
      const { paddingBlockStart, paddingBlockEnd } = getComputedStyle(panel);
      return [paddingBlockStart, paddingBlockEnd];
    });
  const initialEdges = await blockEdges();
  const links = () =>
    demo.evaluate((element) => {
      const tabs = [...element.querySelectorAll('[role="tab"]')];
      return [...element.querySelectorAll('[role="tabpanel"]')].map((panel, index) => {
        const tab = tabs[index];
        return {
          ids: [tab.id, panel.id],
          controls: document.getElementById(tab.getAttribute('aria-controls')) === panel,
          labelled: document.getElementById(panel.getAttribute('aria-labelledby')) === tab,
          tabIndex: panel.tabIndex,
        };
      });
    });
  const [overviewLink, activityLink] = await links();
  const state = () =>
    demo.evaluate((element) => ({
      focused: document.activeElement?.textContent.trim(),
      selected: [...element.querySelectorAll('[role="tab"][aria-selected="true"]')].map((tab) =>
        tab.textContent.trim(),
      ),
      shown: [...element.querySelectorAll('[role="tabpanel"]:not([hidden])')].map((panel) =>
        panel.textContent.trim(),
      ),
    }));

  await example.getByRole('tab', { name: 'Overview' }).focus();
  await page.keyboard.press('ArrowRight');
  expect(await state(), 'ArrowRight moves focus without selecting the unpadded tab').toEqual({
    focused: 'Activity',
    selected: ['Overview'],
    shown: ['Published reports appear here.'],
  });

  await page.keyboard.press('Enter');
  expect(await state(), 'Enter selects and displays the focused unpadded tab').toEqual({
    focused: 'Activity',
    selected: ['Activity'],
    shown: ['No recent activity.'],
  });

  const expectedLinks = [overviewLink, activityLink].map(({ ids }) => ({
    ids,
    controls: true,
    labelled: true,
    tabIndex: 0,
  }));
  expect(
    [[overviewLink, activityLink], await links()],
    'unpadded tabs and panels keep their IDs, links and panel tab stops',
  ).toEqual([expectedLinks, expectedLinks]);

  expect(
    [initialEdges, await blockEdges()],
    'both unpadded tab panels need zero logical block edges',
  ).toEqual([
    ['0px', '0px'],
    ['0px', '0px'],
  ]);
});

test('a grouped KeyValuePairs preview names its list and stacks the group in one column', async ({
  page,
}) => {
  await page.goto('navigation/key_value_pairs.html');
  const panel = page.getByRole('region', { name: 'KeyValuePairs example', exact: true });
  await selectVariant(page, panel, 'Grouped');
  const list = panel.getByRole('group', { name: 'Station configuration', exact: true });
  await expect(list, 'the preview list is not named').toBeVisible();
  const box = async (text) => await list.getByText(text, { exact: true }).boundingBox();
  await expect
    .poll(async () => (await box('Encryption')).x, {
      message: 'the preview group is not one column',
    })
    .toBe((await box('Access')).x);
  expect((await box('Reading state')).x, 'the group shared a cell with a pair').not.toBe(
    (await box('Access')).x,
  );
});

test('an ExpandableSection preview runs its header action without toggling and shows its description', async ({
  page,
}) => {
  await page.goto('navigation/expandable_section.html');
  const panel = page.getByRole('region', { name: 'ExpandableSection example' });
  await selectVariant(page, panel, 'With description and actions');
  await expect(
    panel.locator('code'),
    'the variant source does not use headerActions',
  ).toContainText('{#snippet headerActions()}');
  const section = panel.getByRole('button', { name: 'Backups', exact: true });
  await expect(section).toHaveAccessibleDescription('Copies kept for 30 days.');
  const action = panel.getByRole('button', { name: 'Back up now', exact: true });
  await action.focus();
  await page.keyboard.press('Enter');
  await expect(section, 'the preview action toggled its section').toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await section.focus();
  await page.keyboard.press('Enter');
  await expect(panel.getByText('Copies made: 1', { exact: true })).toBeVisible();
});

test('a sticky Header preview stays at the top of its scrolling panel', async ({ page }) => {
  await page.goto('foundations/header.html');
  const panel = page.getByRole('region', { name: 'Header example' });
  await selectVariant(page, panel, 'Sticky in a scrolling panel');
  const scroller = panel.getByRole('region', { name: 'Monthly reports' });
  const header = scroller.locator('.hielo-header');
  await scroller.evaluate((element) => element.scrollTo(0, 120));
  await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(60);
  const top = (await scroller.boundingBox()).y;
  await expect
    .poll(async () => Math.abs((await header.boundingBox()).y - top), {
      message: 'sticky header stayed at the scroller top',
    })
    .toBeLessThanOrEqual(1);
});

test('a LiveRegion preview shows its content in place and writes it to the live region', async ({
  page,
}) => {
  await page.goto('foundations/live_region.html');
  const panel = page.getByRole('region', { name: 'LiveRegion example' });
  await selectVariant(page, panel, 'Visible status');
  const shown = panel.locator('.hielo-demo .hielo-live-source');
  const region = panel.locator('.hielo-demo [aria-live="polite"]');
  await expect(shown).toBeVisible();
  await expect(shown).toHaveText('0 of 3 reports selected');
  const select = panel.getByRole('button', { name: 'Select a report' });
  await select.focus();
  await select.click();
  await expect(shown).toHaveText('1 of 3 reports selected');
  // The text reaches the live element after the component's short write delay.
  await expect(region, 'live region received the shown text').toHaveText('1 of 3 reports selected');
});

test('an EmptyState preview draws its decorative icon before the heading', async ({ page }) => {
  await page.goto('foundations/empty_state.html');
  const panel = page.getByRole('region', { name: 'EmptyState example' });
  await selectVariant(page, panel, 'With icon and guidance');
  const heading = panel.getByRole('heading', { name: 'No reports match' });
  await expect(heading).toBeVisible();
  const icon = panel.locator('.hielo-demo svg').first();
  await expect(icon, 'empty state icon was drawn').toBeVisible();
  await expect(icon, 'empty state icon was decorative').toHaveAttribute('aria-hidden', 'true');
  const [iconBox, headingBox] = [await icon.boundingBox(), await heading.boundingBox()];
  expect(iconBox.y + iconBox.height, 'empty state icon sat above the heading').toBeLessThanOrEqual(
    headingBox.y + 1,
  );
});

test('an inline-block Box preview renders the display its source names', async ({ page }) => {
  await page.goto('foundations/box.html');
  const panel = page.getByRole('region', { name: 'Box example' });
  await selectVariant(page, panel, 'Inline block');
  await expect(panel.locator('code')).toContainText('display="inline-block"');
  await expect(panel.locator('.hielo-demo p .hielo-box')).toHaveCSS('display', 'inline-block');

  await selectVariant(page, panel, 'Show details');
  const preview = panel.locator('.hielo-demo');
  const details = preview.locator('p > span.hielo-box');
  const displayAndVisibility = async () => [
    await details.evaluate((element) => getComputedStyle(element).display),
    await details.isVisible(),
  ];
  await expect
    .poll(displayAndVisibility, { message: 'mounted Box starts collapsed' })
    .toEqual(['none', false]);
  await preview.getByRole('button', { name: 'Show details', exact: true }).click();
  await expect
    .poll(displayAndVisibility, { message: 'mounted Box reveals details' })
    .toEqual(['inline', true]);

  await selectVariant(page, panel, 'Logical float');
  await expect(panel.locator('code')).toContainText('float="start"');
  const floated = await preview.locator('.hielo-box').boundingBox();
  const fragment = await preview.locator('span').filter({ hasText: 'All files' }).boundingBox();
  expect(
    floated !== null &&
      fragment !== null &&
      fragment.x >= floated.x + floated.width &&
      fragment.y < floated.y + floated.height &&
      fragment.y + fragment.height > floated.y,
    'Box gallery text wraps alongside the float',
  ).toBe(true);
});

test('an OptionList preview adds region codes while names and selection follow the options', async ({
  context,
  page,
  browserName,
}) => {
  const { catalog } = await import('../examples/catalog.mjs');
  await page.goto('forms/option_list.html');
  const panel = page.getByRole('region', { name: 'OptionList example' });
  await expect(panel.getByRole('option', { name: 'US East', exact: true })).toHaveText('US East');
  await selectVariant(page, panel, 'Region codes');

  const listbox = panel.getByRole('listbox', { name: 'Regions', exact: true });
  const east = listbox.getByRole('option', { name: 'US East', exact: true });
  const europe = listbox.getByRole('option', { name: 'Europe', exact: true });
  const west = listbox.getByRole('option', { name: /^US West/ });
  const quebec = listbox.getByRole('option', { name: /^Québec/ });
  const westCode = west.getByText('PDX', { exact: true });
  await expect(
    east.getByText('IAD', { exact: true }),
    'the option renders its authored code',
  ).toBeVisible();
  await expect(europe.getByText('FRA', { exact: true })).toBeVisible();
  await expect(west).toHaveAccessibleDescription('Unavailable during maintenance');
  await expect(west).toHaveAttribute('aria-disabled', 'true');
  await expect(quebec).toHaveAttribute('lang', 'fr-CA');
  await expect(quebec).toHaveAccessibleDescription('Région de l’est du Canada');
  await expect(east).not.toHaveAttribute('lang');
  await expect(listbox.getByRole('option', { name: /IAD|PDX|FRA|YUL/ })).toHaveCount(0);

  await page.clock.install();
  await listbox.focus();
  await page.keyboard.press('f');
  await expect(listbox).toHaveAttribute('aria-activedescendant', await east.getAttribute('id'));
  await page.keyboard.press('ArrowDown');
  await expect(listbox).toHaveAttribute('aria-activedescendant', await west.getAttribute('id'));
  await page.keyboard.press('Enter');
  // Use the pointer over the decoration itself, even though the option is disabled.
  await expect(east).toHaveAttribute('aria-selected', 'true');
  await westCode.click({ force: true });
  await expect(east).toHaveAttribute('aria-selected', 'true');
  await expect(listbox).toBeFocused();

  await page.clock.fastForward(501);
  await page.keyboard.press('e');
  await expect(listbox).toHaveAttribute('aria-activedescendant', await europe.getAttribute('id'));
  await page.keyboard.press('Space');
  await expect(europe).toHaveAttribute('aria-selected', 'true');
  await expect(panel.getByText('Chosen: FRA', { exact: true })).toBeVisible();

  const source = catalog.OptionList.variants['Region codes'];
  const sourcePanel = panel.locator('.hielo-example-source');
  expect(await sourcePanel.locator('code').textContent()).toBe(source);
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await sourcePanel.getByRole('button', { name: 'Copy Svelte source' }).click();
    await expect(sourcePanel.getByRole('status')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(source);
  }
});

test('a long OptionList preview pages by its viewport and reaches unrendered ones', async ({
  page,
}) => {
  await page.goto('forms/option_list.html');
  const panel = page.getByRole('region', { name: 'OptionList example' });
  await selectVariant(page, panel, 'Long list');
  const listbox = panel.getByRole('listbox', { name: 'Build agents' });
  const last = listbox.getByRole('option', { name: 'Agent 200' });
  const active = async () => {
    const id = await listbox.getAttribute('aria-activedescendant');
    return id && (await listbox.locator(`[id="${id}"]`).textContent()).trim();
  };
  // Inside the scrolling list's visible box, with sub-pixel slack.
  const revealed = async (element) => {
    const [outer, inner] = [await listbox.boundingBox(), await element.boundingBox()];
    return (
      inner !== null &&
      inner.y >= outer.y - 1 &&
      inner.y + inner.height <= outer.y + outer.height + 1
    );
  };
  await expect(last, 'long list rendered only options near view').toHaveCount(0);
  await listbox.focus();
  await expect.poll(active).toBe('Agent 001');
  const landing = await listbox.evaluate((element) => {
    const options = [...element.querySelectorAll('[role="option"]')];
    const top = options[0].getBoundingClientRect().top;
    return options
      .find((option) => option.getBoundingClientRect().top - top >= element.clientHeight)
      ?.getAttribute('id');
  });
  expect(landing).toBeTruthy();
  const target = listbox.locator(`[id="${landing}"]`);
  await expect.poll(() => revealed(target)).toBe(false);
  await page.keyboard.press('PageDown');
  await expect(listbox).toHaveAttribute('aria-activedescendant', landing);
  await expect.poll(() => revealed(target)).toBe(true);
  await page.keyboard.press('End');
  await expect.poll(active).toBe('Agent 200');
  await expect
    .poll(() => revealed(last), { message: 'end option revealed in the list' })
    .toBe(true);
  await page.keyboard.press('Enter');
  await expect(panel.getByText('Chosen: agent-200')).toBeVisible();
});

test('a Select preview fits the compact trigger and keeps a read-only value available', async ({
  page,
}) => {
  const { catalog } = await import('../examples/catalog.mjs');
  await page.goto('forms/select.html');
  const panel = page.getByRole('region', { name: 'Select example' });
  await selectVariant(page, panel, 'Compact and read-only');
  const compact = panel.getByRole('combobox', { name: 'Region', exact: true });
  const fixed = panel.getByRole('textbox', { name: 'Destination region', exact: true });
  await expect(compact).toHaveText('US East');
  const sizes = await compact.evaluate((element) => [
    element.getBoundingClientRect().width,
    element.parentElement.getBoundingClientRect().width,
  ]);
  expect(sizes[0], 'the compact trigger should leave room beside it').toBeLessThan(sizes[1]);
  await expect(fixed).toHaveValue('Europe');
  await expect(fixed).toHaveAttribute('readonly', '');
  await fixed.click();
  await expect(fixed).toBeFocused();
  await page.keyboard.type('zz');
  await fixed.press('ArrowDown');
  await fixed.press('Enter');
  await expect(fixed).toHaveValue('Europe');
  await expect(panel.getByRole('listbox')).toHaveCount(0);

  await compact.press('ArrowDown');
  await compact.press('ArrowDown');
  await compact.press('Enter');
  await expect(compact).toHaveText('US West');
  const form = panel.locator('.hielo-demo form');
  expect(await form.evaluate((element) => [...new FormData(element)])).toEqual([
    ['region', 'west'],
    ['destination', 'eu'],
  ]);
  await form.evaluate((element) => element.reset());
  await expect(compact).toHaveText('US East');
  await expect(fixed).toHaveValue('Europe');
  expect(await panel.locator('code').textContent()).toBe(
    catalog.Select.variants['Compact and read-only'],
  );
});

test('a long Select preview reveals an unrendered host in its fitted list and chooses it', async ({
  page,
}) => {
  await page.goto('forms/select.html');
  const panel = page.getByRole('region', { name: 'Select example' });
  await selectVariant(page, panel, 'Long list');
  const select = panel.getByRole('combobox', { name: 'Host' });
  const listbox = page.locator(`[id="${await select.getAttribute('aria-controls')}"]`);
  const last = listbox.getByRole('option', { name: 'host-200' });
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await expect(select).toHaveAttribute('aria-expanded', 'true');
  await expect(last, 'long Select rendered only hosts near view').toHaveCount(0);
  await page.keyboard.press('End');
  // Inside the scrolling list's visible box, with sub-pixel slack.
  const revealed = async () => {
    const [outer, inner] = [await listbox.boundingBox(), await last.boundingBox()];
    return (
      inner !== null &&
      inner.y >= outer.y - 1 &&
      inner.y + inner.height <= outer.y + outer.height + 1
    );
  };
  await expect.poll(revealed, { message: 'End revealed the last host in the list' }).toBe(true);
  await expect(
    page.locator('.hielo-dropdown:popover-open').getByText('200 hosts in this account.'),
  ).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(panel.getByText('Chosen: host-200')).toBeVisible();
});

test('every variant name is visible as a button and sequential Tab reaches and selects each', async ({
  page,
  browserName,
}) => {
  const { catalog } = await import('../examples/catalog.mjs');
  const variants = Object.entries(catalog.Checkbox.variants);
  await page.goto('foundations/checkbox.html');
  const panel = page.getByRole('region', { name: 'Checkbox example' });
  const buttons = panel.getByRole('group', { name: 'Checkbox variants' }).getByRole('button');
  await expect(buttons).toHaveText(variants.map(([label]) => label));
  const pressed = () =>
    buttons.evaluateAll((all) => all.map((button) => button.getAttribute('aria-pressed')));
  await expect
    .poll(pressed, 'initial pressed state')
    .toEqual(variants.map((_, index) => String(index === 0)));
  await expect(panel.locator('code')).toHaveText(variants[0][1]);

  // Safari reaches buttons with Option-Tab.
  const forward = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const focused = (index) =>
    buttons.nth(index).evaluate((button) => button === document.activeElement);
  await page.getByRole('button', { name: 'Change theme' }).focus();
  for (let presses = 0; !(await focused(0)); presses += 1) {
    expect(presses, 'Tab reaches the first variant button').toBeLessThan(40);
    await page.keyboard.press(forward);
  }
  // Tab through every remaining choice; Enter selects the second and Space the last.
  const last = variants.length - 1;
  for (let index = 1; index <= last; index += 1) {
    await page.keyboard.press(forward);
    expect(await focused(index), `Tab reaches variant ${index}`).toBe(true);
    const key = { 1: 'Enter', [last]: 'Space' }[index];
    if (!key) continue;
    await page.keyboard.press(key);
    await expect
      .poll(pressed, `pressed after the ${key} switch`)
      .toEqual(variants.map((_, other) => String(other === index)));
    await expect(panel.locator('code'), `source after the ${key} switch`).toHaveText(
      variants[index][1],
    );
    expect(await focused(index), `focus kept after the ${key} switch`).toBe(true);
  }
  await expect(panel.getByRole('checkbox', { name: 'Email me about changes' })).toBeVisible();
});

test('the live demo spans the example content width above its source at desktop and phone widths', async ({
  browserName,
  context,
  page,
}) => {
  const { catalog } = await import('../examples/catalog.mjs');
  const sub = 1;
  for (const [name, path, width] of [
    ['Checkbox', 'foundations/checkbox.html', 1280],
    ['Checkbox', 'foundations/checkbox.html', 390],
    ['Checkbox', 'foundations/checkbox.html', 320],
    ['Button', 'foundations/button.html', 1280],
    ['Button', 'foundations/button.html', 390],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    const panel = page.getByRole('region', { name: `${name} example` });
    // Every variant stays exposed at this width before any geometry is read.
    const buttons = panel.getByRole('group', { name: `${name} variants` }).getByRole('button');
    const names = Object.keys(catalog[name].variants);
    await expect(buttons, `complete variant names at ${width} on ${name}`).toHaveText(names);
    const content = await panel.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      const left = parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const right = parseFloat(style.borderRightWidth) + parseFloat(style.paddingRight);
      return { x: box.x + left, width: box.width - left - right };
    });
    for (const part of ['.hielo-preview', '.hielo-example-source']) {
      const box = await panel.locator(part).boundingBox();
      expect(
        Math.abs(box.x - content.x),
        `${part} start at ${width} on ${name}`,
      ).toBeLessThanOrEqual(sub);
      expect(
        Math.abs(box.width - content.width),
        `${part} width at ${width} on ${name}`,
      ).toBeLessThanOrEqual(sub);
    }
    const demo = await panel.locator('.hielo-preview').boundingBox();
    const source = await panel.locator('.hielo-example-source').boundingBox();
    expect(source.y, `source below demo at ${width} on ${name}`).toBeGreaterThanOrEqual(
      demo.y + demo.height - sub,
    );
    // Names wrap inside the example rather than running past it or hiding.
    for (const button of await buttons.all()) {
      const box = await button.boundingBox();
      expect(
        box.x + box.width,
        `variant button inside the example at ${width} on ${name}`,
      ).toBeLessThanOrEqual(content.x + content.width + sub);
    }
    await expect(page.evaluate(() => document.documentElement.scrollWidth)).resolves.toBe(width);
  }

  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  } else {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'clipboard', {
        configurable: true,
        get: () => ({ writeText: async (text) => void (window.hieloCopied = text) }),
      });
    });
  }
  for (const [name, path, tag, copied] of [
    ['Button', 'foundations/button.html', 'ar-SA', 'تم النسخ'],
    ['Tooltip', 'foundations/tooltip.html', 'he-IL', 'הועתק'],
  ]) {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const panel = page.locator(`[data-hielo-example="${name}"]`);
      const tools = panel.locator('.hielo-example-tools');
      const variants = tools.getByRole('group');
      const firstVariant = variants.getByRole('button').first();
      const picker = tools.getByRole('combobox');
      const label = picker.locator('..');
      const sourceHeader = panel.locator('.hielo-example-copy');
      const copy = sourceHeader.getByRole('button');
      const status = sourceHeader.getByRole('status');
      const code = panel.locator('pre code');
      const demo = panel.locator('.hielo-demo > *').first();
      const source = Object.values(catalog[name].variants)[0];
      await expect(demo).toBeVisible();
      await expect(tools).toHaveCSS('direction', 'ltr');
      const retainedDemo = await demo.elementHandle();

      for (const locale of [tag, 'en-US']) {
        const dir = locale === 'en-US' ? 'ltr' : 'rtl';
        const where = `${name} at ${width} px in ${locale}`;
        await picker.selectOption(locale);
        await expect(tools, `the example toolbar follows ${where}`).toHaveCSS('direction', dir);
        await expect(variants).toHaveCSS('direction', dir);
        await expect(label).toHaveCSS('direction', dir);
        await expect(picker).toHaveCSS('direction', dir);
        await expect(sourceHeader).toHaveCSS('direction', dir);
        await expect(code).toHaveCSS('direction', 'ltr');
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.locator('html')).toHaveCSS('direction', 'ltr');
        await expect(page.locator('#sidebar')).toHaveCSS('direction', 'ltr');

        const [toolbarBox, variantBox, labelBox, pickerBox, headerBox, copyBox] = await Promise.all(
          [tools, firstVariant, label, picker, sourceHeader, copy].map((item) =>
            item.boundingBox(),
          ),
        );
        const variantsBox = await variants.boundingBox();
        expect(
          variantsBox.y,
          `the configuration row sits below the language picker at ${where}`,
        ).toBeGreaterThanOrEqual(labelBox.y + labelBox.height - sub);
        expect(
          await label.evaluate((node) => node.parentElement.firstElementChild === node),
          `the language picker is first in toolbar DOM order at ${where}`,
        ).toBe(true);
        await picker.focus();
        await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
        await expect(
          firstVariant,
          `the first configuration follows the picker at ${where}`,
        ).toBeFocused();

        const inlineStart = (box) => (dir === 'rtl' ? box.x + box.width : box.x);
        for (const [item, owner] of [
          [variantBox, toolbarBox],
          [labelBox, toolbarBox],
          [copyBox, headerBox],
        ]) {
          expect(Math.abs(inlineStart(item) - inlineStart(owner)), where).toBeLessThanOrEqual(sub);
        }
        const caption = await label.evaluate((node) => {
          const text = [...node.childNodes].find(
            (child) => child.nodeType === 3 && child.textContent.trim(),
          );
          const range = document.createRange();
          range.selectNodeContents(text);
          return range.getBoundingClientRect().toJSON();
        });
        if (dir === 'rtl') {
          expect(
            caption.left,
            `the picker caption precedes its select at ${where}`,
          ).toBeGreaterThanOrEqual(pickerBox.x + pickerBox.width - sub);
          await copy.click();
          await expect(status).toHaveText(copied);
          const statusBox = await status.boundingBox();
          expect(
            statusBox.x + statusBox.width,
            `copy status follows the button at ${where}`,
          ).toBeLessThanOrEqual(copyBox.x + sub);
          const clipboard = await page.evaluate(
            (engine) =>
              engine === 'chromium' ? navigator.clipboard.readText() : window.hieloCopied,
            browserName,
          );
          expect(clipboard).toBe(source);
        } else {
          expect(
            caption.right,
            `the picker caption precedes its select at ${where}`,
          ).toBeLessThanOrEqual(pickerBox.x + sub);
          await expect(status).toHaveText('Copied');
          const statusBox = await status.boundingBox();
          expect(statusBox.x, `copy status follows the button at ${where}`).toBeGreaterThanOrEqual(
            copyBox.x + copyBox.width - sub,
          );
        }
        expect(await code.textContent()).toBe(source);
        expect(await demo.evaluate((node, original) => node === original, retainedDemo)).toBe(true);
        await expect(firstVariant).toHaveAttribute('aria-pressed', 'true');
        await expect(page.evaluate(() => document.documentElement.scrollWidth)).resolves.toBe(
          width,
        );
      }
    }
  }
});

test('a single-variant example shows no variant buttons', async ({ page }) => {
  const { catalog } = await import('../examples/catalog.mjs');
  const [name] = Object.entries(catalog).find(
    ([, { variants }]) => Object.keys(variants).length === 1,
  );
  await page.goto('index.html');
  await page.locator('.hielo-gallery').getByRole('link', { name, exact: true }).click();
  const panel = page.getByRole('region', { name: `${name} example` });
  await expect(panel.locator('.hielo-demo > *').first()).toBeAttached();
  await expect(panel.getByRole('button', { name: 'Copy Svelte source' })).toBeVisible();
  await expect(panel.locator('.hielo-example-variants')).toHaveCount(0);
  const toolbar = panel.locator('.hielo-example-tools');
  await expect(toolbar.locator(':scope > *')).toHaveCount(1);
  await expect(toolbar.getByRole('combobox', { name: 'Language', exact: true })).toBeVisible();
});

test('the current variant reads at 4.5:1 in every manual theme and keeps a cue in forced colours', async ({
  page,
  browserName,
}) => {
  await page.goto('foundations/checkbox.html');
  const panel = page.getByRole('region', { name: 'Checkbox example' });
  const current = panel
    .getByRole('group', { name: 'Checkbox variants' })
    .getByRole('button', { pressed: true });
  const contrast = () =>
    current.evaluate((button) => {
      const style = getComputedStyle(button);
      const luminance = (color) => {
        const [r, g, b] = color
          .match(/[\d.]+/g)
          .slice(0, 3)
          .map((part) => {
            const value = Number(part) / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [light, dark] = [luminance(style.color), luminance(style.backgroundColor)].sort(
        (a, b) => b - a,
      );
      return (light + 0.05) / (dark + 0.05);
    });
  for (const theme of ['Light', 'Rust', 'Coal', 'Navy', 'Ayu']) {
    const item = page.getByRole('menuitem', { name: theme, exact: true });
    if (!(await item.isVisible())) await page.getByRole('button', { name: 'Change theme' }).click();
    await item.click();
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme.toLowerCase()}\\b`));
    await expect.poll(contrast, `pressed contrast in ${theme}`).toBeGreaterThanOrEqual(4.5);
  }
  if (browserName !== 'chromium') return;
  // Forced colours replace the fill; the underline still marks the current variant.
  await page.emulateMedia({ forcedColors: 'active' });
  const line = (locator) =>
    locator.evaluate((button) => getComputedStyle(button).textDecorationLine);
  expect(await line(current), 'pressed variant cue in forced colours').toBe('underline');
  const other = panel
    .getByRole('group', { name: 'Checkbox variants' })
    .getByRole('button', { pressed: false })
    .first();
  expect(await line(other)).toBe('none');
});

test('Firefox and WebKit hand the selected variant exact source to the clipboard on secure and plain HTTP', async ({
  page,
  baseURL,
  browserName,
}) => {
  test.skip(
    browserName === 'chromium',
    'Chromium reads the real clipboard back in the tests above.',
  );
  const { catalog } = await import('../examples/catalog.mjs');
  // Headless Firefox and WebKit cannot read the clipboard back, so record what each copy path hands
  // over: the Clipboard API's argument on a secure page, the copied selection on plain HTTP.
  await page.addInitScript(() => {
    if (window.isSecureContext) {
      Object.defineProperty(Navigator.prototype, 'clipboard', {
        configurable: true,
        get: () => ({ writeText: async (text) => void (window.hieloCopied = text) }),
      });
    }
    document.addEventListener('copy', () => {
      const field = document.activeElement;
      window.hieloCopied =
        field && 'selectionStart' in field
          ? field.value.slice(field.selectionStart, field.selectionEnd)
          : String(document.getSelection());
    });
  });
  const origin = 'http://hielo.test';
  await page.route(`${origin}/**`, async (route) => {
    const { pathname, search } = new URL(route.request().url());
    const response = await page.request.get(new URL(pathname + search, baseURL).href);
    await route.fulfill({ response });
  });
  for (const [start, secure] of [
    [baseURL, true],
    [`${origin}/`, false],
  ]) {
    await page.goto(new URL('foundations/checkbox.html', start).href);
    expect(await page.evaluate(() => window.isSecureContext)).toBe(secure);
    const panel = page.getByRole('region', { name: 'Checkbox example' });
    for (const label of ['Mixed', 'With description']) {
      await selectVariant(page, panel, label);
      await page.evaluate(() => (window.hieloCopied = undefined));
      await panel.getByRole('button', { name: 'Copy Svelte source' }).click();
      await expect(panel.getByRole('status')).toHaveText('Copied');
      expect(await page.evaluate(() => window.hieloCopied), `${label}, secure ${secure}`).toBe(
        catalog.Checkbox.variants[label],
      );
    }
  }
});

test('the Tabs preview keeps its panel text selectable but not its tab labels', async ({
  page,
}) => {
  await page.goto('navigation/tabs.html');
  const panel = page.getByRole('region', { name: 'Tabs example' });
  await selectVariant(page, panel, 'Default');
  const intro = panel.getByText('Choose a view of the report.', { exact: true });
  const body = panel.getByText('Published reports appear here.', { exact: true });
  await intro.scrollIntoViewIfNeeded();
  const from = await intro.boundingBox();
  const to = await body.boundingBox();
  // From the paragraph before the tab list, across the labels, to the end of the panel text.
  await page.mouse.move(from.x + 1, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width - 1, to.y + to.height / 2, { steps: 10 });
  await page.mouse.up();
  const selected = await page.evaluate(() => window.getSelection()?.toString() ?? '');
  expect(selected, 'the text around the tabs was left out').toContain('Choose a view');
  expect(selected, 'the text around the tabs was left out').toContain('Published reports');
  expect(selected, 'a tab label was selected').not.toMatch(/Overview|Activity/);
});

test('the TablePreferences example saves accepted choices and discards canceled drafts', async ({
  page,
}) => {
  await page.goto('table/table_preferences.html');
  const panel = page.getByRole('region', { name: 'TablePreferences example' });
  const tableRegion = panel.getByRole('region', { name: 'Reports' });
  const table = tableRegion.getByRole('table', { name: 'Reports' });
  const rows = table.locator('tbody tr');
  const region = table.getByRole('columnheader', { name: 'Region' });
  const report = table.getByRole('rowheader', { name: 'Report', exact: true });
  const path = table.getByRole('rowheader', { name: 'reports/Report', exact: true });
  const open = panel.getByRole('button', { name: 'Preferences' });
  const dialog = panel.getByRole('dialog', { name: 'Preferences' });
  const compact = dialog.getByRole('radio', { name: 'Compact' });
  const size = (name) => dialog.getByRole('radio', { name, exact: true });
  const regionChoice = dialog.getByRole('checkbox', { name: 'Region' });
  const showPaths = dialog.getByRole('checkbox', { name: 'Show folder paths' });
  const confirm = dialog.getByRole('button', { name: 'Confirm' });

  async function editDraft() {
    await compact.check();
    await size('3 resources').check();
    await regionChoice.uncheck();
    await showPaths.check();
  }

  await expect(rows).toHaveCount(2);
  await expect(report).toBeVisible();
  await expect(region).toBeVisible();
  await open.press('Enter');
  await editDraft();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(rows).toHaveCount(2);
  await expect(report).toBeVisible();
  await expect(region).toBeVisible();
  await expect(tableRegion).not.toHaveAttribute('data-hielo-density', 'compact');

  await open.press('Enter');
  await expect(size('2 resources')).toBeChecked();
  await expect(compact).not.toBeChecked();
  await expect(regionChoice).toBeChecked();
  await expect(showPaths).not.toBeChecked();
  await editDraft();
  await confirm.click();
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(tableRegion).toHaveAttribute('data-hielo-density', 'compact');
  await expect(path).toBeVisible();
  await expect(region).toBeVisible();
  await expect(rows).toHaveCount(2);

  await open.press('Enter');
  await expect(showPaths).toBeChecked();
  await expect(size('2 resources')).toBeChecked();
  await size('1 resource').check();
  await confirm.click();
  await expect(rows).toHaveCount(1);

  await open.press('Enter');
  await showPaths.uncheck();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(path).toBeVisible();
  await open.press('Enter');
  await expect(showPaths).toBeChecked();
});

test('a narrow Button preview steps between its numbered buttons', async ({ page }) => {
  await page.goto('foundations/button.html');
  const panel = page.getByRole('region', { name: 'Button example' });
  await selectVariant(page, panel, 'Narrow');
  await panel.getByRole('button', { name: 'Step 2', exact: true }).click();
  await expect(panel.locator('.hielo-demo p'), 'narrow step did not act').toHaveText('Step 2');
});

test('a Pagination preview keeps the current page filled and jumps only to a real page', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('table/pagination.html');
  const panel = page.getByRole('region', { name: 'Pagination example' });
  await selectVariant(page, panel, 'Jump and pause');
  const nav = panel.getByRole('navigation', { name: 'Report pages' });
  const current = nav.locator('[aria-current="page"]');
  const accent = await nav.evaluate((element) => {
    const probe = element.ownerDocument.createElement('span');
    probe.style.background = 'var(--hielo-color-accent)';
    element.append(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  });
  const fill = () => current.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await fill(), 'current page not filled at rest').toBe(accent);
  await current.hover();
  expect(await fill(), 'hover replaced the current page fill').toBe(accent);
  await page.mouse.move(0, 0);
  await panel.getByRole('checkbox', { name: 'Pause paging' }).check();
  await expect(nav.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
  expect(await fill(), 'a disabled pager lost the current page fill').toBe(accent);
  await panel.getByRole('checkbox', { name: 'Pause paging' }).uncheck();
  const field = nav.getByRole('textbox', { name: 'Page' });
  await field.fill('9');
  await field.press('Enter');
  await expect(nav.locator('.hielo-field-message'), 'no visible jump error').toHaveText(
    /Enter a page from 1 to 3/,
  );
  await expect(current).toHaveText('1');
  await field.fill('3');
  await nav.getByRole('button', { name: 'Go', exact: true }).click();
  await expect(current, 'a valid jump did not move the current page').toHaveText('3');
});

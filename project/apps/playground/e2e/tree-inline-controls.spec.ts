import { expect, test } from '@playwright/test';
import { pressTab } from './fixtures';

test('explicit inline focus preserves tree hierarchy, selection, activation and native editing', async ({
  page,
}) => {
  await page.goto('/#/files/inline-controls');
  const tree = page.getByRole('tree', { name: 'Inline documents' });
  const folder = tree.getByRole('treeitem', { name: 'Folder', exact: true });
  const guide = tree.getByRole('treeitem', { name: 'Guide', exact: true });
  const mark = (name: string) => tree.getByRole('button', { name: `Mark ${name}` });
  const note = (name: string) => tree.getByRole('textbox', { name: `Note for ${name}` });
  await expect(folder).toHaveAttribute('aria-keyshortcuts', 'Shift+F2');
  await page.getByRole('button', { name: 'Before the tree' }).focus();
  await pressTab(page);
  await expect(page.getByRole('button', { name: /^Actions/ })).toBeFocused();
  await pressTab(page);
  await expect(folder).toBeFocused();
  await pressTab(page);
  await expect(page.getByRole('button', { name: 'After the tree' })).toBeFocused();

  await folder.focus();
  await page.keyboard.press('ArrowRight');
  await expect(folder).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(guide).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(folder).toBeFocused();
  await page.keyboard.press('g');
  await expect(guide).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('activated')).toHaveText('Guide');
  await page.keyboard.press('Space');
  await expect(guide).toHaveAttribute('aria-selected', 'true');
  await expect(guide).toHaveAttribute('aria-keyshortcuts', 'Shift+F2');
  await expect(mark('Notes')).toHaveCount(0);
  await expect(tree.getByRole('treeitem', { name: /Notes/ })).not.toHaveAttribute(
    'aria-keyshortcuts',
  );

  await page.keyboard.press('F2');
  await expect(tree.getByRole('textbox', { name: 'Rename Guide' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(guide).toBeFocused();

  await page.keyboard.press('Shift+F2');
  await expect(mark('Guide')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('marked')).toHaveText('Guide');
  await expect(guide).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Tab');
  await expect(note('Guide')).toBeFocused();
  await page.keyboard.type('ab');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('X');
  await expect(note('Guide')).toHaveValue('aXb');
  await page.keyboard.press('Shift+Tab');
  await expect(mark('Guide')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(guide).toBeFocused();
  await page.keyboard.press('Shift+F2');
  await page.keyboard.press('Shift+Tab');
  await expect(guide).toBeFocused();
  await page.keyboard.press('Shift+F2');
  await page.keyboard.press('Tab');
  await expect(note('Guide')).toBeFocused();
  // Past the last control the browser moves focus, as it does from the item itself.
  await pressTab(page);
  await expect(page.getByRole('button', { name: 'After the tree' })).toBeFocused();

  await mark('Folder').dblclick();
  await expect(page.getByTestId('marked')).toHaveText('Folder');
  await expect(page.getByTestId('activated')).toHaveText('Guide');
  await expect(folder).not.toHaveAttribute('aria-selected', 'true');
});

test('optional branch guides mirror across depths and custom glyphs share the tree controls', async ({
  page,
}) => {
  await page.goto('/?connectors#/files/inline-controls');
  const tree = page.getByRole('tree', { name: 'Inline documents' });
  const folder = tree.getByRole('treeitem', { name: 'Folder', exact: true });
  const guide = tree.getByRole('treeitem', { name: 'Guide', exact: true });
  const appendix = tree.getByRole('treeitem', { name: 'Appendix', exact: true });
  const folderDisclosure = folder.locator('button.hielo-expand');
  const guideDisclosure = guide.locator('button.hielo-expand');

  await expect(folderDisclosure).toHaveText('+');
  await expect(folderDisclosure).toHaveAttribute('aria-hidden', 'true');
  await expect(folderDisclosure).toHaveAttribute('tabindex', '-1');
  await folderDisclosure.click();
  await expect(folder).toBeFocused();
  await expect(folder).toHaveAttribute('aria-expanded', 'true');
  await expect(folder).not.toHaveAttribute('aria-selected', 'true');
  await expect(folderDisclosure).toHaveText('−');
  await folder.press('ArrowRight');
  await expect(guide).toBeFocused();
  await expect(guideDisclosure).toHaveText('+');
  await guide.press('ArrowRight');
  await expect(guideDisclosure).toHaveText('−');
  await expect(appendix).toBeVisible();
  await expect(appendix.locator('button.hielo-expand')).toHaveCount(0);

  const geometry = () =>
    appendix.evaluate((item) => {
      const row = getComputedStyle(item);
      const elbow = getComputedStyle(item, '::before');
      return {
        indent: parseFloat(row.getPropertyValue('--hielo-tree-indent')),
        padding: parseFloat(row.paddingInlineStart),
        start: parseFloat(elbow.insetInlineStart),
        width: parseFloat(elbow.width),
        horizontalStroke: elbow.borderBlockEndWidth,
        leftStroke: elbow.borderLeftWidth,
        rightStroke: elbow.borderRightWidth,
        pointerEvents: elbow.pointerEvents,
      };
    });
  const ltr = await geometry();
  expect(ltr).toMatchObject({
    padding: ltr.indent * 2,
    start: ltr.indent * 1.5,
    width: ltr.indent / 2,
    horizontalStroke: '1px',
    leftStroke: '1px',
    rightStroke: '0px',
    pointerEvents: 'none',
  });
  await tree.evaluate((element) => element.setAttribute('dir', 'rtl'));
  expect(await geometry()).toEqual({ ...ltr, leftStroke: '0px', rightStroke: '1px' });

  await guide.press('ArrowLeft');
  await expect(guide).toHaveAttribute('aria-expanded', 'false');
  await expect(guideDisclosure).toHaveText('+');
  await expect(appendix).toHaveCount(0);
});

test('an item updates its inline shortcut when the application hides and restores its controls', async ({
  page,
}) => {
  await page.goto('/#/files/inline-controls');
  const tree = page.getByRole('tree', { name: 'Inline documents' });
  const item = tree.getByRole('treeitem', { name: 'Item 0', exact: true });
  const mark = tree.getByText('Mark Item 0', { exact: true });
  const note = tree.getByLabel('Note for Item 0');
  const pause = page.getByRole('button', { name: 'Pause controls for Item 0' });

  await item.focus();
  await page.keyboard.press('Space');
  await expect(item).toHaveAttribute('aria-keyshortcuts', 'Shift+F2');
  await page.keyboard.press('Shift+F2');
  await expect(mark).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await expect(mark).toHaveCount(1);
  await expect(mark).toBeHidden();
  await expect(note).toHaveCount(1);
  await expect(note).toBeHidden();
  await expect(item).toBeFocused();
  await expect(item).not.toHaveAttribute('aria-keyshortcuts');
  await expect(item).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Shift+F2');
  await expect(item).toBeFocused();

  await pause.focus();
  await page.keyboard.press('Space');
  await expect(item).toHaveAttribute('aria-keyshortcuts', 'Shift+F2');
  await expect(pause).toBeFocused();
  await pressTab(page, { shift: true });
  await expect(page.getByRole('button', { name: 'After the tree' })).toBeFocused();
  await pressTab(page, { shift: true });
  await expect(item).toBeFocused();
  await page.keyboard.press('Shift+F2');
  await expect(mark).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(note).toBeFocused();
  await page.keyboard.type('draft');
  await expect(note).toHaveValue('draft');
  await expect(item).toHaveAttribute('aria-selected', 'true');
});

test('a virtualized item stays pinned while its inline control is focused', async ({ page }) => {
  await page.goto('/?virtual#/files/inline-controls');
  const tree = page.getByRole('tree', { name: 'Inline documents' });
  const zulu = tree.getByRole('treeitem', { name: 'Zulu', exact: true });
  await expect(zulu).toHaveCount(0);
  await tree.getByRole('treeitem', { name: 'Folder', exact: true }).focus();
  await page.keyboard.press('End');
  await expect(zulu).toBeFocused();
  await page.keyboard.press('Shift+F2');
  const mark = tree.getByRole('button', { name: 'Mark Zulu' });
  await expect(mark).toBeFocused();
  await tree.evaluate((element) => (element.scrollTop = 0));
  await expect(mark).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(zulu).toBeFocused();
  await expect.poll(() => tree.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press('Shift+F2');
  await page.keyboard.press('Enter');
  await expect(mark).toBeDisabled();
  await expect(zulu).toBeFocused();
  await page.keyboard.press('Shift+F2');
  const note = tree.getByRole('textbox', { name: 'Note for Zulu' });
  await expect(note).toBeFocused();
  // Removing another mounted row's control in the same update leaves focus with Zulu.
  await note.evaluate((field) => {
    field.closest('[role="tree"]')?.querySelector('[aria-label="Note for Item 59"]')?.remove();
    field.remove();
  });
  await expect(zulu).toBeFocused();
  await expect(zulu).not.toHaveAttribute('aria-keyshortcuts');
});

test('authored metadata keeps hierarchical navigation and inline focus in a virtual tree', async ({
  page,
}) => {
  await page.goto('/?rich&virtual#/files/inline-controls');
  const tree = page.getByRole('tree', { name: 'Inline documents' });
  const folder = tree.getByRole('treeitem', { name: 'Folder', exact: true });
  const guide = tree.getByRole('treeitem', { name: 'Guide Queued Revision 3', exact: true });
  const zulu = tree.getByRole('treeitem', { name: 'Zulu', exact: true });

  await expect(zulu).toHaveCount(0);
  await folder.focus();
  await page.keyboard.press('ArrowRight');
  await expect(folder).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(guide).toBeFocused();
  await expect(guide).toHaveAttribute('aria-level', '2');
  await expect(guide).toHaveAttribute('aria-posinset', '1');
  const firstUnpinned = tree.getByRole('treeitem', { name: 'Item 0', exact: true });
  await expect(firstUnpinned).toBeInViewport();
  await expect(guide.getByText('Queued', { exact: true })).toBeVisible();
  await expect(guide.getByText('Revision 3', { exact: true })).toBeVisible();
  await expect
    .poll(async () => (await guide.boundingBox())!.height - (await folder.boundingBox())!.height)
    .toBeGreaterThan(0);

  await page.keyboard.press('Shift+F2');
  await expect(guide.getByRole('button', { name: 'Mark Guide' })).toBeFocused();
  await page.keyboard.press('Tab');
  const note = guide.getByRole('textbox', { name: 'Note for Guide' });
  await expect(note).toBeFocused();
  await page.keyboard.type('ab');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('z');
  await expect(note).toHaveValue('azb');
  await expect(guide).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByTestId('activated')).toHaveText('none');

  // Move an ordinary row out of the render window while the active row stays mounted.
  await expect(async () => {
    await tree.evaluate((element) => (element.scrollTop = 4 * element.clientHeight));
    await expect(firstUnpinned).toHaveCount(0, { timeout: 250 });
    await expect(guide).not.toBeInViewport({ timeout: 250 });
    await expect(note).toBeFocused({ timeout: 250 });
  }).toPass({ timeout: 5_000 });
  await page.keyboard.press('Escape');
  await expect(guide).toBeFocused();
  await expect(zulu).toHaveCount(0);

  // The leading glyph and secondary text do not replace the canonical label.
  await page.keyboard.press('z');
  await expect(zulu).toBeFocused();
  await expect(zulu).toHaveAttribute('aria-selected', 'false');
});

test('authored controls keep or yield focus as virtual tree rows leave and return', async ({
  page,
}) => {
  await page.goto('/?virtual&recycle#/files/inline-controls');
  const tree = page.getByRole('tree', { name: 'Inline documents' });
  const folder = tree.getByRole('treeitem', { name: 'Folder', exact: true });
  const guide = tree.getByRole('treeitem', { name: 'Guide', exact: true });
  const item = tree.getByRole('treeitem', { name: 'Item 0', exact: true });
  const mark = guide.getByRole('button', { name: 'Mark Guide' });
  const note = guide.getByRole('textbox', { name: 'Note for Guide' });
  const collapseFolder = guide.getByRole('button', { name: 'Collapse Folder' });
  const collapseAll = page.getByRole('button', { name: 'Collapse all', exact: true });

  await expect(guide).toHaveCount(0);
  await folder.focus();
  await page.keyboard.press('ArrowRight');
  await expect(folder).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(guide).toBeFocused();
  await expect(guide).toHaveAttribute('aria-keyshortcuts', 'Shift+F2');
  await expect(item).toBeInViewport();
  await page.keyboard.press('Shift+F2');
  await expect(mark).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(note).toBeFocused();
  await page.keyboard.type('ab');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('X');
  await expect(note).toHaveValue('aXb');

  // A real window change unmounts an ordinary row while retaining the active child and its field.
  await expect(async () => {
    await tree.evaluate((element) => (element.scrollTop = 4 * element.clientHeight));
    await expect(item).toHaveCount(0, { timeout: 250 });
    await expect(guide).not.toBeInViewport({ timeout: 250 });
    await expect(note).toBeFocused({ timeout: 250 });
  }).toPass({ timeout: 5_000 });
  await page.keyboard.press('Escape');
  await expect(guide).toBeFocused();

  // The authored action removes its own row. The item at its former place receives focus.
  await page.keyboard.press('Shift+F2');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(collapseFolder).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(guide).toHaveCount(0);
  await expect(item).toBeFocused();
  await expect(item).toHaveAttribute('aria-selected', 'false');

  // Folder no longer has a pinned descendant. Home brings it back without expanding it.
  await page.keyboard.press('Home');
  await expect(folder).toBeFocused();
  await expect(folder).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(guide).toBeFocused();
  await expect(guide).toHaveAttribute('aria-keyshortcuts', 'Shift+F2');
  await page.keyboard.press('Shift+F2');
  await expect(mark).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(guide).toBeFocused();
  await page.keyboard.press('Shift+F2');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('marked')).toHaveText('Guide');
  await expect(guide).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByTestId('activated')).toHaveText('none');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(collapseFolder).toBeFocused();

  // Native Tab leaves the tree. The same structural change now leaves outside focus alone.
  await pressTab(page);
  await expect(collapseAll).toBeFocused();
  await page.keyboard.press('Space');
  await expect(guide).toHaveCount(0);
  await expect(collapseAll).toBeFocused();
  await pressTab(page, { shift: true });
  await expect(item).toBeFocused();
  await page.keyboard.press('Home');
  await expect(folder).toBeFocused();
  await expect(folder).toHaveAttribute('aria-expanded', 'false');
});

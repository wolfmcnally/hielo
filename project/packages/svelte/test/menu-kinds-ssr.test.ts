import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Menu from '../src/lib/primitives/Menu.svelte';
import type { MenuGroup, MenuItem } from '../src/lib/primitives/menu.js';

const body = (items: (MenuItem | MenuGroup)[]) =>
  render(Menu, { props: { label: 'View', items, onItemClick: () => {} } }).body;

// An item's markup: its opening tag up to the next item, separator or group.
function item(html: string, id: string) {
  const start = html.search(new RegExp(`<[a-z]+[^>]*data-item-id="${id}"`));
  const rest = html.slice(start + 1);
  const end = rest.search(/<div[^>]*(data-item-id|role="separator"|role="group")/);
  return html.slice(start, end < 0 ? undefined : start + 1 + end);
}
const opening = (markup: string) => markup.slice(0, markup.indexOf('>') + 1);

describe('menu item kinds and separators on the server', () => {
  const html = body([
    { id: 'zoom', text: 'Zoom' },
    { id: 'ruler', text: 'Show ruler', kind: 'checkbox', checked: true },
    { id: 'grid', text: 'Show grid', kind: 'checkbox' },
    {
      id: 'theme',
      text: 'Theme',
      items: [
        { id: 'light', text: 'Light', kind: 'radio', checked: true },
        { id: 'dark', text: 'Dark', kind: 'radio', checked: false },
      ],
    },
  ]);

  it('gives checkbox and radio items their role and state, and leaves a plain item unchanged', () => {
    expect(opening(item(html, 'ruler')), 'checkbox item role').toMatch(/role="menuitemcheckbox"/);
    expect(opening(item(html, 'ruler')), 'checkbox state').toMatch(/aria-checked="true"/);
    expect(opening(item(html, 'grid')), 'checkbox state').toMatch(/aria-checked="false"/);
    expect(opening(item(html, 'light')), 'radio item role').toMatch(/role="menuitemradio"/);
    expect(opening(item(html, 'light')), 'radio state').toMatch(/aria-checked="true"/);
    expect(opening(item(html, 'dark')), 'radio state').toMatch(/aria-checked="false"/);
    const plain = item(html, 'zoom');
    expect(opening(plain), 'plain item unchanged').toMatch(/role="menuitem"/);
    expect(plain, 'plain item unchanged').not.toMatch(/aria-checked|hielo-menu__check/);
  });

  it('draws a decorative check only on a checked item', () => {
    for (const id of ['ruler', 'light']) {
      expect(item(html, id), 'checked item draws a check').toMatch(/<svg/);
    }
    for (const id of ['grid', 'dark']) {
      expect(item(html, id), 'unchecked item draws no check').not.toMatch(/<svg/);
    }
  });

  it('sets headingless groups off with one separator per rendered boundary', () => {
    const markup = body([
      { id: 'zoom', text: 'Zoom' },
      { id: 'show', items: [{ id: 'ruler', text: 'Show ruler', kind: 'checkbox' }] },
      { id: 'fit', items: [{ id: 'width', text: 'Fit width', kind: 'radio' }] },
      { id: 'empty', items: [] },
      { id: 'theme', text: 'Theme', items: [{ id: 'light', text: 'Light', kind: 'radio' }] },
      { id: 'more', text: 'More', items: [{ id: 'about', text: 'About' }] },
      { id: 'tail', items: [{ id: 'reset', text: 'Reset' }] },
    ]);
    const groups = [...markup.matchAll(/<div[^>]*role="group"[^>]*>/g)].map((m) => m[0]);
    expect(groups, 'empty headingless group left out').toHaveLength(5);
    const sequence = [
      ...markup.matchAll(/<div[^>]*(role="separator"|role="group"|data-item-id="([^"]+)")/g),
    ].map((m) => m[2] ?? (m[1] === 'role="separator"' ? '|' : 'group'));
    expect(sequence.join(' '), 'separator between rendered neighbours').toBe(
      'zoom | group ruler | group width | group light group about | group reset',
    );
    const separators = [...markup.matchAll(/<div[^>]*role="separator"[^>]*>/g)];
    expect(separators).toHaveLength(4);
    for (const separator of separators) {
      expect(separator[0], 'separator not focusable').not.toMatch(/tabindex/);
    }
    expect(groups.filter((g) => g.includes('aria-labelledby'))).toHaveLength(2);
  });
});

describe('menu item decoration on the server', () => {
  // The DOM without compiler markers or scoped-style hashes.
  const dom = (html: string) => html.replace(/<!--.*?-->/g, '').replace(/ svelte-[a-z0-9]+/g, '');

  it('renders an undecorated item with the same DOM as before decoration existed', () => {
    const popup = dom(
      body([
        { id: 'zoom', text: 'Zoom', description: 'Changes the text size' },
        { id: 'ruler', text: 'Show ruler', kind: 'checkbox', checked: true, description: 'Top' },
      ]),
    ).replace(/^.*?(?=<div class="hielo-menu__item)/, '');
    const check =
      '<svg class="hielo-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3 3 7-7"></path></svg>';
    expect(popup, 'undecorated items unchanged').toBe(
      '<div class="hielo-menu__item" role="menuitem" tabindex="-1" aria-describedby="s1-item-0-secondary" data-item-id="zoom"> <span class="hielo-menu__text hielo-no-select">Zoom</span> <span class="hielo-menu__secondary" id="s1-item-0-secondary" aria-hidden="true">Changes the text size</span></div> ' +
        '<div class="hielo-menu__item hielo-menu__item--checkable" role="menuitemcheckbox" aria-checked="true" tabindex="-1" aria-describedby="s1-item-1-secondary" data-item-id="ruler">' +
        `<span class="hielo-menu__check" aria-hidden="true">${check}</span> <span class="hielo-menu__text hielo-no-select">Show ruler</span> <span class="hielo-menu__secondary" id="s1-item-1-secondary" aria-hidden="true">Top</span></div></div></div>`,
    );
  });

  // What `textContent` reads, which typeahead matches against.
  const text = (markup: string) => markup.replace(/<[^>]*>/g, '');
  const html = dom(
    body([
      { id: 'zoom', text: 'Zoom', description: 'Changes the text size', shortcut: 'Ctrl+=' },
      {
        id: 'grid',
        text: 'Show grid',
        kind: 'checkbox',
        checked: true,
        icon: 'grip',
        shortcut: "Ctrl+'",
      },
      { id: 'dark', text: 'Dark', kind: 'radio', swatch: '#1f2328' },
    ]),
  );

  it('separates the shortcut from the text by a space and describes the item with it', () => {
    const zoom = item(html, 'zoom');
    expect(zoom, 'shortcut after the text, hidden').toMatch(
      /Zoom<\/span><span class="hielo-menu__shortcut hielo-no-select" id="s1-item-0-shortcut" aria-hidden="true">/,
    );
    expect(text(zoom), 'Zoom: space between text and shortcut').toMatch(/^\s*Zoom Ctrl\+= /);
    expect(opening(zoom), 'description then shortcut').toMatch(
      /aria-describedby="s1-item-0-secondary s1-item-0-shortcut"/,
    );
    const grid = item(html, 'grid');
    expect(text(grid), 'Show grid: space between text and shortcut').toMatch(
      /^\s*Show grid Ctrl\+'\s*$/,
    );
    expect(opening(grid), 'shortcut alone describes').toMatch(
      /aria-describedby="s1-item-1-shortcut"/,
    );
  });

  it('puts the check, then a hidden textless icon or swatch, before the text', () => {
    const grid = item(html, 'grid');
    expect(grid, 'check, lead, text in order').toMatch(
      /hielo-menu__check[^]*hielo-menu__lead" aria-hidden="true"><svg[^]*<\/svg><\/span> <span class="hielo-menu__label"><span class="hielo-menu__text/,
    );
    const dark = item(html, 'dark');
    expect(dark, 'swatch after the check, before the text').toMatch(
      /hielo-menu__check" aria-hidden="true"><\/span><span class="hielo-menu__lead hielo-menu__swatch" aria-hidden="true"[^>]*><\/span> <span class="hielo-menu__text/,
    );
    expect(dark, 'the swatch carries its colour').toMatch(
      /hielo-menu__swatch"[^>]*style="background-color: #1f2328;"/,
    );
  });
});

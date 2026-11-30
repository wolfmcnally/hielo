import { readFileSync } from 'node:fs';

import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Header from '../src/lib/layout/Header.svelte';
import Probe from './LayoutFoundationsProbe.svelte';

// ColumnLayout, Container, Header, ContentLayout and Divider on the server (Avatar, Link, List
// and TextContent have their own file; their stylesheet and manual checks are here): the native semantics
// each promises, regions only when given, and the caller's attributes kept.

const html = (props: Parameters<typeof render<typeof Probe>>[1]) =>
  render(Probe, props)
    .body.replace(/<!--[^]*?-->/g, '')
    .replace(/>\s+</g, '><');
const project = new URL('../../../', import.meta.url);

// The classes these components emit that carry a rule; the region wrappers need none.
const STYLED = [
  'hielo-avatar',
  'hielo-avatar__image',
  'hielo-avatar__image--pending',
  'hielo-column-layout',
  'hielo-column-layout--columns-1',
  'hielo-column-layout--columns-3',
  'hielo-column-layout--columns-4',
  'hielo-column-layout--dividers',
  'hielo-column-layout--no-gap',
  'hielo-column-layout__divider',
  'hielo-container',
  'hielo-container--fit-height',
  'hielo-container--media-side',
  'hielo-container--sticky-header',
  'hielo-container-query',
  'hielo-container__region--flush',
  'hielo-container__sticky-column',
  'hielo-content-layout',
  'hielo-content-layout--inset',
  'hielo-content-layout--limited',
  'hielo-content-layout--overlap',
  'hielo-divider',
  'hielo-divider--labelled',
  'hielo-divider--vertical',
  'hielo-divider__label',
  'hielo-header',
  'hielo-header--sticky',
  'hielo-header__actions',
  'hielo-header__description',
  'hielo-header__heading',
  'hielo-header__title-group',
  'hielo-link',
  'hielo-link--navigation',
  'hielo-link__external',
  'hielo-list',
  'hielo-list--divided',
  'hielo-list--item-padding-1',
  'hielo-list--item-padding-2',
  'hielo-list--item-padding-3',
  'hielo-list--item-padding-4',
  'hielo-list--item-padding-5',
  'hielo-list--item-padding-6',
  'hielo-list--plain',
  'hielo-list--size-1',
  'hielo-list--size-3',
  'hielo-list--size-4',
  'hielo-list--size-5',
  'hielo-list--size-6',
  'hielo-text-content',
];
const REGIONS = [
  'hielo-container__body',
  'hielo-container__footer',
  'hielo-container__header',
  'hielo-container__media',
  'hielo-content-layout__body',
  'hielo-content-layout__breadcrumbs',
  'hielo-content-layout__header',
  'hielo-content-layout__notifications',
  'hielo-content-layout__secondary-header',
];
const FAMILY =
  /\bhielo-(?:column-layout|container-query|container|header|content-layout|divider|avatar|link|list|text-content)(?:__[\w-]+|--[\w-]+)?\b/g;

describe('the foundational layout components on the server', () => {
  it('cap ColumnLayout on Grid, two columns by default, keeping its children as the items', () => {
    // Dropping the class drops the cap; wrapping each child would stop it being a grid item.
    expect(html({ props: { probe: 'columns' } })).toBe(
      '<div class="hielo-grid hielo-column-layout"><div>a</div><div>b</div><div>c</div></div>',
    );
    expect(html({ props: { probe: 'columns', columns: 4 } })).toContain(
      'class="hielo-grid hielo-column-layout hielo-column-layout--columns-4"',
    );
    expect(
      // @ts-expect-error a JavaScript caller can pass any count
      () => render(Probe, { props: { probe: 'columns', columns: 5 } }).body,
    ).toThrow(/ColumnLayout cannot show 5 columns/);
  });

  it('render only the Container regions given, in order, with no landmark', () => {
    expect(html({ props: { probe: 'container' } })).toBe(
      '<div class="hielo-container"><div class="hielo-container__header"><span>Head</span><span>More</span></div><div class="hielo-container__body"><p>Body</p></div><div class="hielo-container__footer"><button type="button">Save</button></div></div>',
    );
    expect(html({ props: { probe: 'container-body' } })).toBe(
      '<div class="hielo-container"><div class="hielo-container__body"><p>Body</p></div></div>',
    );
  });

  it('give Header the level asked for, its id, and the description and actions outside it', () => {
    // Actions inside the heading would join its accessible name; a wrong level breaks the outline.
    expect(html({ props: { probe: 'header' } })).toBe(
      '<div class="hielo-header"><div class="hielo-header__title-group"><h2 id="h" class="hielo-header__heading">Settings</h2><p class="hielo-header__description">Storage and access</p></div><div class="hielo-header__actions"><button type="button">Edit</button></div></div>',
    );
    expect(html({ props: { probe: 'header', level: 1 } })).toContain('<h1 id="h"');
    expect(html({ props: { probe: 'header', level: 6 } })).toContain('<h6 id="h"');
    expect(
      // @ts-expect-error a JavaScript caller can pass any level
      () => render(Probe, { props: { probe: 'header', level: 7 } }).body,
    ).toThrow(/Header cannot render level 7/);
  });

  it("mark only a sticky Header, guarding its offset and keeping the caller's own style", () => {
    // A dropped class or offset leaves it scrolling away; reserving inset-block-start would drop
    // an authored inset; an offset that ends or breaks the declaration would corrupt caller CSS.
    const root = (title: string, attributes: string) =>
      `<div ${attributes}><div class="hielo-header__title-group"><h2 class="hielo-header__heading">${title}</h2></div></div>`;
    expect(html({ props: { probe: 'sticky' } })).toBe(
      [
        root(
          'Activity',
          'class="hielo-header hielo-header--sticky" style="--_hielo-header-sticky-offset: 0.5rem;"',
        ),
        root('Archive', 'class="hielo-header hielo-header--sticky"'),
        root('Notes', 'class="hielo-header"'),
        root('Authored', 'style="inset-block-start: 3rem; color: red;" class="hielo-header"'),
        root(
          'Both',
          'style="inset-block-start: 3rem; --_hielo-header-sticky-offset: 1rem;" class="hielo-header hielo-header--sticky"',
        ),
        root('Injected', 'class="hielo-header hielo-header--sticky"'),
        root(
          'Nonsense',
          'class="hielo-header hielo-header--sticky" style="--_hielo-header-sticky-offset: nonsense;"',
        ),
        root(
          'Nested',
          'class="hielo-header hielo-header--sticky" style="--_hielo-header-sticky-offset: calc(var(--top, 0.5rem) + (4px * 2));"',
        ),
        root('Unterminated', 'style="color: red;" class="hielo-header hielo-header--sticky"'),
      ].join(''),
    );
  });

  it.each([
    'calc(',
    ')1px(',
    '0; position: static',
    '1rem !important',
    '1px }',
    '[1rem',
    '/* 1rem */',
    'url("a")',
    "'a'",
    '1\\2px',
    '   ',
  ])('drop a malformed sticky offset %j while keeping caller style', (stickyOffset) => {
    const children = createRawSnippet(() => ({ render: () => '<span>Activity</span>' }));
    const { body } = render(Header, {
      props: { sticky: true, stickyOffset, style: 'color: red', children },
    });
    expect(body).toContain('style="color: red;"');
    expect(body).not.toContain('--_hielo-header-sticky-offset');
  });

  it("nest inside the application's main without adding a landmark", () => {
    const body = html({ props: { probe: 'page' } });
    expect(body.match(/<(?:main|section|header|footer|aside|nav)\b/g)).toEqual(['<main']);
    expect(body.match(/\brole=/g)).toBeNull();
    expect(body).toContain(
      '<div class="hielo-content-layout"><div class="hielo-content-layout__header"><div class="hielo-header">',
    );
    expect(body).toContain(
      '</div><hr class="hielo-divider"/><div class="hielo-grid hielo-column-layout">',
    );
  });

  it('render Divider as a native rule with no manufactured role or focus stop', () => {
    expect(html({ props: { probe: 'divider' } })).toBe(
      '<hr aria-hidden="true" class="hielo-divider"/>',
    );
  });

  it("keep a caller's id, class, style, ARIA and data attributes on the root", () => {
    const body = html({ props: { probe: 'forward' } });
    for (const [id, block] of [
      ['cl', 'hielo-grid hielo-column-layout'],
      ['co', 'hielo-container'],
      ['he', 'hielo-header'],
      ['ct', 'hielo-content-layout'],
      ['di', 'hielo-divider'],
    ]) {
      const tag = new RegExp(`<\\w+ id="${id}"[^>]*>`).exec(body)?.[0] ?? '';
      expect(tag, id).toContain(`class="${block} mine"`);
      expect(tag, id).toContain(`data-probe="${id}"`);
      expect(tag, id).toContain(`aria-label="${id}"`);
      expect(tag, id).toMatch(/style="color: red;?"/);
    }
  });
});

describe('the foundational layout stylesheet and manual', () => {
  const css = readFileSync(new URL('../src/lib/layout/layout.css', import.meta.url), 'utf8');

  it('styles exactly the classes these components rely on', () => {
    // Inventory base and state rules, plus List modifiers whose rules belong to direct items.
    const selectors = [...css.replace(/\/\*[^]*?\*\//g, '').matchAll(/^([^{}]+)\{/gm)]
      .flatMap((match) => match[1]!.split(','))
      .map((selector) => {
        const rule = selector.trim();
        return (
          /^\.(hielo-[\w-]+)(?::[\w-]+)?$/.exec(rule)?.[1] ??
          /^\.hielo-column-layout--dividers > \.(hielo-column-layout__divider)$/.exec(rule)?.[1] ??
          /^\.(hielo-list--item-padding-[1-6]) > li$/.exec(rule)?.[1] ??
          /^\.(hielo-list--divided) > li \+ li$/.exec(rule)?.[1]
        );
      })
      .filter((name): name is string => name !== undefined && name.match(FAMILY)?.[0] === name);
    const rules = new Set(selectors);
    expect([...rules].sort()).toEqual(STYLED);
  });

  it("names only real classes in the manual's plain-HTML examples", () => {
    // Documented markup naming a class no component emits silently does nothing.
    const known = new Set([...STYLED, ...REGIONS]);
    for (const chapter of [
      'column_layout',
      'container',
      'header',
      'content_layout',
      'divider',
      'avatar',
      'link',
      'list',
      'text_content',
    ]) {
      const text = readFileSync(new URL(`docs/src/foundations/${chapter}.md`, project), 'utf8');
      const used = [...text.matchAll(FAMILY)].map((match) => match[0]);
      expect(used.length, chapter).toBeGreaterThan(0);
      expect(
        used.filter((name) => !known.has(name)),
        chapter,
      ).toEqual([]);
    }
  });
});

import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';

import SegmentedControlExample from '../../../apps/playground/src/primitives/SegmentedControlExample.svelte';
import CompactControlsProbe from './CompactControlsProbe.svelte';

// Resolve the playground's public import to source, as its Vite config does.
vi.mock('@wolfmcnally/hielo', async () => import('../src/lib/index.js'));

// Server markup is what a keyboard or screen reader user meets before hydration.
describe('compact controls on the server', () => {
  const body = render(CompactControlsProbe).body;

  it("describes a tooltip's control by the tooltip's own id", () => {
    const described = /<button[^>]*aria-describedby="([^"]+)"[^>]*>/.exec(body)?.[1];
    expect(described).toBeDefined();
    expect(body).toMatch(new RegExp(`<span[^>]*id="${described}"[^>]*role="tooltip"`));
  });

  it('renders mixed ButtonGroup item states and glyphs before hydration', () => {
    const items = [
      ...body.matchAll(/(<button[^>]*data-item-id="[^"]+"[^>]*>)(.*?)<\/button>/gs),
    ].map(([, tag, content]) => ({
      id: /data-item-id="([^"]+)"/.exec(tag!)?.[1],
      pressed: /aria-pressed="([^"]+)"/.exec(tag!)?.[1],
      glyph: /<path d="([^"]+)"/.exec(content!)?.[1],
    }));
    const edit = 'M10.5 2.5l3 3L6 13H3v-3z';
    const check = 'M3 8.5l3 3 7-7';
    expect(items, 'server ButtonGroup state and glyph for each item').toEqual([
      { id: 'action', pressed: undefined, glyph: edit },
      { id: 'unpressed', pressed: 'false', glyph: edit },
      { id: 'pressed', pressed: 'true', glyph: check },
      { id: 'fallback', pressed: 'true', glyph: edit },
    ]);
  });

  const authoredCase = (name: string) =>
    new RegExp(`<div data-case="${name}">(.*?)</div>`, 's')
      .exec(body)?.[1]
      ?.replace(/<!--.*?-->/gs, '');

  it.each([
    ['no provider', 'Quarterly report'],
    ['alias', 'דוח רבעוני'],
    ['exact extension', 'Bericht mit lateinischen Ziffern'],
    ['missing extension', 'English fallback'],
    ['missing', ''],
    ['sole variant', 'Einziger Text'],
    ['empty variant', 'Nonempty fallback'],
    ['empty string', ''],
    ['nested locale', 'Quartalsbericht'],
    ['nested messages', 'Quartalsbericht'],
    ['raw filename', 'Bericht &lt;final> &amp; notes.csv'],
  ])('renders both copies of the text for %s before hydration', (name, text) => {
    const html = authoredCase(name);
    expect(
      /<span[^>]*class="hielo-truncated-text[^"]*"[^>]*>(.*?)<\/span>/s.exec(html ?? '')?.[1],
      'the visible span uses the requested authored text',
    ).toBe(text);
    expect(
      /<span[^>]*role="tooltip"[^>]*>(.*?)<\/span>/s.exec(html ?? '')?.[1],
      'the tooltip repeats the same resolved text',
    ).toBe(text);
  });

  it('keeps inherited typed messages, formatting and plain tooltip content', () => {
    expect(body).toContain('aria-valuetext="Width 1.234"');
    expect(authoredCase('raw description')).toMatch(/>Review &lt;draft> &amp; notes<\/span>/);
    expect(authoredCase('snippet description')).toContain('<strong>Publishes the report</strong>');
  });

  it('names the segmented view from its localized visible caption before hydration', () => {
    const html = render(SegmentedControlExample, {
      props: { labels: { viewStatus: '表示形式：' } },
    }).body.replace(/<!--.*?-->/gs, '');
    const caption = /<span\b[^>]*>表示形式：<\/span>/.exec(html)?.[0] ?? '';
    const captionId = /\sid="([^"]+)"/.exec(caption)?.[1];
    const view = /<div\b[^>]*\srole="radiogroup"[^>]*>/.exec(html)?.[0] ?? '';

    expect(captionId, 'the localized caption has an ID').toBeTruthy();
    expect(
      /\saria-labelledby="([^"]+)"/.exec(view)?.[1],
      'the server radiogroup points to the localized caption',
    ).toBe(captionId);
    expect(view).not.toMatch(/\saria-label=/);
  });

  // Each radio of the group named `name`: its state, its own name and its content as the DOM
  // holds it, without the compiler's comment markers.
  const segments = (name: string) =>
    [
      ...body
        .split(`aria-label="${name}"`)[1]!
        .split('</div>')[0]!
        .matchAll(/(<button[^>]*role="radio"[^>]*>)(.*?)<\/button>/gs),
    ].map(([, tag, content]) => ({
      checked: /aria-checked="(\w+)"/.exec(tag!)?.[1],
      tabindex: /tabindex="(-?\d)"/.exec(tag!)?.[1],
      label: /aria-label="([^"]*)"/.exec(tag!)?.[1],
      content: content!.replace(/<!--.*?-->/gs, '').trim(),
    }));

  it('makes the selected segment, else the first enabled one, the only tab stop', () => {
    // Text segments hold their text alone: no icon element and no label of their own.
    expect(segments('View')).toEqual([
      { checked: 'false', tabindex: '-1', label: undefined, content: 'List' },
      { checked: 'true', tabindex: '0', label: undefined, content: 'Grid' },
    ]);
    expect(
      segments('Size')
        .filter((segment) => segment.tabindex === '0')
        .map((segment) => segment.content),
    ).toEqual(['Large']);
  });

  it('names an icon-only segment by its label and a segment with text by the text alone', () => {
    const theme = segments('Theme').map(({ label, content }) => ({
      label,
      text: content.replace(/<svg.*?<\/svg>/gs, '').trim(),
      decorative: /^<svg[^>]*aria-hidden="true"/.test(content),
    }));
    expect(theme, 'server segment names, texts and decorative icons').toEqual([
      { label: 'Dark', text: '', decorative: true },
      { label: undefined, text: 'System', decorative: true },
    ]);
  });

  it('renders a menubar of menu items with closed popups and one tab stop', () => {
    const items = [...body.matchAll(/<button[^>]*role="menuitem"[^>]*>/g)].map((match) => match[0]);
    expect(items.map((item) => /tabindex="(-?\d)"/.exec(item)?.[1])).toEqual(['0', '-1']);
    for (const item of items) {
      expect(item).toContain('aria-haspopup="menu"');
      expect(item).toContain('aria-expanded="false"');
    }
    expect(body).toMatch(/role="menubar"[^>]*aria-label="Editor"/);
  });
});

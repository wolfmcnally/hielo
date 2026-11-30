import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Probe, { type TextProbe } from './TextFoundationsProbe.svelte';

// Avatar, Link, List and TextContent on the server: the native elements and attributes the
// application gives them, kept; a name or decoration, never both; and an external link that says
// what it does.

const html = (probe: TextProbe) =>
  render(Probe, { props: { probe } })
    .body.replace(/<!--[^]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/ svelte-\w+/g, '')
    .replace(
      /<svg class="hielo-icon[^]*?<\/svg>/g,
      (svg) => `<icon ${/d="M9 2.5/.test(svg) ? 'external' : 'user'}/>`,
    );

describe('the text and identity components on the server', () => {
  it('make an Avatar an image with a name, or decorative, never both', () => {
    // Named and hidden reads as nothing; unnamed and exposed reads as stray initials. At most two
    // whole characters show, so an astral letter or a combining mark is never cut in half.
    expect(html('avatar')).toBe(
      '<span class="hielo-avatar" role="img" aria-label="Jane Doe">jd</span>' +
        '<span class="hielo-avatar" aria-hidden="true">Ä𐐀</span>' +
        '<span class="hielo-avatar" aria-hidden="true">e\u0301v</span>' +
        '<span class="hielo-avatar" aria-hidden="true"><icon user/></span>',
    );
  });

  it('shows Avatar initials while its server-rendered picture is pending and unnamed', () => {
    const [named, hidden, blank] = html('picture').match(/<span[^]*?<\/span>/g) ?? [];
    expect(named).toContain('role="img" aria-label="Astrid Holm">AH');
    expect(hidden).toContain('aria-hidden="true">AH');
    for (const avatar of [named, hidden]) {
      const image = avatar?.match(/<img[^>]*>/)?.[0];
      expect(image).toContain('hielo-avatar__image--pending');
      expect(image).toContain('src="/p.png"');
      expect(image).toContain('alt=""');
      expect(image).toContain('aria-hidden="true"');
    }
    expect(blank, 'a blank address renders a picture').toBe(
      '<span class="hielo-avatar" aria-hidden="true">AH</span>',
    );
  });

  it("pass a Link's own attributes through to the native a", () => {
    expect(html('link')).toBe(
      '<a href="/report.csv" rel="nofollow" download="report.csv" target="_self" class="hielo-link">Report</a>',
    );
  });

  it('describe an external link truthfully, after any description of the caller’s', () => {
    // A new-tab claim for a link that stays or downloads is false, and a missed _BLANK is a
    // silent new tab; a name in the content would vanish under the caller's aria-label, so the
    // claim is a description. Link never sets a rel, which would override a referrer policy.
    const body = html('external');
    expect(body.match(/<a [^>]*>/g)).toEqual([
      '<a href="https://example.com" target="_blank" aria-describedby="s1-external" class="hielo-link">',
      '<a href="https://example.com" rel="noopener" target="_self" aria-describedby="s2-external" class="hielo-link">',
      '<a href="https://example.com/a.csv" download="a.csv" aria-describedby="s3-external" class="hielo-link">',
      '<a href="https://example.com" aria-label="Guide" target="_blank" aria-describedby="note s4-external" class="hielo-link">',
      '<a href="https://example.com" target="_blank" aria-describedby="s5-external" class="hielo-link">',
      '<a href="https://example.com" target="_BLANK" aria-describedby="s6-external" class="hielo-link">',
      '<a href="https://example.com/a.csv" download="a.csv" target="_blank" aria-describedby="s7-external" class="hielo-link">',
      '<a href="/x" target="_blank" class="hielo-link">',
    ]);
    expect(
      [...body.matchAll(/<span id="(s\d)-external" hidden="">([^<]*)<\/span>/g)].map(
        (m) => `${m[1]} ${m[2]}`,
      ),
    ).toEqual([
      's1 Opens in a new tab',
      's2 External link',
      's3 External link',
      's4 Opens in a new tab',
      's5 Neuer Tab',
      's6 Opens in a new tab',
      's7 Opens in a new tab',
    ]);
    expect(body.match(/<icon external\/>/g)).toHaveLength(7);
  });

  it("render a List as the native list around the application's own items", () => {
    // A wrapper per item would make ul > div, which is not a list; plain needs its role back;
    // an ordered list keeps its own start and reversed.
    expect(html('list'), 'authored dividers must preserve the native list markup').toBe(
      '<ul class="hielo-list"><li>a</li><li>b</li></ul>' +
        '<ol start="3" reversed="" class="hielo-list hielo-list--plain hielo-list--size-4" role="list"><li>1</li></ol>' +
        '<ol type="A" start="3" class="hielo-list hielo-list--divided"><li>Choose</li><li>Save</li></ol>',
    );
  });

  it('render items as one native li each, with their regions in reading order', () => {
    // A wrapper between the list and its li is not a list; the ordered list's start stays; the
    // icon leads, actions follow the content on its row, and the secondary content comes last.
    // A region the list is not given renders no element of its own.
    const item = (id: string, name: string, note: string) =>
      `<li><div class="hielo-list-item"><div class="hielo-list-item__icon" aria-hidden="true"><i>${id}</i></div>` +
      `<div class="hielo-list-item__main"><div class="hielo-list-item__row">` +
      `<div class="hielo-list-item__content">${name}</div>` +
      `<div class="hielo-list-item__actions"><button>Edit ${name}</button></div></div>` +
      `<div class="hielo-list-item__secondary">${note}</div></div></div></li>`;
    const bare = (name: string) =>
      `<li><div class="hielo-list-item"><div class="hielo-list-item__main">` +
      `<div class="hielo-list-item__row"><div class="hielo-list-item__content">${name}</div>` +
      `</div></div></div></li>`;
    const body = html('divided-items');
    expect(
      body.indexOf('__content') < body.indexOf('__actions'),
      'actions render before the content',
    ).toBe(true);
    expect(body, 'the icon wrapper is exposed').toContain('__icon" aria-hidden="true"');
    expect(body.slice(body.indexOf('<ul')), 'an absent region renders a wrapper').not.toMatch(
      /__icon|__actions|__secondary/,
    );
    const items =
      `${item('a', 'Archive', 'After 30 days')}${item('e', 'Expire', 'After a year')}</ol>` +
      `<ul class="hielo-list">${bare('Archive')}${bare('Expire')}</ul>`;
    expect(html('items')).toBe(`<ol start="2" class="hielo-list">${items}`);
    expect(body, 'keyed dividers must preserve the native list markup').toBe(
      `<ol start="2" class="hielo-list hielo-list--divided">${items}`,
    );
  });

  it("apply a List's opt-in itemPadding modifier while keeping native direct li children", () => {
    const bare = (name: string) =>
      `<li><div class="hielo-list-item"><div class="hielo-list-item__main">` +
      `<div class="hielo-list-item__row"><div class="hielo-list-item__content">${name}</div>` +
      `</div></div></div></li>`;
    expect(html('padded-list')).toBe(
      '<ol start="3" class="hielo-list hielo-list--divided hielo-list--size-4 hielo-list--item-padding-3"><li>Choose</li><li>Save</li></ol>' +
        `<ol start="2" class="hielo-list hielo-list--divided hielo-list--item-padding-2">${bare('Archive')}${bare('Expire')}</ol>`,
    );
  });

  it("keep TextContent's prose elements exactly as the application wrote them", () => {
    expect(html('prose')).toBe(
      '<div class="hielo-text-content"><h3>Title</h3><p class="mine">Text with <code>code</code> and <a href="/x">a link</a>.</p><pre><code>x = 1</code></pre></div>',
    );
  });

  it("keep a caller's id, class, style, ARIA and data attributes on the root", () => {
    const body = html('forward');
    for (const [id, block] of [
      ['av', 'hielo-avatar'],
      ['li', 'hielo-link'],
      ['ls', 'hielo-list'],
      ['tc', 'hielo-text-content'],
    ]) {
      const tag = new RegExp(`<\\w+ id="${id}"[^>]*>`).exec(body)?.[0] ?? '';
      expect(tag, id).toContain(`class="${block} mine"`);
      expect(tag, id).toContain(`data-probe="${id}"`);
      expect(tag, id).toMatch(new RegExp(`(?:aria-label|title)="${id}"`));
      expect(tag, id).toMatch(/style="color: red;?"/);
    }
  });
});

import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Container from '../src/lib/layout/Container.svelte';

it('renders supplied media and its alternative before the header and body', () => {
  const media = createRawSnippet(() => ({
    render: () => '<img src="/sample.png" alt="Sample storage chart" />',
  }));
  const header = createRawSnippet(() => ({ render: () => '<h2>Storage</h2>' }));
  const children = createRawSnippet(() => ({ render: () => '<p>Usage</p>' }));
  const body = render(Container, { props: { media, header, children } })
    .body.replace(/<!--[^]*?-->/g, '')
    .replace(/>\s+</g, '><');
  expect(body).toBe(
    '<div class="hielo-container"><div class="hielo-container__media"><img src="/sample.png" alt="Sample storage chart" /></div><div class="hielo-container__header"><h2>Storage</h2></div><div class="hielo-container__body"><p>Usage</p></div></div>',
  );
});

it.each([
  ['headerPadding', 'header'],
  ['contentPadding', 'body'],
  ['footerPadding', 'footer'],
] as const)('makes only the requested %s region flush', (prop, region) => {
  const content = createRawSnippet(() => ({ render: () => '<p>Content</p>' }));
  const body = render(Container, {
    props: {
      media: content,
      header: content,
      children: content,
      footer: content,
      [prop]: 'none',
    },
  }).body;
  expect(body.match(/hielo-container__region--flush/g)).toHaveLength(1);
  expect(body).toContain(`class="hielo-container__${region} hielo-container__region--flush"`);
  expect(body).toContain('class="hielo-container__media"');
});

const media = createRawSnippet(() => ({ render: () => '<img src="/a.png" alt="A" />' }));
const header = createRawSnippet(() => ({ render: () => '<h2>H</h2>' }));
const children = createRawSnippet(() => ({ render: () => '<p>B</p>' }));
const footer = createRawSnippet(() => ({ render: () => '<p>F</p>' }));
const style = 'color: red';

// Lock down the authored markup and style independently of Svelte's block hydration markers.
function markup(html: string) {
  return html.replace(/<!--[^]*?-->/g, '').replace(/>\s+</g, '><');
}
it.each([
  [
    'empty',
    { style },
    '<!--[--><div style="color: red" class="hielo-container"><!--[-1--><!--]--> <!--[-1--><!--]--> <!--[-1--><!--]--> <!--[-1--><!--]--></div><!--]-->',
  ],
  [
    'top media',
    { media, header, children, footer, style },
    '<!--[--><div style="color: red" class="hielo-container"><!--[0--><div class="hielo-container__media"><img src="/a.png" alt="A" /><!----></div><!--]--> <!--[0--><div class="hielo-container__header"><h2>H</h2><!----></div><!--]--> <!--[0--><div class="hielo-container__body"><p>B</p><!----></div><!--]--> <!--[0--><div class="hielo-container__footer"><p>F</p><!----></div><!--]--></div><!--]-->',
  ],
  [
    'flush regions',
    {
      header,
      children,
      footer,
      headerPadding: 'none',
      contentPadding: 'none',
      footerPadding: 'none',
      style,
    },
    '<!--[--><div style="color: red" class="hielo-container"><!--[-1--><!--]--> <!--[0--><div class="hielo-container__header hielo-container__region--flush"><h2>H</h2><!----></div><!--]--> <!--[0--><div class="hielo-container__body hielo-container__region--flush"><p>B</p><!----></div><!--]--> <!--[0--><div class="hielo-container__footer hielo-container__region--flush"><p>F</p><!----></div><!--]--></div><!--]-->',
  ],
  [
    'fitHeight',
    { fitHeight: true, children, style },
    '<!--[--><div style="color: red" class="hielo-container hielo-container--fit-height"><!--[-1--><!--]--> <!--[-1--><!--]--> <!--[0--><div class="hielo-container__body" tabindex="0"><p>B</p><!----></div><!--]--> <!--[-1--><!--]--></div><!--]-->',
  ],
  [
    'top, flush and fitHeight',
    {
      fitHeight: true,
      media,
      header,
      children,
      footer,
      contentPadding: 'none',
      footerPadding: 'none',
      style,
    },
    '<!--[--><div style="color: red" class="hielo-container hielo-container--fit-height"><!--[0--><div class="hielo-container__media"><img src="/a.png" alt="A" /><!----></div><!--]--> <!--[0--><div class="hielo-container__header"><h2>H</h2><!----></div><!--]--> <!--[0--><div class="hielo-container__body hielo-container__region--flush" tabindex="0"><p>B</p><!----></div><!--]--> <!--[0--><div class="hielo-container__footer hielo-container__region--flush"><p>F</p><!----></div><!--]--></div><!--]-->',
  ],
  [
    'side without media',
    { mediaPosition: 'side', mediaWidth: '12rem', header, children, footer, style },
    '<!--[--><div style="color: red" class="hielo-container"><!--[-1--><!--]--> <!--[0--><div class="hielo-container__header"><h2>H</h2><!----></div><!--]--> <!--[0--><div class="hielo-container__body"><p>B</p><!----></div><!--]--> <!--[0--><div class="hielo-container__footer"><p>F</p><!----></div><!--]--></div><!--]-->',
  ],
  [
    'a width with top media',
    { mediaWidth: '12rem', media, header, children, footer, style },
    '<!--[--><div style="color: red" class="hielo-container"><!--[0--><div class="hielo-container__media"><img src="/a.png" alt="A" /><!----></div><!--]--> <!--[0--><div class="hielo-container__header"><h2>H</h2><!----></div><!--]--> <!--[0--><div class="hielo-container__body"><p>B</p><!----></div><!--]--> <!--[0--><div class="hielo-container__footer"><p>F</p><!----></div><!--]--></div><!--]-->',
  ],
] as const)('keeps the authored markup of %s', (_name, props, expected) => {
  expect(markup(render(Container, { props }).body)).toBe(markup(expected));
});

it('keeps the exact default markup for side media given as null', () => {
  // Conditional snippet composition in JavaScript can pass null for an absent snippet.
  const props = {
    media: null as never,
    mediaPosition: 'side' as const,
    header,
    children,
    footer,
    style,
  };
  expect(markup(render(Container, { props }).body)).toBe(
    '<div style="color: red" class="hielo-container"><div class="hielo-container__header"><h2>H</h2></div><div class="hielo-container__body"><p>B</p></div><div class="hielo-container__footer"><p>F</p></div></div>',
  );
});

it('lays side media out as a column with one row per region and the caller style kept', () => {
  const body = render(Container, {
    props: { media, header, children, footer, mediaPosition: 'side', mediaWidth: '12rem', style },
  })
    .body.replace(/<!--[^]*?-->/g, '')
    .replace(/>\s+</g, '><');
  expect(body).toBe(
    '<div style="color: red; --_hielo-container-rows: auto minmax(0, 1fr) auto; --_hielo-container-media-width: 12rem" class="hielo-container hielo-container--media-side"><div class="hielo-container__media"><img src="/a.png" alt="A" /></div><div class="hielo-container__header"><h2>H</h2></div><div class="hielo-container__body"><p>B</p></div><div class="hielo-container__footer"><p>F</p></div></div>',
  );
});

it.each([
  ['header and footer only', { header, footer }, 'auto auto'],
  ['content only, fitted', { children, fitHeight: true }, 'minmax(0, 1fr)'],
  ['media alone', {}, 'auto'],
] as const)('gives side media one row per region: %s', (_name, props, rows) => {
  const { body } = render(Container, { props: { ...props, media, mediaPosition: 'side' } });
  expect(body).toContain(`style="--_hielo-container-rows: ${rows};"`);
  if ('fitHeight' in props) expect(body).toMatch(/hielo-container__body" tabindex="0"/);
});

it.each([
  '12rem; color: red',
  'red !important',
  '1px }',
  '/* 3rem */',
  'calc(',
  'calc(1px))',
  ')1px(',
  'url("a")',
  "'a'",
  '1\\2px',
])('drops a side width %j that could end, quote or escape its declaration', (mediaWidth) => {
  const { body } = render(Container, {
    props: { media, children, mediaPosition: 'side', mediaWidth, style },
  });
  expect(body).toContain('style="color: red; --_hielo-container-rows: minmax(0, 1fr);"');
  expect(body).not.toContain('media-width');
});

it('keeps the rows and the caller style of a partial side Container whose width is unterminated', () => {
  const { body } = render(Container, {
    props: { media, header, children, mediaPosition: 'side', mediaWidth: 'calc(', style },
  });
  expect(body).toContain('style="color: red; --_hielo-container-rows: auto minmax(0, 1fr);"');
});

it('writes a balanced calculation as the side width, after the rows', () => {
  const { body } = render(Container, {
    props: { media, children, mediaPosition: 'side', mediaWidth: 'calc(2rem + (10% - 1px))' },
  });
  expect(body).toContain(
    'style="--_hielo-container-rows: minmax(0, 1fr); --_hielo-container-media-width: calc(2rem + (10% - 1px))"',
  );
});

it('writes the sticky offset after the caller style only when there is a sticky header', () => {
  const stickyHeaderOffset = 'calc(1rem + 4px)';
  const { body } = render(Container, {
    props: { style, header, stickyHeader: true, stickyHeaderOffset },
  });
  expect(body).toContain('style="color: red; --_hielo-container-header-offset: calc(1rem + 4px);"');
  expect(render(Container, { props: { header, stickyHeaderOffset } }).body).not.toContain(
    'container-header-offset',
  );
  expect(
    render(Container, { props: { stickyHeader: true, stickyHeaderOffset } }).body,
  ).not.toContain('container-header-offset');
});

it.each(['1rem; color: red', 'calc(1rem'])(
  'rejects unsafe sticky offset %j',
  (stickyHeaderOffset) => {
    const body = render(Container, {
      props: { header, stickyHeader: true, stickyHeaderOffset },
    }).body;
    expect(body).toContain('hielo-container--sticky-header');
    expect(body).not.toContain('container-header-offset');
  },
);

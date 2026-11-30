import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import ContentLayout, { type ContentLayoutProps } from '../src/lib/layout/ContentLayout.svelte';

const markup = (props: ContentLayoutProps) =>
  render(ContentLayout, { props }).body.replace(/<!--[^>]*-->/g, '');

it('forwards the page wrapper styles and gives the header and body a shared width cap', () => {
  const header = createRawSnippet(() => ({ render: () => '<h1>Storage</h1>' }));
  const children = createRawSnippet(() => ({ render: () => '<p>Usage</p>' }));
  const body = markup({ header, children, maxContentWidth: '60rem', style: 'color: red' });
  expect(body).toContain('class="hielo-content-layout hielo-content-layout--limited"');
  expect(body).toContain('color: red');
  expect(body).toContain('--_hielo-content-max: 60rem');
  expect(body).toContain('class="hielo-content-layout__header"');
  expect(body).toContain('class="hielo-content-layout__body"');
  expect(body).not.toContain('hielo-content-layout__notifications');
  expect(body).not.toContain('hielo-content-layout__breadcrumbs');
  expect(body, 'omitting the secondary header leaves no wrapper').not.toContain(
    'hielo-content-layout__secondary-header',
  );
});

it('renders the authored content in each of the five ordered regions', () => {
  const notifications = createRawSnippet(() => ({ render: () => '<p>Maintenance</p>' }));
  const breadcrumbs = createRawSnippet(() => ({ render: () => '<nav>Storage</nav>' }));
  const header = createRawSnippet(() => ({ render: () => '<h1>Objects</h1>' }));
  const secondaryHeader = createRawSnippet(() => ({ render: () => '<h2>Daily totals</h2>' }));
  const children = createRawSnippet(() => ({ render: () => '<p>Usage</p>' }));
  const body = markup({ notifications, breadcrumbs, header, secondaryHeader, children });
  expect(
    [...body.matchAll(/<div class="hielo-content-layout__([\w-]+)">(.*?)<\/div>/g)].map(
      ([, region, content]) => [region, content],
    ),
    'each neutral region wraps its own content in reading order',
  ).toEqual([
    ['notifications', '<p>Maintenance</p>'],
    ['breadcrumbs', '<nav>Storage</nav>'],
    ['header', '<h1>Objects</h1>'],
    ['secondary-header', '<h2>Daily totals</h2>'],
    ['body', '<p>Usage</p>'],
  ]);
});

it('renders a secondary header independently of the page header', () => {
  const secondaryHeader = createRawSnippet(() => ({ render: () => '<h2>Daily totals</h2>' }));
  const children = createRawSnippet(() => ({ render: () => '<p>Usage</p>' }));
  const body = markup({ secondaryHeader, children });
  expect(body, 'the secondary header renders without a page header').toContain(
    '<div class="hielo-content-layout__secondary-header"><h2>Daily totals</h2></div>',
  );
  expect(body).not.toContain('class="hielo-content-layout__header"');
});

it('renders just the body with the default width', () => {
  const children = createRawSnippet(() => ({ render: () => '<p>Usage</p>' }));
  const body = markup({ children });
  expect(body).toContain('class="hielo-content-layout"');
  expect(body).not.toContain('--_hielo-content-max');
  expect(
    [...body.matchAll(/class="hielo-content-layout__([\w-]+)"/g)].map((match) => match[1]),
  ).toEqual(['body']);
});

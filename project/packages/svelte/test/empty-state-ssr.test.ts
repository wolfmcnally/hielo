import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import EmptyStateProbe from './EmptyStateProbe.svelte';

// The contract is the element markup. Svelte's private hydration comments and scoped-style
// class hashes are stripped; whitespace is kept, so a stray separator is caught.
const body = render(EmptyStateProbe)
  .body.replace(/<!--.*?-->/gs, '')
  .replace(/ svelte-[a-z0-9]+/g, '');
// The whole empty state element of one case, so content that escapes it fails.
const state = (name: string) =>
  body.match(new RegExp(`<section data-case="${name}">(.*?)</section>`, 's'))?.[1];
const STATE = '<div class="hielo-state hielo-empty-state">';

it('renders supplied content inside the state, between the description and the action', () => {
  expect(state('both')).toBe(
    `${STATE}<h3 class="hielo-state__heading">No stations</h3> ` +
      '<p class="hielo-state__description">Nothing stored yet.</p> ' +
      '<div class="hielo-state__description">Read <a href="/stations">about stations</a>.</div>' +
      '<button>Add station</button></div>',
  );
});

it('holds block content in a div without an empty description paragraph', () => {
  expect(state('content-only')).toBe(
    `${STATE}<h3 class="hielo-state__heading">No matches</h3>  ` +
      '<div class="hielo-state__description"><ul><li>Check the spelling</li></ul></div></div>',
  );
});

// Byte-equal, comments aside, to the markup before supplied content existed.
it('leaves the markup unchanged when no content is supplied', () => {
  expect(state('default')).toBe(
    `${STATE}<h3 class="hielo-state__heading">No stations</h3> ` +
      '<p class="hielo-state__description">Nothing stored yet.</p> <button>Add station</button></div>',
  );
  expect(state('heading-only')).toBe(
    `${STATE}<h3 class="hielo-state__heading">No resources</h3>  </div>`,
  );
});

// Decorative: hidden, unnamed and first, so the heading stays available as the state's name.
it('draws a decorative icon before the heading', () => {
  expect(state('icon')).toMatch(
    new RegExp(
      `^${STATE}<svg class="hielo-icon hielo-icon--large hielo-state__icon" [^>]*aria-hidden="true"[^>]*>` +
        '.*</svg><h3 class="hielo-state__heading">No stations</h3> ',
    ),
  );
  expect(state('icon')).not.toMatch(/role=|aria-label=/);
});

it('draws nothing in place of a name no icon layer defines', () => {
  expect(state('unknown-icon')).toBe(
    `${STATE}<h3 class="hielo-state__heading">No stations</h3> ` +
      '<p class="hielo-state__description">Nothing stored yet.</p> </div>',
  );
});

// A provider may define any string, the empty one included.
it("draws a provider's glyph for an empty name", () => {
  expect(state('provider-empty-key')).toMatch(
    /^<div class="hielo-state hielo-empty-state"><svg class="hielo-icon hielo-icon--large hielo-state__icon" [^>]*><circle cx="8" cy="8" r="3"><\/circle><\/svg><h3/,
  );
});

it('names the outer element as a region by its own heading when opted in', () => {
  const first = state('region-first');
  const second = state('region-second');
  const firstId = first?.match(
    /^<div class="hielo-state hielo-empty-state" role="region" aria-labelledby="([^"]+)">/,
  )?.[1];
  const secondId = second?.match(
    /^<div class="hielo-state hielo-empty-state" role="region" aria-labelledby="([^"]+)">/,
  )?.[1];
  expect(firstId).toBeTruthy();
  expect(secondId).toBeTruthy();
  expect(firstId).not.toBe(secondId);
  const escapedFirstId = firstId!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  expect(first).toMatch(
    new RegExp(
      `^<div class="hielo-state hielo-empty-state" role="region" aria-labelledby="${escapedFirstId}">` +
        '<svg class="hielo-icon hielo-icon--large hielo-state__icon" [^>]*aria-hidden="true"[^>]*>' +
        '.*</svg>' +
        `<h2 id="${escapedFirstId}" class="hielo-state__heading">No stations</h2> ` +
        '<p class="hielo-state__description">Nothing stored yet\\.</p> ' +
        '<div class="hielo-state__description">Read <a href="/stations">about stations</a>\\.</div>' +
        '<button>Add station</button></div>$',
    ),
  );
  expect(second).toBe(
    `<div class="hielo-state hielo-empty-state" role="region" aria-labelledby="${secondId}">` +
      `<h3 id="${secondId}" class="hielo-state__heading">No matches</h3>  </div>`,
  );
});

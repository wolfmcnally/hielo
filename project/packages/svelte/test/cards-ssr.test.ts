import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Probe, { type CardsProbeKind } from './CardsProbe.svelte';

// ItemCard and Cards on the server: a card named by its own heading, with its sections, selection
// and actions in place; and a card list that shows the controller's page, follows the
// preferences, explains an empty result and names every card.

const html = (probe: CardsProbeKind) =>
  render(Probe, { props: { probe } })
    .body.replace(/<!--[^]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/ class="svelte-\w+"/g, '')
    .replace(/ svelte-\w+/g, '');
const list = (body: string) =>
  /<ul class="hielo-grid hielo-cards__list"[^]*?<\/ul>/.exec(body)?.[0];
const headings = (body: string) => [...body.matchAll(/<h3 id="([^"]+)"[^>]*>([^<]*)</g)];
const labels = (body: string) =>
  [...body.matchAll(/<input type="checkbox" name="[^"]+"[^>]*aria-label="([^"]+)"/g)].map(
    (match) => match[1],
  );

describe('ItemCard on the server', () => {
  it('is an article named by its heading, with its selection, actions and sections', () => {
    // An unlabelled article is an anonymous region; actions inside the heading join its name.
    expect(html('card')).toBe(
      '<article class="hielo-item-card" aria-labelledby="s1-title" data-selected=""><div class="hielo-item-card__head"><input type="checkbox" class="hielo-selection" checked="" aria-label="Select a.csv"/><div class="hielo-header hielo-item-card__header"><div class="hielo-header__title-group"><h3 id="s1-title" class="hielo-header__heading">a.csv</h3></div><div class="hielo-header__actions"><button type="button">Open</button></div></div></div><dl class="hielo-item-card__sections"><div class="hielo-item-card__section"><dt>Kind</dt><dd>csv</dd></div><div class="hielo-item-card__section"><dt>Size</dt><dd>2 KB</dd></div></dl></article>' +
        '<article class="hielo-item-card" aria-labelledby="s3-title"><div class="hielo-item-card__head"><div class="hielo-header hielo-item-card__header"><div class="hielo-header__title-group"><h3 id="s3-title" class="hielo-header__heading">Plain</h3></div></div></div></article>',
    );
  });
});

describe('Cards on the server', () => {
  it("shows the controller's page as named cards, with the sections the preferences show", () => {
    // A list that ignored the page or the preferences would show five cards, the hidden owner,
    // or the sections in their declared order.
    const cards = list(html('cards'))!;
    expect(cards).toMatch(
      /^<ul class="hielo-grid hielo-cards__list" role="list" tabindex="-1" aria-label="Objects">/,
    );
    expect(headings(cards).map((match) => match[2])).toEqual(['a.csv', 'b.csv', 'c.csv']);
    for (const [, id] of headings(cards)) {
      expect(cards).toContain(`<article class="hielo-item-card" aria-labelledby="${id}">`);
    }
    expect([...cards.matchAll(/<dt>([^<]*)<\/dt>/g)].map((match) => match[1])).toEqual([
      'Size',
      'Kind',
      'Size',
      'Kind',
      'Size',
      'Kind',
    ]);
    expect(labels(cards)).toEqual(['Select a.csv', 'Select b.csv', 'Select c.csv']);
  });

  it("disables the card the controller disables, with the application's reason", () => {
    // A checkbox that looked selectable while the controller refuses it would mislead.
    const cards = list(html('cards'))!;
    expect(cards).toMatch(
      /aria-label="Select b.csv" aria-disabled="true" aria-describedby="(s\d+-reason)"\/><span class="hielo-visually-hidden" id="\1">Locked<\/span>/,
    );
    expect(cards.match(/aria-disabled="true"/g)).toHaveLength(1);
  });

  it('explains an empty result in place of the list', () => {
    // An empty grid says nothing; the no-matches view offers the way back.
    const none = html('nomatch');
    expect(list(none)).toBeUndefined();
    expect(none).toContain('No matches');
    expect(none).toMatch(
      /<button[^>]*><span class="hielo-button__label hielo-no-select">Clear filters<\/span>/,
    );
    const empty = html('empty');
    expect(list(empty)).toBeUndefined();
    expect(empty).toContain('No resources');
    expect(empty).not.toContain('Clear filters');
  });

  it('shows a filter the controller applies, even with no filter definitions', () => {
    // Otherwise the cards are silently narrowed with no visible filter and no way to clear it.
    const body = html('external');
    expect(body).toContain('aria-label="Remove filter kind is log"');
    expect(headings(list(body)!).map((match) => match[2])).toEqual(['b.csv', 'd.csv']);
  });

  it('names a card with no title text by its id, and works with no sections', () => {
    // An empty name leaves both the article and its checkbox unnamed.
    const body = html('untitled');
    const [first, bare] = [
      ...body.matchAll(/<ul class="hielo-grid hielo-cards__list"[^]*?<\/ul>/g),
    ].map((match) => match[0]);
    expect(headings(first!).map((match) => match[2])).toEqual(['a', 'b', 'c']);
    expect(labels(first!)).toEqual(['Select a', 'Select b', 'Select c']);
    expect(headings(bare!).map((match) => match[2])).toEqual(['a', 'b', 'c']);
    expect(bare).not.toContain('<dl');
  });

  it('names a card whose title is a custom cell by its label, even when the cell is blank', () => {
    // A link or blank snippet as the only heading content leaves the article named by the
    // snippet alone, or unnamed, while its checkbox has a name.
    const cards = list(html('custom'))!;
    const articles = [...cards.matchAll(/<article [^>]*>/g)].map((match) => match[0]);
    expect(articles).toEqual([
      '<article class="hielo-item-card" aria-label="Object a">',
      '<article class="hielo-item-card" aria-label="Object b">',
      '<article class="hielo-item-card" aria-label="Object c">',
    ]);
    expect(cards).toContain('class="hielo-header__heading"><a href="/objects/a">a.csv</a></h3>');
    expect(labels(cards)).toEqual(['Select Object a', 'Select Object b', 'Select Object c']);
  });
});

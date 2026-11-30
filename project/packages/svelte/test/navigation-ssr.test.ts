import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import NavigationProbe from './NavigationProbe.svelte';

type Variant =
  | 'breadcrumbs'
  | 'tabs'
  | 'expandable'
  | 'decorated'
  | 'pairs'
  | 'pairs-grouped'
  | 'pairs-labelledby'
  | 'panels';
const html = (variant: Variant) =>
  render(NavigationProbe, { props: { variant } }).body.replace(/<!--[^>]*-->/g, '');

// Every opening tag whose attributes match `pattern`, as attribute maps, in document order.
function tags(markup: string, pattern: RegExp): Record<string, string>[] {
  return [...markup.matchAll(/<([a-z0-9]+)(\s[^>]*)?>/g)]
    .filter((m) => pattern.test(m[0]))
    .map((m) => ({
      tag: m[1]!,
      ...Object.fromEntries(
        [...(m[2] ?? '').matchAll(/\s([\w-]+)(?:="([^"]*)")?/g)].map((a) => [a[1]!, a[2] ?? '']),
      ),
    }));
}

describe('breadcrumb group', () => {
  const markup = html('breadcrumbs');
  // The visible path is the first list; the second is the hidden measuring copy.
  const visible = markup.slice(0, markup.indexOf('aria-hidden="true" inert'));

  it('is a named landmark whose last item is the current page, not a link', () => {
    expect(markup).toMatch(/<nav[^>]*aria-label="Breadcrumbs"/);
    expect(
      [...visible.matchAll(/<a[^>]*href="([^"]+)"/g)].map((m) => m[1]),
      'the current page was rendered as a link, or an ancestor was not',
    ).toEqual(['#/', '#/stations', '#/stations/logs']);
    expect(visible).toMatch(/<span[^>]*aria-current="page"[^>]*>q3\.csv<\/span>/);
  });

  it('collapses nothing before it can measure', () => {
    expect(visible, 'the server collapsed items it cannot measure').not.toContain('Show path');
    expect(tags(visible, /hielo-breadcrumbs__item/)).toHaveLength(4);
  });
});

describe('tabs', () => {
  const markup = html('tabs');
  const lists = markup.split('role="tablist"').slice(1);

  it('wires every tab to its own panel and back', () => {
    for (const list of lists) {
      const tabs = tags(list, /role="tab"/);
      const panels = tags(list, /role="tabpanel"/);
      expect(panels).toHaveLength(tabs.length);
      tabs.forEach((tab, i) => {
        expect(tab['aria-controls'], 'a tab controls no panel').toBe(panels[i]!.id);
        expect(panels[i]!['aria-labelledby'], 'a panel is not named by its tab').toBe(tab.id);
      });
    }
  });

  it('selects the first enabled tab for an unknown id, and the chosen tab otherwise', () => {
    const state = (list: string) =>
      tags(list, /role="tab"/).map((tab) => [
        tab['aria-selected'],
        tab.tabindex,
        tab['aria-disabled'],
      ]);
    expect(state(lists[0]!), 'a disabled first tab was selected or reachable').toEqual([
      ['false', '-1', 'true'],
      ['true', '0', undefined],
      ['false', '-1', undefined],
    ]);
    expect(state(lists[1]!)).toEqual([
      ['false', '-1', undefined],
      ['true', '0', undefined],
    ]);
  });

  it('renders only the active panel content and hides the rest', () => {
    expect(lists[0]).toContain('Second panel');
    expect(lists[0], 'an inactive panel rendered its content').not.toMatch(
      /First panel|Third panel/,
    );
    expect(tags(lists[0]!, /role="tabpanel"/).map((panel) => 'hidden' in panel)).toEqual([
      true,
      false,
      true,
    ]);
  });
});

describe('expandable section', () => {
  const markup = html('expandable');

  it('puts a disclosure button in the heading that controls the hidden content', () => {
    const buttons = tags(markup, /aria-expanded/);
    expect(buttons.map((b) => [b.tag, b.type, b['aria-expanded']])).toEqual([
      ['button', 'button', 'false'],
      ['button', 'button', 'true'],
    ]);
    expect(markup).toMatch(/<h3[^>]*><button/);
    expect(markup).toMatch(/<h4[^>]*><button/);
    const regions = buttons.map((b) => tags(markup, new RegExp(`id="${b['aria-controls']}"`))[0]);
    expect(
      regions.map((r) => r && 'hidden' in r),
      'the content does not follow the state',
    ).toEqual([true, false]);
    expect(markup, 'collapsed content was not kept in the page').toContain('Hidden body');
  });

  it('keeps the plain heading and adds no header wrapper or description reference', () => {
    expect(
      tags(markup, /hielo-expandable__heading/).map((h) => h.tag),
      'a plain section lost its own heading',
    ).toEqual(['h3', 'h4']);
    expect(markup, 'a plain section gained a header wrapper').not.toContain('hielo-header');
    expect(markup).not.toContain('aria-label=');
    expect(markup, 'a plain section gained a description reference').not.toContain(
      'aria-describedby',
    );
  });
});

describe('expandable section with a header description and actions', () => {
  const markup = html('decorated');
  // Each section's markup, from its root to the next one's.
  const sections = markup.split(/class="hielo-expandable[ "]/).slice(1);
  const trigger = (section: string) => tags(section, /aria-expanded/)[0]!;
  const element = (section: string, id: string) =>
    section.match(new RegExp(`<([a-z]+)[^>]*id="${id}"[^>]*>(.*?)</\\1>`))?.[2];

  it('keeps the description and actions outside the disclosure button and its heading', () => {
    expect(sections).toHaveLength(3);
    const [described] = sections;
    const button = described!.match(/<button[^>]*aria-expanded[^>]*>(.*?)<\/button>/)![1]!;
    expect(button.replace(/<[^>]*>/g, '').trim(), 'the button holds more than its header').toBe(
      'Described',
    );
    const heading = described!.match(/<h3[^>]*>(.*?)<\/h3>/)![1]!;
    expect(heading, 'the description or action is inside the heading').not.toMatch(
      /First description|First action/,
    );
    expect(described).toContain('First description');
    expect(described).toMatch(/<button type="button">First action<\/button>/);
  });

  it('makes the explicit label the name of only the button that receives it', () => {
    expect(sections.map((section) => trigger(section)['aria-label'])).toEqual([
      'Described settings',
      undefined,
      undefined,
    ]);
  });

  it("names each section's own description as its button's accessible description", () => {
    const ids = sections.slice(0, 2).map((section) => trigger(section)['aria-describedby']);
    expect(new Set(ids).size, 'two sections share a description id').toBe(2);
    expect(ids.map((id, at) => element(sections[at]!, id!))).toEqual([
      'First description',
      'Second description',
    ]);
  });

  it('refers to no description when only actions are given, and keeps the body hidden', () => {
    const acting = sections[2]!;
    expect(trigger(acting), 'an actions-only section refers to a description').not.toHaveProperty(
      'aria-describedby',
    );
    expect(acting).not.toContain('hielo-header__description');
    expect(acting, 'an actions-only section dropped its action').toMatch(
      /class="hielo-header__actions"><button type="button">Third action<\/button>/,
    );
    expect(sections[1], 'a description-only section has an actions region').not.toContain(
      'hielo-header__actions',
    );
    const content = tags(acting, new RegExp(`id="${trigger(acting)['aria-controls']}"`))[0]!;
    expect('hidden' in content, 'the collapsed body is shown').toBe(true);
  });
});

describe('key-value pairs', () => {
  const markup = html('pairs');

  it('pairs each label with its value in a description list', () => {
    expect([...markup.matchAll(/<dt[^>]*>([^<]*)<\/dt>\s*<dd/g)].map((m) => m[1])).toEqual([
      'Station ID',
      'Region',
      'Status',
    ]);
    expect(markup).toMatch(/<dl[^>]*hielo-column-layout/);
    expect(markup.trimStart(), 'an unnamed list was wrapped').toMatch(
      /^<dl[^>]*hielo-column-layout/,
    );
  });

  it('names the copy button after its label, only for a text value marked copy', () => {
    const copies = tags(markup, /aria-label="Copy /).map((b) => b['aria-label']);
    expect(copies, 'a copy button is missing, unnamed or on a snippet value').toEqual([
      'Copy Station ID',
    ]);
    expect(markup).toContain('<strong>Running</strong>');
  });
});

describe('grouped and named key-value pairs', () => {
  it('renders a group as a heading followed by a description list of its pairs', () => {
    const markup = html('pairs-grouped');
    const group = markup.match(
      /<div class="hielo-key-value-pairs__group">\s*<h3[^>]*>\s*Ownership\s*<\/h3>\s*<dl[^>]*>([\s\S]*?)<\/dl>\s*<\/div>/,
    );
    expect(group, 'the group is not a titled item holding a list').not.toBeNull();
    expect(
      [...group![1]!.matchAll(/<dt[^>]*>([^<]*)<\/dt>/g)].map((m) => m[1]),
      'the group does not hold its own pairs',
    ).toEqual(['Team', 'Account']);
    expect(
      tags(group![1]!, /aria-label="Copy /).map((b) => b['aria-label']),
      'a grouped pair lost its copy button',
    ).toEqual(['Copy Account']);
    expect(markup.indexOf('Environment')).toBeLessThan(markup.indexOf('Ownership'));
    expect(markup, 'a pair carrying an items field was taken for a group').toMatch(
      /<dt[^>]*>Owner<\/dt>\s*<dd[^>]*>ops<\/dd>/,
    );
  });

  it('names the list through a group around it, by label or by reference', () => {
    const labelled = tags(html('pairs-grouped'), /role="group"/);
    expect(
      labelled.map((g) => [g.tag, g['aria-label']]),
      'the label is not on a group around the list',
    ).toEqual([['div', 'Station tags']]);
    const referenced = tags(html('pairs-labelledby'), /role="group"/);
    expect(
      referenced.map((g) => g['aria-labelledby']),
      'the reference did not reach the group',
    ).toEqual(['tags-heading']);
    expect(html('pairs-grouped'), 'the group does not wrap the grid').toMatch(
      /role="group"[^>]*>\s*<div[^>]*hielo-key-value-pairs/,
    );
  });
});

describe('drawer and split panel', () => {
  const markup = html('panels');

  it('renders an open drawer as a named, non-modal region and a closed one not at all', () => {
    expect(markup).not.toContain('Closed body');
    const drawer = tags(markup, /hielo-drawer/)[0]!;
    expect(drawer.tag).toBe('aside');
    expect(markup).toMatch(new RegExp(`id="${drawer['aria-labelledby']}"[^>]*>Help<`));
    expect(markup, 'the drawer made something inert').not.toMatch(/<[^>]*\sinert[\s>]/);
    expect(markup, 'the drawer is modal').not.toMatch(/aria-modal|role="dialog"/);
  });

  it('gives the separator a clamped value, a valid range and the panel heading as its name', () => {
    const separator = tags(markup, /role="separator"/)[0]!;
    expect(
      [separator['aria-valuenow'], separator['aria-valuemin'], separator['aria-valuemax']],
      'the requested size was not clamped to the bounds',
    ).toEqual(['600', '200', '600']);
    const panel = tags(markup, /hielo-split-panel__panel/)[0]!;
    expect(separator['aria-controls']).toBe(panel.id);
    expect(markup).toMatch(new RegExp(`id="${separator['aria-labelledby']}"[^>]*>Details<`));
  });
});

import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import PrimitivesProbe from './PrimitivesProbe.svelte';

// Server rendering only; hydration of server markup is covered with the first
// server-rendered composite in flat-resource-table.
describe('primitives on the server', () => {
  it('render deterministically, with live regions present and every overlay closed', () => {
    const first = render(PrimitivesProbe).body;
    expect(render(PrimitivesProbe).body).toBe(first);
    const regions = [...first.matchAll(/aria-live="(polite|assertive)"[^>]*>([^<]*)</g)];
    expect(regions.map((match) => [match[1], match[2]])).toEqual([
      ['polite', ''],
      ['assertive', ''],
    ]);
    expect(first).toMatch(/role="menu"[^>]*popover="auto"|popover="auto"[^>]*role="menu"/);
    expect(first).toMatch(/popover="auto"[^>]*role="dialog"|role="dialog"[^>]*popover="auto"/);
    expect(first).not.toMatch(/<dialog[^>]*\sopen/);
  });

  it("keeps a caller's ARIA attributes and appends its own description", () => {
    const body = render(PrimitivesProbe).body;
    expect(body).toMatch(/<button[^>]*aria-label="Close panel"/);
    expect(body).toMatch(/aria-describedby="hint [^"\s]+-reason"/);
  });

  it('builds ARIA references that never contain a caller id', () => {
    const body = render(PrimitivesProbe).body;
    const references = [...body.matchAll(/aria-(?:describedby|labelledby)="([^"]*)"/g)].map(
      (match) => match[1]!,
    );
    expect(references.length).toBeGreaterThan(0);
    expect(references.some((reference) => reference.includes('move'))).toBe(false);
  });

  it('gives the empty state a real heading', () => {
    expect(render(PrimitivesProbe).body).toMatch(
      /<h3[^>]*class="hielo-state__heading[^"]*"[^>]*>No resources/,
    );
  });

  it('keeps a dialog bound open closed in server markup', () => {
    const body = render(PrimitivesProbe, { props: { dialogOpen: true } }).body;
    expect(body).toMatch(/<dialog/);
    expect(body).not.toMatch(/<dialog[^>]*\sopen/);
  });

  // The dialog's own close button, from its markup; never a button elsewhere in the probe.
  const closeButton = (body: string) => {
    const dialog = /<dialog[\s\S]*?<\/dialog>/.exec(body)![0];
    return { dialog, button: /<button[^>]*aria-label="Close"[^>]*>/.exec(dialog)![0] };
  };

  it("renders a refused dialog's close button disabled with its reason", () => {
    const body = render(PrimitivesProbe, {
      props: { dialogOpen: true, dismissDisabledReason: 'Saving the folder' },
    }).body;
    const { dialog, button } = closeButton(body);
    expect(button, 'the refused close button is not aria-disabled').toMatch(/aria-disabled="true"/);
    expect(button, 'the refused close button left the tab order').not.toMatch(/\sdisabled[\s>=]/);
    const described = /aria-describedby="([^"]+)"/.exec(button)?.[1];
    const reason = new RegExp(`<span[^>]* id="${described}">([^<]*)</span>`).exec(dialog)?.[1];
    expect(reason, 'the refused close button is not described by its reason').toBe(
      'Saving the folder',
    );
    expect(dialog).not.toMatch(/<dialog[^>]*\sopen/);
  });

  it('renders an ordinary close button enabled, and an empty reason as none', () => {
    for (const dismissDisabledReason of [undefined, '']) {
      const { button } = closeButton(
        render(PrimitivesProbe, { props: { dismissDisabledReason } }).body,
      );
      expect(button, 'an unrefused close button is disabled').not.toMatch(
        /aria-disabled|\sdisabled[\s>=]/,
      );
      expect(button).not.toMatch(/aria-describedby/);
    }
  });
});

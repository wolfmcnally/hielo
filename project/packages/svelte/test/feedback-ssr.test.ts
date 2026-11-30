import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import FeedbackProbe from './FeedbackProbe.svelte';

const html = (variant: string, options: { transformError?: (error: unknown) => unknown } = {}) =>
  render(FeedbackProbe, { props: { variant } as never, ...options }).body.replace(
    /<!--[^>]*-->/g,
    '',
  );

// Each progress bar's opening tag, by the label that names it.
function bars(markup: string): Map<string, Record<string, string>> {
  const labels = new Map(
    [...markup.matchAll(/id="([^"]+-label)">([^<]*)</g)].map((m) => [m[1]!, m[2]!]),
  );
  return new Map(
    [...markup.matchAll(/<div([^>]*role="progressbar"[^>]*)>/g)].map((m) => {
      const attributes = Object.fromEntries(
        [...m[1]!.matchAll(/\s([\w-]+)="([^"]*)"/g)].map((a) => [a[1]!, a[2]!]),
      );
      return [labels.get(attributes['aria-labelledby']!)!, attributes];
    }),
  );
}

describe('progress bar', () => {
  const markup = html('progress');
  const found = bars(markup);

  it('clamps its value, treats a non-number as 0, and formats it for the locale', () => {
    const value = (label: string) => [
      found.get(label)?.['aria-valuenow'],
      found.get(label)?.['aria-valuetext'],
    ];
    expect(value('Low'), 'a negative value was not clamped').toEqual(['0', '0%']);
    expect(value('Middle')).toEqual(['42.5', '42.5%']);
    expect(value('High'), 'a value over 100 was not clamped').toEqual(['100', '100%']);
    expect(value('Unknown'), 'NaN reached the bar').toEqual(['0', '0%']);
    // Turkish puts the sign first; appending "%" to a localized number gets it wrong.
    expect(value('Turkish'), 'the percentage ignored the locale').toEqual(['42.5', '%42,5']);
    expect(markup, 'the visible percentage ignored the locale').toContain('>%42,5<');
  });

  it('renders supplemental content and associates it with the progress bar when present', () => {
    const descriptionAndInfo = found.get('Middle')?.['aria-describedby']?.split(' ');
    expect(descriptionAndInfo).toHaveLength(2);
    expect(markup).toMatch(
      new RegExp(`id="${descriptionAndInfo?.[0]}">\\s*Remote import\\s*</div>`),
    );
    expect(markup).toContain(`id="${descriptionAndInfo?.[1]}"><strong>Keep this tab open</strong>`);
    const infoOnly = found.get('High')?.['aria-describedby'];
    expect(infoOnly).toMatch(/^\S+$/);
    expect(markup).toContain(`id="${infoOnly}">Almost finished</div>`);
    expect(found.get('Low')?.['aria-describedby']).toBeUndefined();
  });

  it('replaces a finished bar with its outcome, keeping the label and the severity', () => {
    expect([...found.keys()], 'a finished bar is still a progressbar').not.toContain('Import');
    expect(markup).toContain('>Import<');
    expect(markup, 'a custom result hid the severity').toContain('Success: 8 files imported');
    expect(markup).toMatch(
      /Success: 8 files imported<\/span><\/span>\s*<div[^>]*>See the import history<\/div>/,
    );
    expect(markup).toContain('>Export<');
    expect(markup).toMatch(/hielo-status--error[\s\S]*?Error/);
  });
});

describe('alert and flashbar severity', () => {
  const markup = html('severity');

  it('names every severity in its icon, so colour is never the only signal', () => {
    for (const [type, name] of [
      ['success', 'Success'],
      ['error', 'Error'],
      ['warning', 'Warning'],
      ['info', 'Info'],
      ['in-progress', 'In progress'],
    ]) {
      const alert = markup
        .split('class="hielo-alert ')
        .find((part) => part.includes(`Alert ${type}<`));
      expect(alert, `the ${type} alert's icon is unnamed`).toMatch(
        new RegExp(`^[^>]*>\\s*<span[^>]*><svg[^>]*role="img"[^>]*aria-label="${name}"`),
      );
    }
  });

  it('shows a named dismiss button only with a handler, and starts details collapsed', () => {
    const dismissals = markup.match(/aria-label="Dismiss"/g) ?? [];
    expect(dismissals, 'a dismiss button without a handler, or an unnamed one').toHaveLength(2);
    expect(markup).toMatch(/<details[^>]*>\s*<summary[^>]*>Details<\/summary>/);
    expect(markup, 'details start open').not.toMatch(/<details[^>]*\sopen/);
  });
});

describe('error boundary on the server', () => {
  it('rethrows unless the host transforms the error', () => {
    expect(() => html('boundary')).toThrow('secret stack detail');
  });

  it('renders the fallback beside its siblings when the host transforms the error', () => {
    const markup = html('boundary', { transformError: () => ({ message: 'hidden' }) });
    expect(markup, 'the fallback did not render').toContain(
      "This part of the page couldn't be shown.",
    );
    expect(markup).toMatch(/<p>before<\/p>[\s\S]*<p>after<\/p>/);
    expect(markup, 'the raw error leaked into the page').not.toContain('secret stack detail');
  });
});

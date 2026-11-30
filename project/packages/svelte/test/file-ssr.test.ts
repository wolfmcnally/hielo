import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Probe from './FileProbe.svelte';

// File intake on the server: the picker a form can submit before any script runs, labelled and
// described by its field, and files shown as tokens whose remove buttons name each file's error.

const html = (
  probe: 'upload' | 'tokens',
  options: {
    withFiles?: boolean;
    showSize?: boolean;
    showLastModified?: boolean;
    locale?: string;
    warnings?: boolean;
    groupWarning?: string;
    fieldError?: string;
    readonly?: boolean;
    disabled?: boolean;
    duplicateNames?: boolean;
  } = {},
) =>
  render(Probe, { props: { probe, ...options } })
    .body.replace(/<!--[^]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/ svelte-\w+/g, '');
const tags = (markup: string, pattern: RegExp) => [...markup.matchAll(pattern)].map(([tag]) => tag);
const attribute = (tag: string, name: string) =>
  new RegExp(` ${name}="([^"]*)"`).exec(tag)?.[1] ?? null;
// The plain text of the element with an id, its own and its descendants'.
const text = (markup: string, id: string) => {
  const open = markup.lastIndexOf('<', markup.indexOf(`id="${id}"`));
  const name = /^<(\w+)/.exec(markup.slice(open))![1]!;
  const tags = new RegExp(`<(/?)${name}\\b[^>]*>`, 'g');
  tags.lastIndex = open;
  let depth = 0;
  for (let match = tags.exec(markup); match; match = tags.exec(markup)) {
    depth += match[1] ? -1 : 1;
    if (depth === 0) {
      return markup.slice(open, match.index).replace(/<[^>]*>/g, '');
    }
  }
  return null;
};

describe('file intake on the server', () => {
  it('renders a native picker per field, labelled, described and named for submission', () => {
    const markup = html('upload');
    const [upload, single] = tags(markup, /<input type="file"[^>]*>/g);
    expect([upload, single].map((tag) => attribute(tag!, 'name'))).toEqual([
      'attachments',
      'signature',
    ]);
    expect(upload).toMatch(/ accept="\.txt"/);
    expect(upload).toMatch(/ multiple/);
    expect(upload).toMatch(/ required/);
    expect(single).not.toMatch(/ multiple/);
    for (const [tag, label] of [
      [upload, 'Attachments'],
      [single, 'Signature'],
    ] as const) {
      expect(markup).toContain(`for="${attribute(tag!, 'id')}">${label}</label>`);
    }
    // The field's constraint, then the limits message, present and empty before any file.
    const [constraint, limits] = attribute(upload!, 'aria-describedby')!.split(' ');
    expect(text(markup, constraint!)).toBe('Up to 1 MB each');
    expect(markup).toContain(`id="${limits}" class="hielo-field-message" aria-live="polite"`);
    expect(text(markup, limits!)).toBe('');
    expect(attribute(upload!, 'aria-invalid')).toBeNull();
    expect(tags(markup, /hielo-file-picker__face[^>]*>[^<]*/g).map((t) => t.split('>')[1])).toEqual(
      ['Choose files', 'Choose file'],
    );
  });

  it('keeps upload size visible by default and applies optional metadata to the upload tokens', () => {
    const initial = html('upload', { withFiles: true });
    expect(initial).toContain('hielo-file-token__size">1.5 kB</span>');
    expect(initial).not.toContain('hielo-file-token__modified');

    const markup = html('upload', {
      withFiles: true,
      showSize: false,
      showLastModified: true,
      locale: 'de-DE',
    });
    expect(markup).not.toContain('hielo-file-token__size');
    const buttons = tags(markup, /<button[^>]* data-token-dismiss=""[^>]*>/g);
    const described = buttons.map((tag) => text(markup, attribute(tag, 'aria-describedby')!));
    expect(described[0]).toBe('notes.txt30.11.2026, 23:30');
    expect(described[1]).toContain('scan.pdf01.01.1970, 00:00');
    expect(markup).toContain('aria-invalid="true"');
  });

  it('shows each file with its size and error, describing its remove button', () => {
    const markup = html('tokens');
    expect(markup).toContain('aria-label="Files"');
    const buttons = tags(markup, /<button[^>]*aria-label="Remove [^"]*"[^>]*>/g);
    expect(buttons.map((tag) => attribute(tag, 'aria-label'))).toEqual([
      'Remove notes.txt',
      'Remove scan.pdf',
    ]);
    const described = buttons.map((tag) => text(markup, attribute(tag, 'aria-describedby')!));
    expect(described).toEqual(['notes.txt1.5 kB', 'scan.pdf10 byte Not an accepted type (.txt)']);
    expect(markup).toContain('role="img" aria-label="Error"');
  });

  it('localizes the collapsed toggle and identifies a visible file whose namesake is hidden', () => {
    const markup = html('tokens', { locale: 'ar-EG', duplicateNames: true, showSize: false });
    const buttons = tags(markup, /<button[^>]* data-token-dismiss=""[^>]*>/g);
    expect(buttons.map((tag) => attribute(tag, 'aria-label'))).toEqual(['إزالة notes.txt (١)']);
    expect(text(markup, attribute(buttons[0]!, 'aria-describedby')!)).toBe('notes.txt');
    expect(markup).toMatch(/aria-expanded="false"[^>]*>\s*عرض ١ أخرى\s*<\/button>/);
  });

  it('hides sizes without hiding the filename, error or optional date', () => {
    for (const showLastModified of [false, true]) {
      const markup = html('tokens', { showSize: false, showLastModified, locale: 'de-DE' });
      expect(markup).not.toContain('hielo-file-token__size');
      const buttons = tags(markup, /<button[^>]*aria-label="Remove [^"]*"[^>]*>/g);
      const described = buttons.map((tag) => text(markup, attribute(tag, 'aria-describedby')!));
      expect(described).toEqual([
        showLastModified ? 'notes.txt30.11.2026, 23:30' : 'notes.txt',
        showLastModified
          ? 'scan.pdf01.01.1970, 00:00 Not an accepted type (.txt)'
          : 'scan.pdf Not an accepted type (.txt)',
      ]);
    }
  });

  it('optionally includes localized UTC modification times in the remove descriptions', () => {
    const markup = html('tokens', { showLastModified: true, locale: 'de-DE' });
    const buttons = tags(markup, /<button[^>]*aria-label="Remove [^"]*"[^>]*>/g);
    const described = buttons.map((tag) => text(markup, attribute(tag, 'aria-describedby')!));
    expect(described[0]).toContain('30.11.2026, 23:30');
    expect(described[1]).toContain('01.01.1970, 00:00');
  });
});

it.each(['upload', 'tokens'] as const)(
  'renders a warning for an eligible file and preserves error precedence in %s',
  (probe) => {
    const markup = html(probe, { warnings: true, withFiles: true });
    expect(markup).toMatch(/aria-label="Warning"[^>]*>[\s\S]*?Review notes\.txt/);
    expect(markup).toContain('Not an accepted type (.txt)');
    expect(markup).not.toContain('Review scan.pdf');
  },
);

it('describes the upload input with an advisory only while there is no group error', () => {
  const groupWarning = 'Check sensitive attachments.';
  const advisory = html('upload', { groupWarning });
  const input = tags(advisory, /<input\b[^>]*>/g).find(
    (tag) => attribute(tag, 'name') === 'attachments',
  )!;
  const ids = attribute(input, 'aria-describedby')?.split(' ') ?? [];
  expect(ids.some((id) => text(advisory, id)?.includes(groupWarning))).toBe(true);
  expect(attribute(input, 'aria-invalid')).toBeNull();

  const parentError = html('upload', { groupWarning, fieldError: 'Attachments unavailable.' });
  expect(parentError).not.toContain(groupWarning);
  expect(parentError).toContain('Attachments unavailable.');

  const limitError = html('upload', { groupWarning, withFiles: true });
  expect(limitError).not.toContain(groupWarning);
  expect(limitError).toContain('Remove the files that are over the limits');
});

it('keeps readonly removal named and described while native disabled takes precedence', () => {
  const remove = (markup: string) =>
    tags(markup, /<button\b[^>]*>/g).find(
      (tag) => attribute(tag, 'aria-label') === 'Remove notes.txt',
    )!;
  const readonly = remove(html('tokens', { readonly: true, warnings: true }));
  expect(attribute(readonly, 'aria-disabled')).toBe('true');
  expect(attribute(readonly, 'aria-describedby')).toBeTruthy();
  expect(attribute(readonly, 'disabled')).toBeNull();

  const disabled = remove(html('tokens', { readonly: true, disabled: true }));
  expect(attribute(disabled, 'disabled')).toBe('');
  expect(attribute(disabled, 'aria-disabled')).toBeNull();
});

import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import FormFieldControlIdProbe from './FormFieldControlIdProbe.svelte';

it('preserves the single-control label target and generated support IDs', () => {
  const { body } = render(FormFieldControlIdProbe);
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  expect(ids).toContain('server-name');
  const label = body.match(/<label[^>]*id="([^"]+)" for="server-name">System name<\/label>/);
  expect(label?.[1]).toMatch(/-label$/);
  const input = body.match(/<input[^>]*id="server-name"[^>]*>/)?.[0];
  const descriptions = input?.match(/aria-describedby="([^"]+)"/)?.[1]?.split(' ');
  expect(descriptions).toHaveLength(4);
  expect(descriptions).toEqual(
    ['description', 'constraint', 'character-count', 'message'].map(
      (suffix) => `${label?.[1]?.replace(/-label$/, '')}-${suffix}`,
    ),
  );
  expect(descriptions?.every((description) => ids.includes(description))).toBe(true);
  expect(input).toContain('aria-invalid="true"');
  expect(body).toMatch(/<label[^>]*for="([^"]+-control)">Zone<\/label>[\s\S]*?<input[^>]*id="\1"/);
});

it('renders field-owned IDs on the captioned group roots', () => {
  const { body } = render(FormFieldControlIdProbe);
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  expect(new Set(ids).size).toBe(ids.length);

  const cases = [
    ['radiogroup', 'Primary plan', 'Choose a plan', 'plan-choices'],
    ['radiogroup', 'Backup plan', 'Choose a backup', undefined],
    ['radiogroup', 'Fallback plan', 'Choose a fallback', undefined],
    ['group', 'Access choices', 'Access scope', 'custom-group'],
  ] as const;
  for (const [role, caption, description, controlId] of cases) {
    const labelId = body.match(new RegExp(`<span[^>]* id="([^"]+-label)">${caption}</span>`))?.[1];
    expect(labelId, caption).toBeDefined();
    const idPrefix = labelId!.replace(/-label$/, '');
    const root = body
      .match(/<div[^>]*>/g)
      ?.find(
        (tag) => tag.includes(` role="${role}"`) && tag.includes(` aria-labelledby="${labelId}"`),
      );
    const rootId = root?.match(/\sid="([^"]+)"/)?.[1];
    expect(rootId, `SSR group root ID for ${caption}`).toBe(controlId ?? `${idPrefix}-control`);
    const descriptionId = `${idPrefix}-description`;
    expect(root).toContain(` aria-describedby="${descriptionId}"`);
    expect(body).toMatch(new RegExp(`<span[^>]* id="${descriptionId}">${description}</span>`));
  }
});

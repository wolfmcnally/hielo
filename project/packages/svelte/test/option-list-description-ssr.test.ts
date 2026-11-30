import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import OptionList from '../src/lib/choice/OptionList.svelte';

const entries = [{ value: 'us', label: 'US East', description: 'Primary region' }];

it('describes the focusable listbox separately from its options', () => {
  const { body } = render(OptionList, {
    props: { entries, ariaLabel: 'Region', describedBy: 'region-hint region-warning' },
  });
  expect(body).toMatch(
    /<div[^>]*aria-label="Region"[^>]*aria-describedby="region-hint region-warning"[^>]*role="listbox"/,
  );
  expect(body).toMatch(/role="option"[^>]*aria-describedby="[^"]+-secondary"/);
  expect(body.match(/region-hint region-warning/g)).toHaveLength(1);
});

it('sets the language on the tagged option and leaves the other option untagged', () => {
  const { body } = render(OptionList, {
    props: {
      ariaLabel: 'Region',
      entries: [
        ...entries,
        {
          label: 'Canada',
          options: [
            {
              value: 'qc',
              label: 'Québec',
              description: 'Région de l’est du Canada',
              lang: 'fr-CA',
            },
          ],
        },
      ],
    },
  });
  const options = body.match(/<div[^>]* role="option"[^>]*>/g) ?? [];
  expect(options).toHaveLength(2);
  expect(options[0]).toContain(' data-value="us"');
  expect(options[0]).not.toContain(' lang=');
  expect(options[1]).toContain(' data-value="qc"');
  expect(options[1]).toContain(' lang="fr-CA"');
});

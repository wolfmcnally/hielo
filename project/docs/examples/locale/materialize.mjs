import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { canonicalLocaleTag, IString } from '@wolfmcnally/istring';
import { format, resolveConfig } from 'prettier';

const command = process.argv[2];
if (process.argv.length > 3 || (command !== undefined && command !== '--check')) {
  throw new Error('Usage: materialize.mjs [--check]');
}

const source = new URL('./strings.json', import.meta.url);
const output = new URL('./generated.json', import.meta.url);
const english = 'en-US';

const input = JSON.parse(readFileSync(source, 'utf8'));
for (const owner of ['primitives', 'collections', 'manual', 'swatch-menu', 'tooltip-controls']) {
  const fragment = new URL(`./labels-${owner}.json`, import.meta.url);
  const labels = JSON.parse(readFileSync(fragment, 'utf8'));
  for (const [key, values] of Object.entries(labels)) {
    if (Object.hasOwn(input.labels, key)) throw new Error(`Duplicate demo label: ${key}`);
    input.labels[key] = values;
  }
}

function materialize({ locales, labels }) {
  const defaults = new Map();
  const choices = Object.entries(locales).map(([id, { nativeName, dir, languageDefault }]) => {
    const tag = canonicalLocaleTag(id);
    if (tag !== id || !nativeName.trim() || (dir !== 'ltr' && dir !== 'rtl')) {
      throw new Error(`Invalid demo locale metadata for ${id}`);
    }
    if (languageDefault) {
      const { language } = new Intl.Locale(tag);
      if (defaults.has(language)) throw new Error(`Multiple demo defaults for ${language}`);
      defaults.set(language, tag);
    }
    return { tag, nativeName, dir };
  });
  if (choices[0]?.tag !== english) throw new Error('The first demo locale must be en-US');

  const strings = Object.entries(labels).map(([key, values]) => {
    const entries = new IString(Object.entries(values)).entries();
    const authored = Object.fromEntries(entries);
    for (const [tag] of entries) {
      if (!Object.hasOwn(locales, tag)) throw new Error(`Unknown demo locale ${tag} for ${key}`);
    }
    const slots = (value) =>
      value
        .match(/\{\w+\}/g)
        ?.sort()
        .join(' ') ?? '';
    for (const { tag } of choices) {
      if (!Object.hasOwn(authored, tag)) throw new Error(`Missing demo label ${tag} for ${key}`);
      if (slots(authored[tag]) !== slots(authored[english])) {
        throw new Error(`Demo label ${key} loses or adds a placeholder in ${tag}`);
      }
    }
    return [key, authored];
  });
  return {
    choices,
    languageDefaults: Object.fromEntries(defaults),
    labels: Object.fromEntries(strings),
  };
}

const filepath = fileURLToPath(output);
const generated = await format(JSON.stringify(materialize(input)), {
  ...(await resolveConfig(filepath)),
  filepath,
  plugins: [],
});
if (command === '--check') {
  if (readFileSync(output, 'utf8') !== generated) {
    throw new Error('Demo locale data is stale. Run project/docs/examples/locale/materialize.mjs.');
  }
} else {
  writeFileSync(output, generated);
}

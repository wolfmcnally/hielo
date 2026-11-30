import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { build } from 'vite';

const theme = resolve('entry-theme.js');
const state = resolve('entry-state.js');
const locale = resolve('entry-locale.js');
writeFileSync(theme, "import '@wolfmcnally/hielo/theme.css';\n");
writeFileSync(
  state,
  "export { createResourceCollection } from '@wolfmcnally/hielo/state';\n" +
    "export { validateHierarchy } from '@wolfmcnally/hielo-core';\n",
);

writeFileSync(
  locale,
  "export { default as hebrewMessages } from '@wolfmcnally/hielo/locale/he-IL';\n",
);

const outputs = await build({
  build: { lib: { entry: { theme, state, locale }, formats: ['es'] }, write: false },
});
const members = (Array.isArray(outputs) ? outputs : [outputs]).flatMap(({ output }) => output);
const chunks = members.filter((member) => member.type === 'chunk');
const code = chunks.flatMap((chunk) => Object.keys(chunk.modules));
assert.ok(code.length > 0);
assert.deepEqual(
  code.filter((id) =>
    /\/node_modules\/(?:@wolfmcnally\/(?:color|istring|numeric)\/|zod\/)/.test(id),
  ),
  [],
  'isolated CSS and state/Core entries must not load Agua JavaScript',
);
const localeModules = code.filter((id) => id.includes('/dist/locale/packs/'));
assert.deepEqual(
  localeModules.map((id) => id.split('/').at(-1)),
  ['he-IL.js'],
  'one locale subpath must not include other packs',
);
const localeChunk = chunks.find((chunk) => chunk.name === 'locale');
assert.ok(localeChunk);
assert.deepEqual(localeChunk.exports, ['hebrewMessages']);
assert.ok(
  !code.some((id) => id.includes('/docs/examples/')),
  'no docs example modules are bundled',
);
const stateChunk = chunks.find((chunk) => chunk.name === 'state');
assert.ok(stateChunk);
assert.deepEqual(stateChunk.exports.sort(), ['createResourceCollection', 'validateHierarchy']);
assert.ok(
  members.some(
    (member) =>
      member.type === 'asset' &&
      member.fileName.endsWith('.css') &&
      /--hielo-color-background:\s*#f4f7fa/.test(member.source.toString()),
  ),
  'the isolated entry must emit the public theme',
);

import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'vite';

import { inventory, markers } from '../../scripts/component-graph.mjs';
import { catalog, variantLabels } from './catalog.mjs';
import localeData from './locale/generated.json' with { type: 'json' };
import { sharedVariantLabels } from './shared-variant-labels.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(here, '../..');
const output = resolve(process.argv[2]);
const source = join(workspace, 'docs/src');
const cache = join(workspace, 'node_modules/.cache');
const html = (text) =>
  text.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
  );

const targets = markers(
  new Map(
    readdirSync(source, { recursive: true })
      .filter((file) => file.endsWith('.md'))
      .map((file) => [file.split(sep).join('/'), readFileSync(join(source, file), 'utf8')]),
  ),
);

const publicNames = [...inventory(workspace, []).components.values()]
  .filter(({ visibility }) => visibility === 'public')
  .map(({ name }) => name)
  .sort();
if (Object.keys(catalog).sort().join(',') !== publicNames.join(',')) {
  const missing = publicNames.filter((name) => !Object.hasOwn(catalog, name));
  const extra = Object.keys(catalog).filter((name) => !publicNames.includes(name));
  throw new Error(
    `Manual examples differ from the public exports. Missing: ${missing.join(', ')}. Extra: ${extra.join(', ')}.`,
  );
}

const assets = join(output, 'examples');
function requireDemoLabel(key) {
  const entries = Object.hasOwn(localeData.labels, key) ? localeData.labels[key] : undefined;
  for (const { tag } of localeData.choices) {
    if (!entries || !Object.hasOwn(entries, tag) || !entries[tag].trim()) {
      throw new Error(`Missing handbook demo label ${tag} for ${key}`);
    }
  }
  return key;
}

for (const key of [
  'host.language', 'manual.example', 'manual.variants',
  'manual.copy', 'manual.copied', 'manual.copyUnavailable',
]) {
  requireDemoLabel(key);
}

mkdirSync(cache, { recursive: true });
const temporary = mkdtempSync(join(cache, 'docs-examples-'));
try {
  const imports = [];
  const entries = [];
  const unusedLabels = new Set([...Object.keys(variantLabels), ...Object.keys(sharedVariantLabels)]);
  for (const [name, { variants }] of Object.entries(catalog)) {
    const items = [];
    const configurable = Object.keys(variants).length > 1;
    for (const [label, source] of Object.entries(variants)) {
      const id = `${name}.${label}`;
      const component = `Example${imports.length}`;
      const file = `${component}.svelte`;
      const manual = variantLabels[id];
      const shared = sharedVariantLabels[id];
      if (manual && shared) throw new Error(`Duplicate manual label ownership: ${id}`);
      const labels = manual ?? shared;
      const variantLabel = configurable ? requireDemoLabel(`manual.${id}.variant`) : undefined;
      for (const key of Object.values(labels ?? {})) requireDemoLabel(key);
      unusedLabels.delete(id);
      writeFileSync(join(temporary, file), source);
      imports.push(`import ${component} from './${file}';`);
      items.push(
        `{ id: ${JSON.stringify(id)}, variantLabel: ${JSON.stringify(variantLabel)}, component: ${component}, source: ${JSON.stringify(source)}, labels: ${JSON.stringify(labels)} }`,
      );
    }
    entries.push(`${name}: [${items.join(', ')}]`);
  }
  if (unusedLabels.size) {
    throw new Error(`Unknown manual variants with labels: ${[...unusedLabels].join(', ')}`);
  }
  const entry = join(temporary, 'entry.js');
  writeFileSync(
    entry,
    [
      "import '@wolfmcnally/hielo/theme.css';",
      `import { start } from ${JSON.stringify(join(here, 'live.mjs'))};`,
      ...imports,
      `start({ ${entries.join(', ')} });`,
    ].join('\n'),
  );
  await build({
    configFile: join(workspace, 'apps/playground/vite.config.ts'),
    root: workspace,
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      outDir: assets,
      emptyOutDir: true,
      lib: {
        entry,
        name: 'HieloManual',
        formats: ['iife'],
        fileName: () => 'live.js',
        cssFileName: 'live',
      },
    },
  });
} finally {
  rmSync(temporary, { recursive: true, force: true });
}

// Keep component and demo CSS within the preview. The document remains the focus root for
// dialogs, menus, and other components that inspect document.activeElement.
const stylesheet = join(assets, 'live.css');
const styles = readFileSync(stylesheet, 'utf8')
  .replaceAll(':root', ':scope')
  // mdBook applies its effective theme class before paint and updates it on theme changes.
  .replace(/\[data-hielo-theme=(?:"dark"|'dark'|dark)\]/g, '$&,:scope:is(.coal *, .navy *, .ayu *)')
  // mdBook sizes its root at 62.5%; retain Hielo's normal relative sizes inside previews.
  .replace(/(\d*\.?\d+)rem\b/g, (_, value) => `${Number((Number(value) * 1.6).toFixed(4))}rem`);
writeFileSync(
  stylesheet,
  `@scope (.hielo-preview) {
${styles}
}
`,
);

const gallery = `<div class="hielo-gallery" aria-label="Components">
${Object.entries(catalog)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([name, { description }]) => {
    const { chapter, anchor } = targets.get(name);
    const href = chapter.replace(/\.md$/, '.html') + (anchor ? `#${anchor}` : '');
    return `<article class="hielo-card"><div class="hielo-thumbnail" data-hielo-thumbnail="${name}" inert aria-hidden="true"></div>
<h3><a href="${html(href)}">${name}</a></h3><p>${html(description)}</p></article>`;
  })
  .join('\n')}
</div>`;

const pages = new Map([
  ['index.html', []],
  ['introduction.html', []],
  ['print.html', []],
]);
for (const name of Object.keys(catalog)) {
  const target = targets.get(name);
  if (!target || target.anchor !== null) {
    throw new Error(`${name} needs a top-level component marker in its manual chapter.`);
  }
  const page = target.chapter.replace(/\.md$/, '.html');
  if (!pages.has(page)) pages.set(page, []);
  pages.get(page).push(name);
}
pages.get('print.html').push(...Object.keys(catalog));
for (const [page, names] of pages) {
  const path = join(output, page);
  let contents = readFileSync(path, 'utf8');
  if (['index.html', 'introduction.html', 'print.html'].includes(page)) {
    const marker = '<!-- hielo:gallery -->';
    if (!contents.includes(marker)) throw new Error(`${page} is missing ${marker}`);
    contents = contents.replace(marker, () => gallery);
  }
  for (const name of names) {
    const marker = `<!-- hielo:component ${name} -->`;
    if (!contents.includes(marker)) throw new Error(`${page} is missing ${marker}`);
    const { description, variants } = catalog[name];
    const source = Object.values(variants)[0];
    const before = contents.slice(0, contents.indexOf(marker)).trimEnd();
    const intro = before.endsWith('</h1>') ? `<p>${html(description)}</p>\n` : '';
    const example = `<section class="hielo-example" data-hielo-example="${name}" aria-label="${name} example"><pre><code class="language-svelte">${html(source)}</code></pre></section>`;
    contents = contents.replace(marker, () => marker + '\n' + intro + example);
  }
  if (page !== 'print.html') {
    const prefix = relative(dirname(path), assets).split(sep).join('/');
    contents = contents.replace(
      '</head>',
      `<link rel="stylesheet" href="${prefix}/live.css">\n</head>`,
    );
    contents = contents.replace(
      '</body>',
      `<script defer src="${prefix}/live.js"></script>\n</body>`,
    );
  }
  writeFileSync(path, contents);
}

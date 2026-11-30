// Refuses import cycles in the production sources of @wolfmcnally/hielo-core and hielo, and any
// import of the Svelte package from core (the dependency layers chapter of the manual). The
// graph and its rules are `module-graph.mjs`'s.
//
// It refuses every module cycle, every core file importing a Svelte-package file, every import
// it cannot resolve, and every cycle between directories, and prints the directories'
// dependencies from the bottom up. Exit status: 0 pass, 1 refused, 2 the check could not run
// (bad arguments, no workspace, a source that does not parse).
//
// Usage: node scripts/check-module-graph.mjs [--root <workspace>]
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { analyze, bottomUp } from './module-graph.mjs';

function workspaceRoot(argv) {
  const at = argv.indexOf('--root');
  if (at !== -1) {
    if (argv[at + 1] === undefined || argv[at + 1].startsWith('-')) {
      throw new Error('--root needs a directory');
    }
    return resolve(argv[at + 1]);
  }
  return fileURLToPath(new URL('..', import.meta.url));
}

let result;
try {
  const root = workspaceRoot(process.argv.slice(2));
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    throw new Error(`no workspace at ${root}`);
  }
  result = analyze(root);
} catch (error) {
  console.error(`MODULE GRAPH ERROR ${error.message}`);
  process.exit(2);
}
const { files, edges, refusals, directories, directoryCycles } = result;
const lines = ['directory dependencies (bottom up):'];
for (const directory of bottomUp(directories)) {
  const targets = [...directories.get(directory)].sort();
  lines.push(`  ${directory}${targets.length === 0 ? '' : ` -> ${targets.join(', ')}`}`);
}
lines.push(
  directoryCycles.length === 0
    ? 'directory cycles: none'
    : `directory cycles:\n${directoryCycles.map((members) => `  ${members.join(' <-> ')}`).join('\n')}`,
);
if (refusals.length > 0 || directoryCycles.length > 0) {
  console.error(
    [
      `MODULE GRAPH FAIL ${files.length} modules, ${edges} value imports`,
      ...refusals,
      ...lines,
    ].join('\n'),
  );
  process.exit(1);
}
console.log(
  [`MODULE GRAPH PASS ${files.length} modules, ${edges} value imports`, ...lines].join('\n'),
);

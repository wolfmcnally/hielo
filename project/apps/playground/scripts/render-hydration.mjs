// Writes the server-rendered hydration probe into the built hydration page, and the form example
// into the form page, for the browser suite. Usage: node scripts/render-hydration.mjs <server build dir> <client build dir>.
// Fails when either build or the page's outlet marker is missing.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [serverDir, clientDir] = process.argv.slice(2);
const MARKER = '<!--ssr-outlet-->';

function fail(message) {
  console.error(`render-hydration: ${message}`);
  process.exit(1);
}

if (serverDir === undefined || clientDir === undefined) {
  fail('usage: render-hydration.mjs <server build dir> <client build dir>');
}
const serverEntry = resolve(serverDir, 'server.js');
const pages = { 'hydration.html': 'renderProbe', 'forms.html': 'renderForms' };
for (const path of [serverEntry, ...Object.keys(pages).map((name) => resolve(clientDir, name))]) {
  if (!existsSync(path)) {
    fail(`missing ${path}`);
  }
}
const server = await import(pathToFileURL(serverEntry).href);
for (const [name, renderer] of Object.entries(pages)) {
  const page = resolve(clientDir, name);
  const html = readFileSync(page, 'utf8');
  if (html.split(MARKER).length !== 2) {
    fail(`expected one ${MARKER} in ${page}`);
  }
  writeFileSync(page, html.replace(MARKER, server[renderer]()));
}

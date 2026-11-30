// Reads Hielo's stylesheets and sources for the theme contract and contrast checks: a small CSS
// rule parser (comments, nested @media blocks, selector lists, multi-line declarations) and an
// inventory of every custom property a source file writes or reads, taken from real sites.
import { readdirSync, readFileSync } from 'node:fs';

export interface Declaration {
  name: string;
  value: string;
  selectors: string[];
  /** The enclosing `@media` condition, or undefined for an unconditional rule. */
  media: string | undefined;
}

const squash = (text: string) => text.replace(/\s+/g, ' ').trim();

// Splits at top-level separators, ignoring those inside parentheses or quotes.
function splitTop(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]!;
    if (quote) {
      if (char === quote) quote = undefined;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '(') {
      depth += 1;
    } else if (char === ')') {
      depth -= 1;
    } else if (char === separator && depth === 0) {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function matchingBrace(text: string, open: number): number {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    if (text[index] === '{') depth += 1;
    else if (text[index] === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  throw new Error(`unbalanced braces after offset ${open}`);
}

function parseBlock(text: string, media: string | undefined, into: Declaration[]): void {
  let cursor = 0;
  for (;;) {
    const open = text.indexOf('{', cursor);
    if (open < 0) return;
    const prelude = squash(text.slice(cursor, open));
    const close = matchingBrace(text, open);
    const body = text.slice(open + 1, close);
    if (prelude.startsWith('@media')) {
      const condition = squash(prelude.slice('@media'.length));
      parseBlock(body, media ? `${media} and ${condition}` : condition, into);
    } else if (prelude.startsWith('@')) {
      // The stylesheets use only @media; any other at-rule would hide a condition.
      throw new Error(`unsupported at-rule: ${prelude}`);
    } else {
      const selectors = splitTop(prelude, ',').map(squash);
      for (const part of splitTop(body, ';')) {
        const colon = part.indexOf(':');
        if (colon < 0 || part.trim() === '') continue;
        into.push({
          name: part.slice(0, colon).trim(),
          value: squash(part.slice(colon + 1)),
          selectors,
          media,
        });
      }
    }
    cursor = close + 1;
  }
}

export function parseCss(source: string): Declaration[] {
  const declarations: Declaration[] = [];
  parseBlock(source.replace(/\/\*[\s\S]*?\*\//g, ''), undefined, declarations);
  return declarations;
}

/** The unconditional custom properties a rule with this exact selector declares, in source order. */
export function tokensFor(declarations: Declaration[], selector: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const declaration of declarations) {
    if (
      declaration.media === undefined &&
      declaration.name.startsWith('--') &&
      declaration.selectors.includes(selector)
    ) {
      tokens.set(declaration.name, declaration.value);
    }
  }
  return tokens;
}

export const libRoot = new URL('../src/lib/', import.meta.url);
export const themeCss = readFileSync(new URL('theme.css', libRoot), 'utf8');
export const theme = parseCss(themeCss);

export const THEME_LIGHT = "[data-hielo-theme='light']";
export const THEME_DARK = "[data-hielo-theme='dark']";
export const DENSITY_COMFORTABLE = "[data-hielo-density='comfortable']";
export const DENSITY_COMPACT = "[data-hielo-density='compact']";

export type Scope = 'theme' | 'density' | 'global';

/** Every public token with its scope, from the unconditional rules of theme.css. */
export function publicTokens(): Map<string, Scope> {
  const scopes = new Map<string, Scope>();
  for (const declaration of theme) {
    if (declaration.media !== undefined || !declaration.name.startsWith('--')) continue;
    const scope: Scope =
      declaration.selectors.includes(THEME_LIGHT) || declaration.selectors.includes(THEME_DARK)
        ? 'theme'
        : declaration.selectors.includes(DENSITY_COMFORTABLE) ||
            declaration.selectors.includes(DENSITY_COMPACT)
          ? 'density'
          : 'global';
    const seen = scopes.get(declaration.name);
    if (seen !== undefined && seen !== scope) {
      throw new Error(`${declaration.name} is declared in both the ${seen} and ${scope} scopes`);
    }
    scopes.set(declaration.name, scope);
  }
  return scopes;
}

// Source inventory: where each custom property is defined, removed, read or named, from the
// forms Hielo's sources use. Only style-bearing contexts are scanned: a stylesheet or style
// block, script, and the attributes of markup tags (never its text), so prose and visible text
// that mention a property are not uses. A name built at run time is not seen; the only such
// use, the drag label's carried tokens, names each token as a string literal, which is.

export interface Site {
  file: string;
  name: string;
}

export interface Inventory {
  /** Declarations, style directives, quoted style-object keys and `setProperty`. */
  definitions: Site[];
  /** `removeProperty`: not a definition. */
  removals: Site[];
  /** `var()` and `getPropertyValue`. */
  reads: Site[];
  /** A whole string literal naming a property, such as a list of tokens to copy. */
  names: Site[];
}

// Comments carry prose about properties, not uses: CSS and HTML comments everywhere, and line
// comments that start a line or follow a statement.
const uncomment = (text: string) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/([;{}),])\s*\/\/.*$/gm, '$1');

// The parts of a Svelte component that can carry styles: its style and script blocks and the
// attributes of its markup tags.
function styleBearing(text: string): string {
  const blocks = [...text.matchAll(/<(style|script)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2]!);
  const markup = text.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/g, '');
  return [...blocks, ...tags(markup)].join('\n');
}

// Markup tags, each up to the `>` that closes it outside any `{expression}` (an arrow function
// in an attribute has a `>` of its own).
function tags(markup: string): string[] {
  const found: string[] = [];
  for (let index = 0; index < markup.length; index += 1) {
    if (markup[index] !== '<' || !/[A-Za-z]/.test(markup[index + 1] ?? '')) continue;
    let depth = 0;
    let end = index + 1;
    for (; end < markup.length; end += 1) {
      const char = markup[end];
      if (char === '{') depth += 1;
      else if (char === '}') depth -= 1;
      else if (char === '>' && depth === 0) break;
    }
    found.push(markup.slice(index, end + 1));
    index = end;
  }
  return found;
}

const NAME = String.raw`--[A-Za-z_][\w-]*`;
const collect = (source: string, file: string, patterns: RegExp[]): Site[] =>
  patterns.flatMap((pattern) =>
    [...source.matchAll(pattern)].map((match) => ({ file, name: match[1]! })),
  );
const DEFINITIONS = [
  new RegExp(String.raw`(?<![\w-])(${NAME})\s*:(?!:)`, 'g'),
  new RegExp(String.raw`['"](${NAME})['"]\s*:`, 'g'),
  new RegExp(String.raw`style:(${NAME})`, 'g'),
  new RegExp(String.raw`setProperty\(\s*['"\`](${NAME})`, 'g'),
];
const REMOVALS = [new RegExp(String.raw`removeProperty\(\s*['"\`](${NAME})`, 'g')];
const READS = [
  new RegExp(String.raw`var\(\s*(${NAME})`, 'g'),
  new RegExp(String.raw`getPropertyValue\(\s*['"\`](${NAME})`, 'g'),
];
const NAMES = [new RegExp(String.raw`['"\`](${NAME})['"\`](?!\s*:)`, 'g')];

export function inventory(file: string, text: string): Inventory {
  const source = uncomment(file.endsWith('.svelte') ? styleBearing(text) : text);
  return {
    definitions: collect(source, file, DEFINITIONS),
    removals: collect(source, file, REMOVALS),
    reads: collect(source, file, READS),
    names: collect(source, file, NAMES),
  };
}

/** The fenced code blocks of a Markdown chapter, which are its only style-bearing text. */
export function fences(text: string): string {
  return [...text.matchAll(/```[\w-]*\n([\s\S]*?)```/g)].map((m) => m[1]!).join('\n');
}

/** Every file below a directory with one of the extensions, as [path, text]. */
export function sources(root: URL, extensions: string[]): [string, string][] {
  return readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((path) => extensions.some((extension) => path.endsWith(extension)))
    .sort()
    .map((path) => [path, readFileSync(new URL(path, root), 'utf8')]);
}

// Colour contrast (WCAG 2.2), for literal hex colours.

function luminance(hex: string): number {
  const channel = (offset: number) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

/** A token's literal hex value, following `var()` references within the same palette. */
export function resolveColour(tokens: Map<string, string>, name: string): string {
  let value = tokens.get(name);
  for (let depth = 0; value?.startsWith('var('); depth += 1) {
    if (depth >= 10) throw new Error(`${name} refers to itself`);
    value = tokens.get(value.slice(4, -1).trim());
  }
  if (!value || !/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error(`${name} is not a literal colour: ${value}`);
  }
  return value;
}

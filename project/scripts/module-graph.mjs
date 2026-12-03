// The production module graph of @wolfmcnally/hielo-core and hielo, shared by the import-graph
// check (`check-module-graph.mjs`) and the manual's component graph (`component-graph.mjs`).
//
// The graph is the value imports of `packages/core/src` and `packages/svelte/src/lib`, tests
// left out: static imports, re-exports and `import()` with a literal specifier, read from
// TypeScript sources, from the `<script>` blocks of Svelte components and from component markup.
// An edge is a declaration that evaluates its module in the shipped code, as each format's
// compiler decides (see `importErased`): TypeScript erases only `import type` and `export type`,
// and a TypeScript component script also loses all-type imports and value-less re-exports.
// Workspace aliases resolve through the base tsconfig's `paths`; relative specifiers as the
// bundler resolves them: the file, a `.js` specifier's `.ts` source, an extensionless module or
// a directory's index. Packages outside the workspace are leaves; stylesheets are leaves that
// must exist. A workspace or relative specifier that names no production source, or an
// `import()` whose target cannot be known, is a refusal: an edge the analysis cannot see would
// let a cycle pass.
//
// Refusals also name every module cycle and every core file importing a Svelte-package file.
// A directory groups files; sharing one is not a dependency, so directory cycles are reported on
// their own.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

import { parse as parseSvelte } from 'svelte/compiler';
import ts from 'typescript';

const SOURCE_ROOTS = ['packages/core/src', 'packages/svelte/src/lib'];
const CORE = 'packages/core/';
const SVELTE = 'packages/svelte/';
const LEAF_EXTENSIONS = ['.css'];

const toPosix = (path) => path.split(sep).join('/');

function isProductionFile(path) {
  const name = path.slice(path.lastIndexOf('/') + 1);
  return (
    (name.endsWith('.ts') || name.endsWith('.svelte')) &&
    !name.endsWith('.d.ts') &&
    !/\.(test|spec)\./.test(name)
  );
}

function walk(root, directory, files) {
  for (const entry of readdirSync(join(root, directory), { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'test') {
        walk(root, path, files);
      }
    } else if (isProductionFile(path)) {
      files.push(path);
    }
  }
}

export function aliases(root) {
  const file = join(root, 'tsconfig.base.json');
  const read = ts.readConfigFile(file, (path) => readFileSync(path, 'utf8'));
  if (read.error) {
    throw new Error(
      `cannot read ${file}: ${ts.flattenDiagnosticMessageText(read.error.messageText, '\n')}`,
    );
  }
  const paths = read.config.compilerOptions?.paths ?? {};
  return new Map(
    Object.entries(paths).map(([name, [target]]) => [
      name,
      toPosix(relative(root, resolve(root, target))),
    ]),
  );
}

// What each source format's compiler erases (observed with the pinned compilers). TypeScript,
// under `verbatimModuleSyntax`, erases only `import type` and `export type`: `import { type A }
// from` is emitted as `import {} from` and still evaluates its module. In a TypeScript component
// script Svelte also drops an import whose every named specifier is a type, and a re-export with
// no value specifier, empty or not; an empty `import {} from` still evaluates. A JavaScript
// component script keeps every declaration.
const allTypes = (elements) =>
  elements.length > 0 && elements.every((element) => element.isTypeOnly);

function importErased(clause, svelteTs) {
  if (clause === undefined) {
    return false;
  }
  if (clause.phaseModifier === ts.SyntaxKind.TypeKeyword) {
    return true;
  }
  return (
    svelteTs &&
    clause.name === undefined &&
    clause.namedBindings !== undefined &&
    ts.isNamedImports(clause.namedBindings) &&
    allTypes(clause.namedBindings.elements)
  );
}

function exportErased(node, svelteTs) {
  if (node.isTypeOnly) {
    return true;
  }
  return (
    svelteTs &&
    node.exportClause !== undefined &&
    ts.isNamedExports(node.exportClause) &&
    node.exportClause.elements.every((element) => element.isTypeOnly)
  );
}

/**
 * The value specifiers of one script: [specifier, line] pairs; a non-literal import() is null.
 * With `keepTypes`, type-only imports, re-exports and `import('x')` types count too.
 */
function valueSpecifiers(code, fileName, svelteTs, lineOffset = 0, keepTypes = false) {
  const source = ts.createSourceFile(
    fileName,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  // A file that does not parse would yield a partial graph: refuse it as a tool error.
  for (const diagnostic of source.parseDiagnostics ?? []) {
    const at = source.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line + 1 + lineOffset;
    throw new Error(
      `${fileName}:${at}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`,
    );
  }
  const found = [];
  const line = (node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) {
      if (keepTypes || !importErased(node.importClause, svelteTs)) {
        found.push([node.moduleSpecifier.text, line(node)]);
      }
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier !== undefined) {
      if (keepTypes || !exportErased(node, svelteTs)) {
        found.push([node.moduleSpecifier.text, line(node)]);
      }
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [argument] = node.arguments;
      found.push([
        argument !== undefined && ts.isStringLiteralLike(argument) ? argument.text : null,
        line(node),
      ]);
    } else if (ts.isImportTypeNode(node)) {
      // `import('x').T` in a type position is erased.
      if (!keepTypes) {
        return;
      }
      const argument = node.argument;
      found.push([
        ts.isLiteralTypeNode(argument) && ts.isStringLiteral(argument.literal)
          ? argument.literal.text
          : null,
        line(node),
      ]);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

/** The specifier of an `import()` in component markup: its literal text, or null. */
function literalSource(source) {
  if (source?.type === 'Literal' && typeof source.value === 'string') {
    return source.value;
  }
  if (source?.type === 'TemplateLiteral' && source.expressions.length === 0) {
    return source.quasis[0].value.cooked;
  }
  return null;
}

/** `import()` expressions in a component's markup, as [specifier, offset] pairs. */
function templateImports(node, found = []) {
  if (Array.isArray(node)) {
    for (const child of node) {
      templateImports(child, found);
    }
  } else if (node !== null && typeof node === 'object') {
    if (node.type === 'ImportExpression') {
      found.push([literalSource(node.source), node.start]);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key !== 'parent' && key !== 'metadata') {
        templateImports(value, found);
      }
    }
  }
  return found;
}

/**
 * Every value specifier of a source file, as [specifier, line] pairs (a non-literal `import()`
 * is null); with `keepTypes`, type-only specifiers too.
 */
/** Whether a bare specifier names a workspace package (`@wolfmcnally/hielo-core`, `@wolfmcnally/hielo`) or one of its subpaths. */
export function isWorkspaceSpecifier(specifier) {
  return (
    specifier === '@wolfmcnally/hielo' ||
    specifier.startsWith('@wolfmcnally/hielo/') ||
    specifier.startsWith('@wolfmcnally/hielo-')
  );
}

export function specifiersOf(root, file, { keepTypes = false } = {}) {
  const code = readFileSync(join(root, file), 'utf8');
  if (!file.endsWith('.svelte')) {
    return valueSpecifiers(code, file, false, 0, keepTypes);
  }
  const lineAt = (offset) => code.slice(0, offset).split('\n').length;
  const ast = parseSvelte(code, { modern: true, filename: file });
  const found = [];
  for (const script of [ast.module, ast.instance]) {
    if (script != null) {
      const offset = lineAt(script.content.start) - 1;
      const text = code.slice(script.content.start, script.content.end);
      const svelteTs = script.attributes.some(
        (attribute) =>
          attribute.name === 'lang' &&
          Array.isArray(attribute.value) &&
          attribute.value.map((part) => part.data).join('') === 'ts',
      );
      for (const [specifier, line] of valueSpecifiers(text, file, svelteTs, offset, keepTypes)) {
        found.push([specifier, line + offset]);
      }
    }
  }
  for (const [specifier, at] of templateImports(ast.fragment)) {
    found.push([specifier, lineAt(at)]);
  }
  return found;
}

export function resolveSpecifier(root, from, specifier, alias, production) {
  if (alias.has(specifier)) {
    return { file: alias.get(specifier) };
  }
  // A single wildcard is supported by TypeScript paths, including the locale subpaths.
  for (const [pattern, target] of alias) {
    const star = pattern.indexOf('*');
    if (star < 0) continue;
    const prefix = pattern.slice(0, star);
    const suffix = pattern.slice(star + 1);
    if (
      specifier.startsWith(prefix) &&
      specifier.endsWith(suffix) &&
      specifier.length >= prefix.length + suffix.length
    ) {
      const part = specifier.slice(prefix.length, specifier.length - suffix.length);
      const file = target.replace('*', () => part);
      return production.has(file) ? { file } : { unresolved: true };
    }
  }
  // A stylesheet is a leaf of the graph, but it must exist: a workspace package's stylesheet
  // subpath resolves through its package.json `exports` (`./dist/...` -> source root) or beside
  // the package's entry point.
  const stylesheet = LEAF_EXTENSIONS.some((extension) => specifier.endsWith(extension));
  const existing = (path) =>
    existsSync(join(root, path)) ? { leaf: true, file: path } : { unresolved: true };
  const relativeSpecifier = specifier.startsWith('./') || specifier.startsWith('../');
  if (!relativeSpecifier) {
    if (!isWorkspaceSpecifier(specifier)) {
      return { leaf: true };
    }
    const owner = [...alias.keys()].find((name) => specifier.startsWith(`${name}/`));
    if (stylesheet && owner !== undefined) {
      const entry = alias.get(owner);
      const sourceRoot = dirname(entry);
      const subpath = specifier.slice(owner.length + 1);
      let dir = sourceRoot;
      while (dir && dir !== '.') {
        const manifestPath = join(root, dir, 'package.json');
        if (existsSync(manifestPath)) {
          const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
          const exported = manifest.exports?.[`./${subpath}`];
          const target = typeof exported === 'string' ? exported : exported?.default;
          if (typeof target === 'string' && target.startsWith('./dist/')) {
            const mapped = `${sourceRoot}/${target.slice('./dist/'.length)}`;
            if (existsSync(join(root, mapped))) {
              return { leaf: true, file: mapped };
            }
          }
          break;
        }
        const next = dirname(dir);
        if (next === dir) {
          break;
        }
        dir = next;
      }
      return existing(`${sourceRoot}/${subpath}`);
    }
    return { unresolved: true };
  }
  if (stylesheet) {
    return existing(toPosix(join(dirname(from), specifier)));
  }
  // Bundler resolution as the workspace uses it: the file itself, a `.js` specifier's `.ts`
  // source (`x.svelte.js` is `x.svelte.ts`), an extensionless TypeScript module, or a
  // directory's index.
  const base = toPosix(join(dirname(from), specifier));
  const candidates = [base];
  if (base.endsWith('.js')) {
    candidates.push(`${base.slice(0, -3)}.ts`);
  } else if (!/\.(ts|svelte)$/.test(base)) {
    candidates.push(`${base}.ts`, `${base}/index.ts`);
  }
  const file = candidates.find((candidate) => production.has(candidate));
  return file === undefined ? { unresolved: true } : { file };
}

/** Tarjan's strongly connected components of a graph given as Map<node, Set<node>>. */
function components(graph) {
  let index = 0;
  const indices = new Map();
  const low = new Map();
  const stack = [];
  const onStack = new Set();
  const result = [];
  const connect = (node) => {
    indices.set(node, index);
    low.set(node, index);
    index += 1;
    stack.push(node);
    onStack.add(node);
    for (const next of graph.get(node) ?? []) {
      if (!indices.has(next)) {
        connect(next);
        low.set(node, Math.min(low.get(node), low.get(next)));
      } else if (onStack.has(next)) {
        low.set(node, Math.min(low.get(node), indices.get(next)));
      }
    }
    if (low.get(node) === indices.get(node)) {
      const members = [];
      let member;
      do {
        member = stack.pop();
        onStack.delete(member);
        members.push(member);
      } while (member !== node);
      result.push(members.sort());
    }
  };
  for (const node of [...graph.keys()].sort()) {
    if (!indices.has(node)) {
      connect(node);
    }
  }
  return result;
}

const cyclic = (graph) =>
  components(graph).filter(
    (members) => members.length > 1 || graph.get(members[0])?.has(members[0]),
  );

/** Nodes ordered so that each comes after everything it depends on. */
export function bottomUp(graph) {
  const order = [];
  const seen = new Set();
  const visit = (node) => {
    if (seen.has(node)) {
      return;
    }
    seen.add(node);
    for (const next of [...(graph.get(node) ?? [])].sort()) {
      visit(next);
    }
    order.push(node);
  };
  for (const node of [...graph.keys()].sort()) {
    visit(node);
  }
  return order;
}

/**
 * The production module graph of the workspace at `root`: its files, the value-import graph as
 * Map<file, Set<file>>, the edge count, every refusal, and the directory graph with its cycles.
 * Throws when the sources cannot be read or parsed.
 */
export function analyze(root) {
  const files = [];
  for (const sourceRoot of SOURCE_ROOTS) {
    if (!existsSync(join(root, sourceRoot)) || !statSync(join(root, sourceRoot)).isDirectory()) {
      throw new Error(`missing production source directory ${sourceRoot}`);
    }
    walk(root, sourceRoot, files);
  }
  const production = new Set(files);
  const alias = aliases(root);
  const graph = new Map(files.map((file) => [file, new Set()]));
  const cssTargets = new Map(files.map((file) => [file, new Set()]));
  const refusals = [];
  let edges = 0;

  for (const file of files) {
    for (const [specifier, line] of specifiersOf(root, file)) {
      const at = `${file}:${line}`;
      if (specifier === null) {
        refusals.push(`${at}: import() of a computed specifier, whose target cannot be known`);
        continue;
      }
      const target = resolveSpecifier(root, file, specifier, alias, production);
      if (target.unresolved || (!target.leaf && !production.has(target.file))) {
        refusals.push(`${at}: '${specifier}' names no production source`);
        continue;
      }
      if (target.file !== undefined && file.startsWith(CORE) && target.file.startsWith(SVELTE)) {
        refusals.push(`${at}: @wolfmcnally/hielo-core imports the Svelte package ('${specifier}')`);
      }
      if (target.leaf) {
        if (
          target.file !== undefined &&
          SOURCE_ROOTS.some((sourceRoot) => target.file.startsWith(`${sourceRoot}/`))
        ) {
          cssTargets.get(file).add(target.file);
        }
        continue;
      }
      if (!graph.get(file).has(target.file)) {
        graph.get(file).add(target.file);
        edges += 1;
      }
    }
  }

  for (const members of cyclic(graph)) {
    refusals.push(`module cycle: ${members.join(' <-> ')}`);
  }

  const directories = new Map();
  for (const [file, targets] of graph) {
    const from = dirname(file);
    if (!directories.has(from)) {
      directories.set(from, new Set());
    }
    for (const target of targets) {
      if (dirname(target) !== from) {
        directories.get(from).add(dirname(target));
      }
    }
    for (const target of cssTargets.get(file)) {
      const targetDir = dirname(target);
      if (targetDir !== from && !SOURCE_ROOTS.includes(targetDir)) {
        if (!directories.has(targetDir)) {
          directories.set(targetDir, new Set());
        }
        directories.get(from).add(targetDir);
      }
    }
  }
  const directoryCycles = cyclic(directories);

  return { files, graph, edges, refusals, directories, directoryCycles };
}

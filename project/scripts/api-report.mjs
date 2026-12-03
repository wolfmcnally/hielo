// The public API report: every export of every public entry point of the packed packages, with
// its kind and its declaration as TypeScript prints it, plus every package-local type those
// declarations reach without exporting it. Generated into the manual by `release:docs`; the
// release witness requires the committed chapter to equal a fresh report of the tarballs, so any
// change to the public surface, including one inside a referenced private type, is a diff.
//
// The packages are laid out as a consumer installs them and read with Node16 resolution through
// their `exports`, which is what a consumer's compiler sees.
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const PROJECT = fileURLToPath(new URL('..', import.meta.url));
const toPosix = (path) => path.split(sep).join('/');

/**
 * Third-party packages declared by workspace publishable packages, resolved from their workspace
 * node_modules so the consumer-layout compiler resolves the same types without a hardcoded list.
 */
function discoverExternals() {
  const packagesDir = join(PROJECT, 'packages');
  const workspaceNames = new Set();
  const packageDirs = readdirSync(packagesDir, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(join(packagesDir, entry.name, 'package.json')),
    )
    .map((entry) => join(packagesDir, entry.name));
  const manifests = packageDirs.map((dir) => ({
    dir,
    manifest: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')),
  }));
  for (const { manifest } of manifests) {
    workspaceNames.add(manifest.name);
  }
  const externals = {};
  for (const { dir, manifest } of manifests) {
    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
      for (const name of Object.keys(manifest[field] ?? {})) {
        if (workspaceNames.has(name) || name in externals) continue;
        const candidate = [
          join(dir, 'node_modules', name),
          join(PROJECT, 'node_modules', name),
        ].find((path) => existsSync(join(path, 'package.json')));
        if (candidate !== undefined) {
          externals[name] = candidate;
        }
      }
    }
  }
  return externals;
}

const EXTERNAL = discoverExternals();
const OPTIONS = {
  module: ts.ModuleKind.Node16,
  moduleResolution: ts.ModuleResolutionKind.Node16,
  target: ts.ScriptTarget.ES2022,
  strict: true,
  noEmit: true,
  types: [],
};

function kindOf(symbol, declaration) {
  const file = declaration.getSourceFile().fileName;
  if (/\.(svelte\.d|d\.svelte)\.ts$/.test(file) && ts.isVariableDeclaration(declaration)) {
    return 'component';
  }
  if (ts.isFunctionDeclaration(declaration)) return 'function';
  if (ts.isClassDeclaration(declaration)) return 'class';
  if (ts.isInterfaceDeclaration(declaration)) return 'interface';
  if (ts.isTypeAliasDeclaration(declaration)) return 'type';
  if (ts.isEnumDeclaration(declaration)) return 'enum';
  if (ts.isVariableDeclaration(declaration)) return 'constant';
  throw new Error(`${symbol.name}: unexpected declaration kind ${ts.SyntaxKind[declaration.kind]}`);
}

const printer = ts.createPrinter({ removeComments: true });
function print(declaration) {
  const node = ts.isVariableDeclaration(declaration) ? declaration.parent.parent : declaration;
  return printer.printNode(ts.EmitHint.Unspecified, node, declaration.getSourceFile()).trim();
}

/** Lays the packages out as a consumer's node_modules; returns that directory. */
function install(at, roots) {
  for (const root of roots) {
    const { name } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    cpSync(root, join(at, 'node_modules', name), { recursive: true });
  }
  for (const [name, target] of Object.entries(EXTERNAL)) {
    mkdirSync(dirname(join(at, 'node_modules', name)), { recursive: true });
    symlinkSync(target, join(at, 'node_modules', name), 'dir');
  }
  writeFileSync(join(at, 'package.json'), '{"type":"module","private":true}\n');
}

/** The report for the extracted package roots (each a tarball's `package/` directory). */
export function apiReport(roots) {
  // The compiler reports real paths; on macOS the temporary directory is behind a symlink.
  const at = realpathSync(mkdtempSync(join(tmpdir(), 'hielo-api-')));
  try {
    install(at, roots);
    const entries = [];
    for (const root of roots) {
      const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
      for (const [key, target] of Object.entries(manifest.exports)) {
        const specifier = key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`;
        const stylesheet = (typeof target === 'string' ? target : target.default).endsWith('.css');
        entries.push({
          specifier,
          stylesheet,
          packageRoot: join(at, 'node_modules', manifest.name),
        });
      }
    }
    const probe = join(at, 'probe.ts');
    writeFileSync(
      probe,
      entries.map((entry, n) => `import * as e${n} from '${entry.specifier}';\n`).join(''),
    );
    const program = ts.createProgram([probe], OPTIONS);
    const checker = program.getTypeChecker();
    const problems = ts
      .getPreEmitDiagnostics(program)
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
    if (problems.length > 0) {
      throw new Error(`the packed declarations do not type-check:\n${problems.join('\n')}`);
    }
    const installed = entries.map((entry) => entry.packageRoot + sep);
    const ours = (file) => installed.some((root) => file.startsWith(root));
    const where = (declaration) =>
      toPosix(relative(join(at, 'node_modules'), declaration.getSourceFile().fileName));
    const resolveAlias = (symbol) =>
      symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    // An export reached through any `export type` (or `import type`) link is a type to its
    // consumers whatever it declares, so the report records it.
    const typeOnly = (symbol) => {
      for (let link = symbol; link !== undefined && link.flags & ts.SymbolFlags.Alias;) {
        for (const declaration of link.declarations ?? []) {
          if (declaration.isTypeOnly || declaration.parent?.parent?.isTypeOnly) return true;
        }
        const next = checker.getImmediateAliasedSymbol(link);
        link = next === link ? undefined : next;
      }
      return false;
    };
    const probeFile = program.getSourceFile(probe);
    const lines = [
      '# Public API',
      '',
      'Every export of every public entry point of the two packages, generated from the declarations packed in the release tarballs by `./bin/pnpm run release:docs`. The release check refuses tarballs whose declarations differ from this page, so any change to the public surface shows here as a diff. Before the first public release this records the surface; it promises nothing ([Versioning](versioning.md)).',
      '',
      'Each entry lists its exports by name with their kind and declaration, then the types those declarations use that the package does not export.',
      '',
    ];
    // Exported anywhere: a type one entry uses and another exports is that entry's record.
    const exportsOf = probeFile.statements.map((statement, n) => {
      if (entries[n].stylesheet) return [];
      const module = checker.getSymbolAtLocation(statement.moduleSpecifier);
      if (module === undefined) {
        throw new Error(`${entries[n].specifier} does not resolve`);
      }
      return checker
        .getExportsOfModule(module)
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    });
    const exportedTargets = new Set(exportsOf.flat().map(resolveAlias));
    entries.forEach((entry, n) => {
      lines.push(`## \`${entry.specifier}\``, '');
      if (entry.stylesheet) {
        lines.push('A stylesheet, imported for its side effect.', '');
        return;
      }
      const exported = exportsOf[n];
      const internal = new Map();
      const visit = (node) => {
        let name;
        if (ts.isTypeReferenceNode(node)) name = node.typeName;
        else if (ts.isExpressionWithTypeArguments(node)) name = node.expression;
        else if (ts.isTypeQueryNode(node)) name = node.exprName;
        else if (ts.isImportTypeNode(node) && node.qualifier !== undefined) name = node.qualifier;
        if (name !== undefined) {
          const identifier = ts.isQualifiedName(name)
            ? name.right
            : ts.isPropertyAccessExpression(name)
              ? name.name
              : name;
          const found = checker.getSymbolAtLocation(identifier);
          if (found === undefined) {
            throw new Error(`${where(node)}: ${identifier.getText()} does not resolve`);
          }
          const symbol = resolveAlias(found);
          if (!(symbol.flags & ts.SymbolFlags.TypeParameter) && !exportedTargets.has(symbol)) {
            for (const declaration of symbol.declarations ?? []) {
              if (ours(declaration.getSourceFile().fileName)) {
                // Every declaration of the symbol: overloads and merged interfaces each count.
                const key = `${where(declaration)}#${symbol.name}`;
                const seen = internal.get(key) ?? [];
                if (!seen.includes(declaration)) {
                  internal.set(key, [...seen, declaration]);
                  visit(declaration);
                }
              }
            }
          }
        }
        ts.forEachChild(node, visit);
      };
      lines.push('```ts');
      for (const symbol of exported) {
        const target = resolveAlias(symbol);
        for (const declaration of target.declarations ?? []) {
          const only = typeOnly(symbol) ? ' (type-only export)' : '';
          lines.push(
            `// ${symbol.name}: ${kindOf(symbol, declaration)}${only}`,
            print(declaration),
            '',
          );
          visit(declaration);
        }
      }
      if (lines.at(-1) === '') lines.pop();
      lines.push('```', '');
      if (internal.size > 0) {
        lines.push('Unexported types they use:', '', '```ts');
        for (const key of [...internal.keys()].sort()) {
          lines.push(`// ${key}`, ...internal.get(key).map(print), '');
        }
        lines.pop();
        lines.push('```', '');
      }
    });
    return `${lines.join('\n').trimEnd()}\n`;
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
}

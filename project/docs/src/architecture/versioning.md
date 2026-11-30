# Versioning

Hielo uses [semantic versioning](https://semver.org/), with one rule stricter than it before 1.0.0. The first public release is the preview 0.1.0, an ordinary version with no prerelease suffix.

## Previews: 0.x

Releases are 0.x previews until a shipped release of a downstream application relies on Hielo. In a preview, a minor version may break compatibility with the public API below, and a patch version is only a backward-compatible fix; semantic versioning itself would let a 0.x patch break it too. The release notes say what each release changed. The code stays greenfield: a shape that turns out wrong is replaced, not kept beside its successor.

## From 1.0.0

Once a shipped application relies on Hielo, the next release is 1.0.0, and standard semantic versioning applies to the public API from then on: an incompatible change needs a major version, a backward-compatible addition or deprecation a minor version, and a backward-compatible fix a patch.

## One version for both packages

`@wolfmcnally/hielo-core` and `@wolfmcnally/hielo` are released together at the same version, and `@wolfmcnally/hielo` depends on exactly that version of `@wolfmcnally/hielo-core`. A change to either package moves both.

## What the public API is

The version rules cover:

- the exports of the public entry points, with their kinds and types, as the [Public API](public_api.md) report records them;
- the documented `--hielo-*` settings and the documented `hielo-*` class names;
- the documented events and callbacks, and what they receive;
- the documented keyboard behaviour of each component.

Anything else, including internal modules, undocumented classes and markup structure, can change in any release. Importing a path the packages do not export is not supported.

## Deprecation

From 1.0.0, an API to be removed is first marked deprecated in a minor release, with a migration note in the release notes and in its manual page, and is removed no earlier than the next major release.

## Releases

A release is built locally with `./bin/pnpm run release:pack -- --version <version>` (the default is `0.1.0`), which writes the two tarballs, their SHA-256 checksums and a file inventory to `project/.release/<version>/` without publishing anything. The [Release Notes](release_notes.md) chapter is the draft for the next release, generated from the unreleased changesets. Publishing, tags and npm access are the operator's.

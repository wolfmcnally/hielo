# License and Provenance

## The project license

Hielo's original code is licensed under the MIT License, decided by the owner on 2026-11-23 and recorded in [ADR-011](adr/adr_011_license_and_provenance.md). The workspace `LICENSE` holds the text, `NOTICE` states it, and `@wolfmcnally/hielo-core` and `@wolfmcnally/hielo` declare `"license": "MIT"`.

Third-party material keeps its own terms. Code adapted from an Apache-2.0 project such as Cloudscape stays under Apache-2.0 within MIT-licensed Hielo: the adapted file keeps its upstream copyright and license header, and the upstream `NOTICE` text it requires is carried in Hielo's `NOTICE`. Nothing third-party is relicensed.

## Adapted upstream code

Hielo may adapt selected code from Apache-2.0 projects such as Cloudscape when that materially reduces work. Every adapted file is recorded twice:

1. **In the file**, a header that keeps the upstream copyright and license notice, followed by an SPDX identifier and a line naming the upstream repository, exact commit and original path.
2. **In the [inspiration map](cloudscape_inspiration.md)'s adapted-code table**, one row with the Hielo file, upstream repository, commit, upstream path, license and a short description of the material changes.

The same commit appears in both places. An adaptation from a project other than Cloudscape is recorded the same way, in a table of its own.

## Notices

The workspace's `NOTICE` names the project and its copyright holder and lists every third-party attribution that redistribution requires. When adapted code carries an upstream `NOTICE`, its required text is reproduced there.

## Boundaries

Hielo never imports React to reuse Cloudscape logic, never imports Cloudscape's internal (`*/internal`) modules at runtime and prefers maintained public APIs over internal utilities. Adapting the source of a pure algorithm is permitted under the records above, provided the result imports no React and no Cloudscape module. AWS branding and console assets are never reused.

## Before a public release

A provenance and license review confirms that every adapted file has both records, that `NOTICE` is complete, that MIT distribution is compatible with everything adapted, and that each published package carries the license text.

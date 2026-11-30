# ADR-011: License, Source Provenance and Cloudscape Updates

**Status:** Proposed, 2026-11-23; **the license was decided by the owner on 2026-11-23: MIT.** Brief section 19.

## Problem

Hielo studies Cloudscape, which is Apache-2.0 licensed, and may adapt selected code. Distribution needs a project license, preserved attribution and an auditable record of anything adapted.

## Options

For the license: Apache-2.0, MIT, or another license chosen by the owner. For provenance: no record, a single upstream file, or a per-file record plus a notice.

## Decision

### Owner decision

**License: MIT**, decided by the owner on 2026-11-23 ("License will be MIT like all my open source"), in place of the Apache-2.0 this record had recommended. MIT applies to Hielo's original code; the workspace `LICENSE` carries it and both publishable packages declare it. Material adapted from elsewhere keeps its own license and notices: Apache-2.0 code from Cloudscape stays under Apache-2.0, with its copyright, license and `NOTICE` text preserved, and is never relicensed.

### Inherited semantics

- Every adapted file records the upstream repository, exact commit, original path, original license and the material changes, and preserves the upstream copyright and license header.
- Required attribution is carried in the workspace's `NOTICE`.
- Hielo uses stable public APIs over Cloudscape internals, never imports React to reuse Cloudscape logic, and keeps its own names, branding and visual identity.

The record format and where it lives are described in [License and Provenance](../license_and_provenance.md). The upstream revisions examined, the behavioural deviations and the adapted-code table are in the [Cloudscape inspiration map](../cloudscape_inspiration.md).

## Rationale

Per-file provenance makes a later compliance review a lookup rather than an investigation, and makes deviation from upstream a recorded choice.

## Consequences

- No code has been adapted as of this record; the adapted-code table is empty.
- Cloudscape is reviewed periodically for semantic improvements, especially accessibility and resource-management patterns; line-by-line synchronization is a non-goal.
- A provenance and license compliance review happens before the first public release.

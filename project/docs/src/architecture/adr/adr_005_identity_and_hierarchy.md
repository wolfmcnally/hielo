# ADR-005: Resource Identity, the Parent-Child Graph and Unknown Children

**Status:** Proposed, 2026-11-23. Brief sections 7, 11 and 12.

## Problem

Selection, expansion, focus restoration and move operations all key on identity. Identities derived from position or display text drift when data is sorted, filtered or renamed.

## Options

1. Array indexes or display names as identity.
2. Consumer-supplied stable string identities, with a parent reference per record.
3. Consumer-supplied identities plus engine-generated surrogate keys.

## Decision

Option 2. A `ResourceId` is a stable string the source supplies, never a visible index. Where the same key can exist in two providers or collections, the identity is namespaced. A record names its parent by id, or none for a root, and may say whether it has children: `true`, `false` or unknown, the last being normal for remote trees. The engine validates uniqueness, the existence of every parent and the absence of cycles.

A tree is a parent-child relationship between resources; grouping rows by a shared property is a different model and is never simulated with synthetic folders. For S3-like stores, a provider adapter maps key prefixes to synthetic prefix resources; an object whose key looks like a folder marker remains a distinct resource from the prefix node it resembles.

## Rationale

Stable identity is what makes "selection survives sorting" and "expansion is restored after a filter" implementable at all. Keeping grouping separate stops a later grouped-table feature from distorting the tree model.

## Consequences

- The workspace's `fixtures/object-tree.json` exercises the distinctions: namespaced ids (`prefix:media/` and `object:media/` are different resources), an empty prefix, and a prefix whose children are not loaded.
- Display names may collide; nothing keys on them.

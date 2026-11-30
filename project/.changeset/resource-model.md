---
'@wolfmcnally/hielo-core': minor
---

Add the resource model: `ResourceRecord` with tri-state `hasChildren`, the query model (`CollectionQuery`, `SortRule`, `PageRequest` with one-based offset pages and cursor pages), a serializable `FilterExpression` carrier, provider contracts (`ResourceSource`, `CollectionPage`, `SourceCapabilities`, `AbortSignalLike`) and `validateHierarchy`, which reports invalid entries, duplicate identities, missing parents, cycles and contradicted `hasChildren` independent of input order.

Breaking: `findDuplicateId` is removed; `validateHierarchy` reports duplicate identities with their counts. `ResourceRecord` fields are now `readonly`: records are values the engine never mutates, and a consumer changes one by replacing it.

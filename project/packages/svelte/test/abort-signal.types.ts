// Type-level check, not a test: core declares its own signal type so it needs no DOM types.
// This package has them, so its type check proves a native AbortSignal satisfies the contract.
import type { AbortSignalLike } from '@wolfmcnally/hielo-core';

export const nativeSignal: AbortSignalLike = new AbortController().signal;

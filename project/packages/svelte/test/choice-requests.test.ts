import type { AbortSignalLike } from '@wolfmcnally/hielo-core';
import { describe, expect, it, vi } from 'vitest';

import { createTestAbortHandle, drain } from '../../core/test/controllable-source';
import { createChoiceRequests } from '../src/lib/state/index';
import type { ChoicePage, ChoiceRequest } from '../src/lib/state/index';

const option = (value: string) => ({ value, label: value });

function fixture(limit = 2, deduplicateValues = false) {
  const calls: {
    request: ChoiceRequest;
    signal: AbortSignalLike;
    resolve(page: ChoicePage): void;
    reject(error: unknown): void;
  }[] = [];
  const requests = createChoiceRequests({
    limit,
    deduplicateValues,
    createAbortHandle: createTestAbortHandle,
    load: (request, signal) =>
      new Promise((resolve, reject) => calls.push({ request, signal, resolve, reject })),
  });
  return { requests, calls };
}

describe('bounded choice requests', () => {
  it('retires before abort and ignores old replies after same-query refresh or query replacement', async () => {
    const { requests, calls } = fixture();
    expect(requests.state.status).toBe('idle');
    expect(calls).toHaveLength(0);
    requests.setQuery('work');
    await drain();
    calls[0]!.signal.addEventListener('abort', () =>
      expect(requests.state).toMatchObject({ text: 'work', status: 'loading' }),
    );
    requests.refresh();
    await drain();
    expect(calls[0]!.signal.aborted).toBe(true);
    expect(calls[1]!.request).toEqual(calls[0]!.request);
    requests.setQuery('home');
    await drain();
    expect(calls[1]!.signal.aborted).toBe(true);
    calls[2]!.resolve({ options: [option('current')] });
    calls[0]!.resolve({ options: [option('old')] });
    calls[1]!.reject(new Error('late'));
    await drain();
    expect(requests.state).toEqual({ text: 'home', status: 'ready', options: [option('current')] });
    requests.setQuery('home');
    await drain();
    expect(calls).toHaveLength(3);
  });

  it('clears previously accepted options at refresh and retries an initial failure explicitly', async () => {
    const { requests, calls } = fixture();
    requests.refresh();
    await drain();
    calls[0]!.resolve({ options: [option('accepted')], nextCursor: 'cursor' });
    await drain();
    requests.loadMore();
    await drain();
    requests.refresh();
    await drain();
    expect(calls[1]!.signal.aborted).toBe(true);
    expect(calls[2]!.request).not.toHaveProperty('cursor');
    expect(requests.state).toEqual({ text: '', status: 'loading', options: [] });
    calls[1]!.resolve({ options: [option('retired continuation')] });
    calls[2]!.reject(new Error('first page failed'));
    await drain();
    expect(requests.state).toMatchObject({ status: 'error', options: [] });
    requests.refresh();
    await drain();
    calls[3]!.resolve({ options: [option('retried')] });
    await drain();
    expect(requests.state).toMatchObject({ status: 'ready', options: [option('retried')] });
  });

  it('retains accepted choices and their order across a bounded continuation and retry', async () => {
    const { requests, calls } = fixture();
    requests.refresh();
    await drain();
    const first = { label: 'Team', options: [option('a')] };
    calls[0]!.resolve({ options: [first], nextCursor: 'next' });
    await drain();
    requests.loadMore();
    requests.loadMore();
    await drain();
    expect(calls).toHaveLength(2);
    expect(calls[1]!.request).toEqual({ text: '', limit: 2, cursor: 'next' });
    expect(requests.state).toMatchObject({ status: 'loading-more', options: [first] });
    calls[1]!.reject(new Error('offline'));
    await drain();
    expect(requests.state).toMatchObject({
      status: 'load-more-error',
      options: [first],
      nextCursor: 'next',
    });
    requests.loadMore();
    await drain();
    expect(calls[2]!.request).toEqual(calls[1]!.request);
    const second = { label: 'Team', options: [option('b')] };
    calls[2]!.resolve({ options: [second] });
    await drain();
    expect(requests.state).toEqual({ text: '', status: 'ready', options: [first, second] });
    requests.loadMore();
    await drain();
    expect(calls).toHaveLength(3);
  });

  it.each([
    { options: [option('b')], nextCursor: 'next' },
    { options: [option('a')] },
    { options: [{ label: 'Too many', options: [option('b'), option('c'), option('d')] }] },
  ])('does not accept an invalid continuation %j', async (invalidPage) => {
    const { requests, calls } = fixture();
    requests.refresh();
    await drain();
    calls[0]!.resolve({ options: [option('a')], nextCursor: 'next' });
    await drain();
    requests.loadMore();
    await drain();
    calls[1]!.resolve(invalidPage);
    await drain();
    expect(requests.state).toMatchObject({
      status: 'load-more-error',
      options: [option('a')],
      nextCursor: 'next',
      error: expect.any(Error),
    });
  });

  it('keeps first occurrences in opt-in pages and counts duplicates against the request limit', async () => {
    const { requests, calls } = fixture(3, true);
    const a = { value: 'a', label: 'First A' };
    const b = { value: 'b', label: 'First B' };
    requests.refresh();
    await drain();
    calls[0]!.resolve({
      options: [a, { label: 'Duplicates', options: [option('a')] }],
      nextCursor: 'next',
    });
    await drain();
    expect(requests.state.options).toEqual([a]);

    requests.loadMore();
    await drain();
    calls[1]!.resolve({ options: [option('a'), option('a'), option('a'), option('a')] });
    await drain();
    expect(requests.state).toMatchObject({
      status: 'load-more-error',
      options: [a],
      nextCursor: 'next',
      error: expect.any(RangeError),
    });

    requests.loadMore();
    await drain();
    calls[2]!.resolve({ options: [option('a'), { label: 'New', options: [b, option('b')] }] });
    await drain();
    expect(requests.state).toEqual({
      text: '',
      status: 'ready',
      options: [a, { label: 'New', options: [b] }],
    });
  });

  it('rejects invalid bounds and disposes without accepting late results', async () => {
    expect(() => fixture(0)).toThrow(RangeError);
    expect(() => fixture(1.5)).toThrow(RangeError);
    const { requests, calls } = fixture();
    const listener = vi.fn();
    requests.subscribe(listener);
    requests.refresh();
    await drain();
    requests.dispose();
    expect(calls[0]!.signal.aborted).toBe(true);
    calls[0]!.resolve({ options: [option('old')] });
    requests.refresh();
    requests.setQuery('ignored');
    await drain();
    expect(calls).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

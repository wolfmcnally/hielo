import { englishMessages } from '../src/lib/locale/messages';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';

import { createActionRunner, eligibility } from '../src/lib/actions/actions.svelte';
import type { ActionEvent, ActionHandler, ResourceAction } from '../src/lib/actions/actions.svelte';

type Value = { readonly name: string };
const action: ResourceAction<Value> = { id: 'delete', label: 'Delete' };
const event = (ids: string[], loaded = ids.length): ActionEvent<Value> => ({
  action: 'delete',
  scope: 'selection',
  ids,
  records: ids.slice(0, loaded).map((id) => ({ id, value: { name: id } })),
  complete: loaded === ids.length,
  query: {},
  kind: 'remote',
});

function deferred() {
  let resolve!: (value: void | 'cancelled') => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void | 'cancelled'>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setup(handler: ActionHandler<Value>) {
  const reports: [string, boolean][] = [];
  let runner!: ReturnType<typeof createActionRunner<Value>>;
  const stop = $effect.root(() => {
    runner = createActionRunner<Value>(
      () => handler,
      (message, assertive) => reports.push([message, assertive]),
      () => englishMessages.actions,
    );
  });
  return { runner, reports, stop };
}

describe('the action runner', () => {
  it('snapshots every selected id and blocks a repeat while pending', async () => {
    const pending = deferred();
    const seen: ActionEvent<Value>[] = [];
    const { runner, reports, stop } = setup((e) => {
      seen.push(e);
      return pending.promise;
    });
    const ids = ['a', 'b', 'c'];
    expect(runner.run(action, event(ids, 1))).toBe(true);
    ids.push('d');
    expect(runner.run(action, event(['x']))).toBe(false);
    expect([seen[0]!.ids, seen[0]!.complete, Object.isFrozen(seen[0]!.ids)]).toEqual([
      ['a', 'b', 'c'],
      false,
      true,
    ]);
    expect(runner.status('selection')?.state).toBe('pending');
    pending.resolve();
    await pending.promise;
    flushSync();
    expect([runner.status('selection'), reports]).toEqual([
      undefined,
      [['Delete completed', false]],
    ]);
    stop();
  });

  it('records a rejection against its own target and reports nothing on cancel', async () => {
    const first = deferred();
    const { runner, reports, stop } = setup((e) =>
      e.ids[0] === 'a' ? first.promise : 'cancelled',
    );
    runner.run(action, { ...event(['a']), scope: 'row' });
    runner.run(action, { ...event(['b']), scope: 'row' });
    first.reject(new Error('Permission denied'));
    await first.promise.catch(() => {});
    await Promise.resolve();
    flushSync();
    expect(runner.status('row:a')).toEqual({
      state: 'failed',
      label: 'Delete',
      message: 'Permission denied',
    });
    expect(runner.status('row:b')).toBeUndefined();
    expect(reports).toEqual([['Delete failed: Permission denied', true]]);
    stop();
  });

  it('gives the eligibility reason, and refuses an empty selection', () => {
    const restricted: ResourceAction<Value> = {
      ...action,
      isEligible: (e) => (e.complete ? true : 'Load every selected resource first'),
    };
    expect(eligibility(restricted, event(['a', 'b'], 1), englishMessages.actions)).toBe(
      'Load every selected resource first',
    );
    expect(eligibility(restricted, event(['a']), englishMessages.actions)).toBe(true);
    expect(eligibility(action, event([]), englishMessages.actions)).toBe('Select resources first');
  });

  it('refuses to run without a handler, so nothing completes', () => {
    const reports: [string, boolean][] = [];
    let runner!: ReturnType<typeof createActionRunner<Value>>;
    const stop = $effect.root(() => {
      runner = createActionRunner<Value>(
        () => undefined,
        (message, assertive) => reports.push([message, assertive]),
        () => englishMessages.actions,
      );
    });
    expect(runner.run(action, event(['a']))).toBe(false);
    expect([reports, runner.status('selection')]).toEqual([[], undefined]);
    stop();
  });
});

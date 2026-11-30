import type { CollectionQuery, ResourceId, ResourceRecord } from '@wolfmcnally/hielo-core';
import { SvelteMap } from 'svelte/reactivity';

import type { HieloMessages } from '../locale/messages.js';

/**
 * What an action is invoked on: an immutable snapshot taken at invocation. A bulk action
 * (`selection`) carries every selected id, across pages; `records` holds those of them that are
 * loaded, and `complete` says whether that is all of them.
 */
export interface ActionEvent<T> {
  readonly action: string;
  readonly scope: 'row' | 'selection';
  readonly ids: readonly ResourceId[];
  readonly records: readonly ResourceRecord<T>[];
  readonly complete: boolean;
  readonly query: CollectionQuery;
  readonly kind: 'local' | 'remote';
}

/** A domain-defined action. Hielo renders it; the application authorizes and performs it. */
export interface ResourceAction<T> {
  readonly id: string;
  readonly label: string;
  readonly description?: string | undefined;
  /** Where the action is offered; both by default. */
  readonly placement?: 'row' | 'bulk' | 'both' | undefined;
  /** `true` when the action applies, otherwise the reason it does not. */
  readonly isEligible?: ((event: ActionEvent<T>) => true | string) | undefined;
}

/**
 * The application's handler. Resolve with `'cancelled'` when the user declined a confirmation;
 * reject with an `Error` whose message is shown.
 */
export type ActionHandler<T> = (
  event: ActionEvent<T>,
) => Promise<void | 'cancelled'> | void | 'cancelled';

export interface ActionStatus {
  readonly state: 'pending' | 'failed';
  readonly label: string;
  /** The error's own message; absent when it gave none, so the view shows its catalogue's. */
  readonly message?: string | undefined;
}

export interface ActionRunner<T> {
  /**
   * Runs an action; refused (false) without a handler, or while an invocation on the same target
   * is pending.
   */
  run(action: ResourceAction<T>, event: ActionEvent<T>): boolean;
  /** The pending or failed state of the target (`row:<id>` or `selection`). */
  status(target: string): ActionStatus | undefined;
  /** The ids of rows with an action still pending. A failed status stays for when the row shows. */
  pendingRows(): string[];
}

export const actionTarget = (event: Pick<ActionEvent<unknown>, 'scope' | 'ids'>): string =>
  event.scope === 'row' ? `row:${event.ids[0] ?? ''}` : 'selection';

/** Eligibility of an action for an event: `true`, or the reason it is unavailable. */
export function eligibility<T>(
  action: ResourceAction<T>,
  event: ActionEvent<T>,
  messages: HieloMessages['actions'],
): true | string {
  if (event.ids.length === 0) {
    return messages.selectFirst;
  }
  return action.isEligible?.(event) ?? true;
}

function messageOf(error: unknown): string | undefined {
  return error instanceof Error && error.message !== '' ? error.message : undefined;
}

/**
 * Tracks each invocation against the target it was started on. A later selection change never
 * moves a running invocation's outcome to other rows.
 */
export function createActionRunner<T>(
  handler: () => ActionHandler<T> | undefined,
  report: (message: string, assertive: boolean) => void,
  messages: () => HieloMessages['actions'],
): ActionRunner<T> {
  const states = new SvelteMap<string, ActionStatus>();
  return {
    run(action, event) {
      const target = actionTarget(event);
      const perform = handler();
      // Without a handler nothing performs the action, so nothing completes.
      if (perform === undefined || states.get(target)?.state === 'pending') {
        return false;
      }
      const snapshot: ActionEvent<T> = Object.freeze({
        ...event,
        ids: Object.freeze([...event.ids]),
        records: Object.freeze([...event.records]),
      });
      const settle = (outcome: void | 'cancelled') => {
        states.delete(target);
        if (outcome !== 'cancelled') {
          report(messages().completed({ label: action.label }), false);
        }
      };
      const fail = (error: unknown) => {
        const message = messageOf(error);
        states.set(target, { state: 'failed', label: action.label, message });
        report(
          messages().failedWith({ label: action.label, message: message ?? messages().failed }),
          true,
        );
      };
      let result: ReturnType<ActionHandler<T>>;
      try {
        result = perform(snapshot);
      } catch (error) {
        fail(error);
        return true;
      }
      if (result instanceof Promise) {
        states.set(target, { state: 'pending', label: action.label });
        result.then(settle, fail);
      } else {
        settle(result);
      }
      return true;
    },
    status: (target) => states.get(target),
    pendingRows: () =>
      [...states.entries()]
        .filter(([key, status]) => key.startsWith('row:') && status.state === 'pending')
        .map(([key]) => key.slice(4)),
  };
}

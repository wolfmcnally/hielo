import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createAnnouncer } from '../src/lib/a11y/announcer.svelte';

describe('createAnnouncer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  // Records every value the region shows, as assistive technology would observe it.
  function watch(read: () => string) {
    const seen: string[] = [];
    const stop = $effect.root(() => {
      $effect(() => {
        seen.push(read());
      });
    });
    flushSync();
    return { seen, stop };
  }

  it('shows a message after its delay', () => {
    const announcer = createAnnouncer({ delayMs: 100 });
    announcer.announce('Saved');
    expect(announcer.polite).toBe('');
    vi.advanceTimersByTime(100);
    expect(announcer.polite).toBe('Saved');
  });

  it('clears and sets a repeated message so it is announced again', () => {
    const announcer = createAnnouncer({ delayMs: 100 });
    const { seen, stop } = watch(() => announcer.polite);
    announcer.announce('Copied');
    vi.advanceTimersByTime(100);
    flushSync();
    announcer.announce('Copied');
    flushSync();
    vi.advanceTimersByTime(100);
    flushSync();
    expect(seen).toEqual(['', 'Copied', '', 'Copied']);
    stop();
  });

  // Advances in small steps, flushing after each, so every value the region takes is seen.
  function elapse(ms: number) {
    for (let t = 0; t < ms; t += 10) {
      vi.advanceTimersByTime(10);
      flushSync();
    }
  }

  it('coalesces rapid messages to the last', () => {
    const announcer = createAnnouncer({ delayMs: 100 });
    const { seen, stop } = watch(() => announcer.polite);
    announcer.announce('One');
    elapse(40);
    announcer.announce('Two');
    elapse(40);
    announcer.announce('Three');
    elapse(200);
    expect(seen).toEqual(['', 'Three']);
    stop();
  });

  it('keeps polite and assertive regions independent', () => {
    const announcer = createAnnouncer({ delayMs: 100 });
    announcer.announce('Saved');
    announcer.announce('Connection lost', { assertive: true });
    vi.advanceTimersByTime(100);
    expect(announcer.polite).toBe('Saved');
    expect(announcer.assertive).toBe('Connection lost');
  });

  it('announces nothing pending after dispose', () => {
    const announcer = createAnnouncer({ delayMs: 100 });
    announcer.announce('Late');
    announcer.dispose();
    vi.advanceTimersByTime(500);
    expect(announcer.polite).toBe('');
  });
});

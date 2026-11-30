// Screen-reader announcements through live regions (brief section 14). A component that
// changes state announces through an announcer; LiveRegion renders its two regions.

export interface AnnounceOptions {
  /** Interrupt the user: only for outcomes that need immediate attention. */
  assertive?: boolean;
  /** Write the delayed message only if this condition still holds. */
  when?: (() => boolean) | undefined;
}

export interface Announcer {
  readonly polite: string;
  readonly assertive: string;
  announce(message: string, options?: AnnounceOptions): void;
  /** Cancels a pending announcement. */
  dispose(): void;
}

export interface AnnouncerOptions {
  /**
   * Milliseconds between clearing a region and writing the latest message. Clearing first
   * makes a repeated message announce again; calls within the delay coalesce to the last.
   */
  delayMs?: number;
}

export function createAnnouncer({ delayMs = 100 }: AnnouncerOptions = {}): Announcer {
  const text = $state({ polite: '', assertive: '' });
  const timers: Record<'polite' | 'assertive', ReturnType<typeof setTimeout> | undefined> = {
    polite: undefined,
    assertive: undefined,
  };
  return {
    get polite() {
      return text.polite;
    },
    get assertive() {
      return text.assertive;
    },
    announce(message, options = {}) {
      const region = options.assertive ? 'assertive' : 'polite';
      clearTimeout(timers[region]);
      text[region] = '';
      timers[region] = setTimeout(() => {
        timers[region] = undefined;
        if (options.when?.() !== false) {
          text[region] = message;
        }
      }, delayMs);
    },
    dispose() {
      clearTimeout(timers.polite);
      clearTimeout(timers.assertive);
      timers.polite = timers.assertive = undefined;
    },
  };
}

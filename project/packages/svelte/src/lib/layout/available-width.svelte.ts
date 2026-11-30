// Layout coordination: the inline size an element has to fill, measured as layout changes. A
// view that adapts to its region (breadcrumbs that collapse, a split panel that leaves the main
// region its minimum) reads it, so no view needs another to tell it how wide the page is.
// Internal.
import type { Attachment } from 'svelte/attachments';

export interface AvailableWidth {
  /** Measures the element it is attached to. */
  readonly attach: Attachment<HTMLElement>;
  /** The element's content-box width in pixels; undefined on the server and before measuring. */
  readonly width: number | undefined;
}

export function createAvailableWidth(): AvailableWidth {
  let width = $state<number>();
  return {
    attach(element) {
      let frame: number | undefined;
      const observer = new ResizeObserver(([entry]) => {
        const next = entry!.contentRect.width;
        if (next === width) return;
        // The new width is applied before this frame paints, and the view it changes can resize
        // the element again within this delivery, which the browser would report as a resize
        // loop. Observing again on the next frame reports any size reached meanwhile instead.
        width = next;
        observer.disconnect();
        frame = requestAnimationFrame(() => {
          frame = undefined;
          observer.observe(element);
        });
      });
      observer.observe(element);
      return () => {
        if (frame !== undefined) cancelAnimationFrame(frame);
        observer.disconnect();
      };
    },
    get width() {
      return width;
    },
  };
}

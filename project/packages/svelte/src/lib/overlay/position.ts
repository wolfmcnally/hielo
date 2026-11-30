// Anchors an overlay (a menu, a popover, a tooltip) to its trigger. Hielo owns this small
// function instead of a positioning library (ADR-008): overlays sit in the top layer through
// the `popover` attribute, so placement is plain viewport geometry.

export type OverlaySide = 'block-start' | 'block-end' | 'inline-start' | 'inline-end';
export type Placement = 'bottom-start' | 'top-start' | 'left-start' | 'right-start';

export interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface PlacementInput {
  anchor: Rect;
  overlay: { width: number; height: number };
  viewport: { width: number; height: number };
  placement?: Placement | undefined;
  direction?: 'ltr' | 'rtl';
  /** Gap between the anchor and the overlay. */
  offset?: number;
  /** Least distance kept between the overlay and the viewport edge. */
  margin?: number;
}

export interface PlacementResult {
  top: number;
  left: number;
  placement: Placement;
  /** The most the overlay may measure on the chosen side; it scrolls its content beyond. */
  maxHeight: number;
  maxWidth: number;
}

export function computePlacement({
  anchor,
  overlay,
  viewport,
  placement = 'bottom-start',
  direction = 'ltr',
  offset = 4,
  margin = 8,
}: PlacementInput): PlacementResult {
  const maxWidth = Math.max(0, viewport.width - 2 * margin);
  const width = Math.min(overlay.width, maxWidth);
  if (placement === 'left-start' || placement === 'right-start') {
    const roomLeft = anchor.left - offset - margin;
    const right = anchor.left + anchor.width + offset;
    const roomRight = viewport.width - margin - right;
    const maxHeight = Math.max(0, viewport.height - 2 * margin);
    const top = Math.max(
      margin,
      Math.min(anchor.top, viewport.height - margin - Math.min(overlay.height, maxHeight)),
    );
    if (roomLeft >= width && (placement === 'left-start' || roomRight < width)) {
      return {
        top,
        left: anchor.left - offset - width,
        placement: 'left-start',
        maxHeight,
        maxWidth: roomLeft,
      };
    }
    if (roomRight >= width) {
      return { top, left: right, placement: 'right-start', maxHeight, maxWidth: roomRight };
    }
    placement = 'bottom-start';
  }

  const below = anchor.top + anchor.height + offset;
  const above = anchor.top - offset - overlay.height;
  const roomBelow = viewport.height - margin - below;
  const roomAbove = above - margin;
  const fitsBelow = roomBelow >= overlay.height;
  const fitsAbove = roomAbove >= 0;
  let chosen: Placement = placement;
  if (
    placement === 'bottom-start' &&
    !fitsBelow &&
    (fitsAbove || roomAbove + overlay.height > roomBelow)
  ) {
    chosen = 'top-start';
  } else if (
    placement === 'top-start' &&
    !fitsAbove &&
    (fitsBelow || roomBelow > roomAbove + overlay.height)
  ) {
    chosen = 'bottom-start';
  }
  const start = direction === 'rtl' ? anchor.left + anchor.width - width : anchor.left;
  const left = Math.max(margin, Math.min(start, viewport.width - margin - width));
  if (chosen === 'bottom-start') {
    return { top: below, left, placement: chosen, maxHeight: Math.max(0, roomBelow), maxWidth };
  }
  const maxHeight = Math.max(0, anchor.top - offset - margin);
  const top = Math.max(margin, anchor.top - offset - Math.min(overlay.height, maxHeight));
  return { top, left, placement: chosen, maxHeight, maxWidth };
}

/**
 * Keeps `overlay` (a `position: fixed` element in the top layer) placed against `trigger`
 * until the returned cleanup runs. Repositions, once per frame, on window resize, scroll
 * outside the overlay, and any opted-in border box resize.
 */
export function anchorOverlay(
  trigger: Element,
  overlay: HTMLElement,
  options: Pick<PlacementInput, 'placement' | 'offset' | 'margin'> & {
    side?: OverlaySide | undefined;
    /** Also repositions a shown overlay when its own border box changes. */
    observeResize?: boolean | undefined;
    /** Also repositions when the trigger wraps or otherwise changes its border box. */
    observeAnchorResize?: boolean | undefined;
  } = {},
): () => void {
  const view = overlay.ownerDocument.defaultView;
  if (!view) {
    return () => {};
  }
  const margin = options.margin ?? 8;
  let frame = 0;
  // The room left is published as --_hielo-overlay-max-width and --_hielo-overlay-max-height;
  // each overlay's CSS combines them with its own size caps through min().
  const place = () => {
    frame = 0;
    const anchor = trigger.getBoundingClientRect();
    const viewport = overlay.ownerDocument.documentElement;
    const size = { width: viewport.clientWidth, height: viewport.clientHeight };
    // Constrain the width first, then measure the height that width produces within the
    // overlay's own caps. Lifting the height limit can clamp the scroll of the overlay and of a
    // child fitted to its height, so keep both, overlay first.
    const scrolled = [overlay, ...overlay.children].map(
      (element) => [element, element.scrollTop] as const,
    );
    overlay.style.setProperty(
      '--_hielo-overlay-max-width',
      `${Math.max(0, size.width - 2 * margin)}px`,
    );
    overlay.style.removeProperty('--_hielo-overlay-max-height');
    const rtl = options.side !== undefined && view.getComputedStyle(trigger).direction === 'rtl';
    const sides: Record<OverlaySide, Placement> = {
      'block-start': 'top-start',
      'block-end': 'bottom-start',
      'inline-start': rtl ? 'right-start' : 'left-start',
      'inline-end': rtl ? 'left-start' : 'right-start',
    };
    const { top, left, placement, maxHeight, maxWidth } = computePlacement({
      ...options,
      placement: options.side ? sides[options.side] : options.placement,
      direction: rtl ? 'rtl' : 'ltr',
      margin,
      anchor,
      overlay: { width: overlay.offsetWidth, height: overlay.offsetHeight },
      viewport: size,
    });
    overlay.style.setProperty('--_hielo-overlay-max-width', `${maxWidth}px`);
    overlay.style.setProperty('--_hielo-overlay-max-height', `${maxHeight}px`);
    overlay.style.top = `${top}px`;
    overlay.style.left = `${left}px`;
    for (const [element, kept] of scrolled) {
      if (element.scrollTop !== kept) {
        element.scrollTop = kept;
      }
    }
    overlay.dataset.placement = placement;
  };
  const schedule = () => {
    if (frame === 0) {
      frame = view.requestAnimationFrame(place);
    }
  };
  // A scroll inside the overlay cannot move its anchor, and restoring an offset clamped by the
  // measurement scrolls again: re-placing on it would repeat every frame.
  const onscroll = (event: Event) => {
    // The overlay document's own Node: the module may run in another realm (a parent frame).
    const target = event.target;
    const isNode = target instanceof (view as Window & typeof globalThis).Node;
    if (!isNode || !overlay.contains(target)) {
      schedule();
    }
  };
  place();
  // Focus may have moved into the overlay before its size limit applied; keep it in view.
  const active = overlay.ownerDocument.activeElement;
  if (active && active !== overlay && overlay.contains(active)) {
    active.scrollIntoView({ block: 'nearest' });
  }
  view.addEventListener('resize', schedule);
  view.addEventListener('scroll', onscroll, { capture: true, passive: true });
  const observer =
    options.observeResize || options.observeAnchorResize
      ? new (view as Window & typeof globalThis).ResizeObserver(() => {
          if (overlay.matches(':popover-open')) schedule();
        })
      : undefined;
  if (options.observeResize) observer?.observe(overlay, { box: 'border-box' });
  if (options.observeAnchorResize) observer?.observe(trigger, { box: 'border-box' });
  return () => {
    observer?.disconnect();
    if (frame !== 0) {
      view.cancelAnimationFrame(frame);
    }
    view.removeEventListener('resize', schedule);
    view.removeEventListener('scroll', onscroll, { capture: true });
  };
}

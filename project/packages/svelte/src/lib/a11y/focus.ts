// Focus restoration and discovery for overlays and composites.

// Elements that take focus in sequential (Tab) order unless a negative tabindex removes them.
const CANDIDATES = [
  'a[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  '[tabindex]',
  '[contenteditable="true"]',
].join(',');

function rendered(element: HTMLElement): boolean {
  if (!element.isConnected || element.closest('[inert]')) {
    return false;
  }
  const visible = element.checkVisibility?.({ visibilityProperty: true });
  return visible ?? element.getClientRects().length > 0;
}

/** Whether Tab would stop on `element`. */
function tabbable(element: Element): element is HTMLElement {
  if (!(element instanceof HTMLElement) || element.matches(':disabled')) {
    return false;
  }
  return element.tabIndex >= 0 && element.getAttribute('tabindex') !== '-1' && rendered(element);
}

/**
 * The first element inside `container` that Tab would reach: positive tabindex values first,
 * in order, then document order.
 */
export function firstFocusable(container: ParentNode): HTMLElement | undefined {
  const found = [...container.querySelectorAll(CANDIDATES)].filter(tabbable);
  const positive = found
    .filter((element) => element.tabIndex > 0)
    .sort((a, b) => a.tabIndex - b.tabIndex);
  return positive[0] ?? found[0];
}

export interface CapturedFocus {
  /**
   * Focuses the element that had focus when captured, when it can still take focus;
   * otherwise `fallback`, when given. Returns whether focus actually landed on one of them.
   */
  restore(fallback?: HTMLElement | null): boolean;
}

function focusOn(element: Element | null | undefined): boolean {
  if (
    !(element instanceof HTMLElement) ||
    element === element.ownerDocument.body ||
    !rendered(element)
  ) {
    return false;
  }
  element.focus();
  return element.ownerDocument.activeElement === element;
}

export function captureFocus(document: Document = globalThis.document): CapturedFocus {
  const previous = document.activeElement;
  return {
    restore(fallback) {
      return focusOn(previous) || focusOn(fallback);
    },
  };
}

// Whether the latest input in a document was a key press rather than a pointer, for focus
// that Hielo moves itself. Firefox shows no focus ring when a script moves focus from an element
// that was clicked, even when a key press asked for the move; `focusVisible` says what the user
// did. The page's own document is tracked from the moment this module loads in a browser, so
// the press that asks for the first move is seen; another document (an iframe a component is
// mounted into) is tracked from when a tree or grid attaches there. A move deferred to a later frame reads the
// latest input, which is the one that asked for it unless the user has since switched.
const keyboardInput = new WeakMap<Document, boolean>();
/** Starts tracking a document's input, once; a component that moves focus calls it on attaching. */
export function trackKeyboardInput(document: Document): void {
  if (keyboardInput.has(document)) {
    return;
  }
  keyboardInput.set(document, false);
  document.addEventListener('keydown', () => keyboardInput.set(document, true), true);
  document.addEventListener('pointerdown', () => keyboardInput.set(document, false), true);
}
if (typeof document !== 'undefined') {
  trackKeyboardInput(document);
}

/** The active element in `node`'s shadow root or owner document (safe for iframes and Shadow DOM). */
export function activeElementOf(node: Node | null | undefined): Element | null {
  const root = node?.getRootNode();
  return (
    (root instanceof ShadowRoot ? root.activeElement : null) ??
    node?.ownerDocument?.activeElement ??
    null
  );
}

/**
 * Focuses an element Hielo moves focus to, such as the next tree item or grid cell, showing
 * the focus ring when a key press led to the move, in every engine.
 */
export function moveFocus(element: HTMLElement): void {
  const document = element.ownerDocument;
  trackKeyboardInput(document);
  element.focus(keyboardInput.get(document) ? { focusVisible: true } : undefined);
}

/**
 * Runs `open` for a context-menu request once the pointer press that made it has ended.
 *
 * macOS and Linux send `contextmenu` on the press, Windows on the release, and a keyboard
 * request has no press. A menu is an auto popover: one shown during a press that began outside
 * it is light-dismissed by that press's release, so Firefox and Safari close a menu opened
 * straight from the press. Light dismiss runs before the release is dispatched, so opening in
 * the release's own listener is after it.
 */
export function afterContextPress(event: Event, open: () => void): void {
  if (!(event instanceof MouseEvent) || event.buttons === 0) {
    open();
    return;
  }
  const view = event.view ?? window;
  const press = new AbortController();
  const options = { capture: true, signal: press.signal };
  view.addEventListener(
    'pointerup',
    () => {
      press.abort();
      open();
    },
    options,
  );
  view.addEventListener('pointercancel', () => press.abort(), options);
}

// Native form reset for controls whose state Svelte's bindings do not restore (a checkbox set in
// its change handler, radios chosen by value): an attachment that calls `restore` once the
// enclosing form has been reset, unless a listener cancelled the reset.

/** Attaches to an element inside a form; `restore` returns the control's state to its start. */
export function followFormReset(restore: () => void) {
  return (node: HTMLElement) => {
    const form = node.closest('form');
    // Cancellation is known only once the event has been dispatched to every listener.
    const reset = (event: Event) =>
      void Promise.resolve().then(() => {
        if (!event.defaultPrevented) {
          restore();
        }
      });
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  };
}

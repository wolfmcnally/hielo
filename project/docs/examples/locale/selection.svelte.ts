import { type DemoLocale } from './locale.js';

export function createDemoSelection(initial: DemoLocale) {
  let current = $state.raw(initial);
  return {
    get current() {
      return current;
    },
    set current(locale: DemoLocale) {
      current = locale;
    },
  };
}

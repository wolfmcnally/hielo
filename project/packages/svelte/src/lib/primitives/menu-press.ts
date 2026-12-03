// Tracks a primary pointer press on a menu trigger across release/cancellation so platforms
// where pointerdown does not focus a button (Safari on macOS) do not dismiss the menu on the
// transient focusout before the trigger's toggle click arrives. Internal.
import { activeElementOf } from '../a11y/focus.js';

export interface TriggerPressOptions {
  readonly disabled: () => boolean;
  readonly open: () => boolean;
  readonly trigger: () => HTMLElement | undefined;
  readonly popup: () => HTMLElement | undefined;
  readonly onBlurDismiss: () => void;
}

export interface TriggerPressController {
  readonly pressing: boolean;
  readonly byMouse: boolean;
  onPointerdown(event: PointerEvent): void;
  onFocusout(event: FocusEvent): void;
  dispose(): void;
}

export function hasShortcutModifier(event: MouseEvent | KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey;
}

export function hasModifier(event: MouseEvent | KeyboardEvent): boolean {
  return hasShortcutModifier(event) || event.shiftKey;
}

export function createTriggerPress(options: TriggerPressOptions): TriggerPressController {
  let pressingTrigger = false;
  let pressByMouse = false;
  let blurDuringPress = false;
  // Each press is a generation: a release, cancellation or queued check belongs to its own
  // press only, so a newer press or another pointer never ends it early.
  let press = 0;
  let stopPress: (() => void) | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;

  function onPointerdown(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || options.disabled()) {
      return;
    }
    stopPress?.();
    clearTimeout(settle);
    const generation = (press += 1);
    const pointer = event.pointerId;
    const view = event.view ?? window;
    const end = (ended: PointerEvent) => {
      if (ended.pointerId !== pointer) {
        return;
      }
      stopPress?.();
      // After the click the release may produce, and its toggle.
      settle = setTimeout(() => {
        if (generation !== press) {
          return;
        }
        const trigger = options.trigger();
        const popup = options.popup();
        const active = trigger ? activeElementOf(trigger) : null;
        if (blurDuringPress && options.open() && active !== trigger && !popup?.contains(active)) {
          options.onBlurDismiss();
        }
        pressingTrigger = false;
        blurDuringPress = false;
      });
    };
    stopPress = () => {
      view.removeEventListener('pointerup', end, true);
      view.removeEventListener('pointercancel', end, true);
      stopPress = undefined;
    };
    pressingTrigger = true;
    pressByMouse = event.pointerType === 'mouse';
    blurDuringPress = false;
    view.addEventListener('pointerup', end, true);
    view.addEventListener('pointercancel', end, true);
  }

  function onFocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (pressingTrigger && next === null) {
      blurDuringPress = true;
      return;
    }
    const trigger = options.trigger();
    const popup = options.popup();
    if (options.open() && (next === null || (!popup?.contains(next) && next !== trigger))) {
      options.onBlurDismiss();
    }
  }

  function dispose() {
    stopPress?.();
    clearTimeout(settle);
  }

  return {
    get pressing() {
      return pressingTrigger;
    },
    get byMouse() {
      return pressByMouse;
    },
    onPointerdown,
    onFocusout,
    dispose,
  };
}

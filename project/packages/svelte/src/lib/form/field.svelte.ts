// The field contract (form-field-controls): the ids and ARIA wiring a FormField hands to the
// one control inside it (a field holds one; two would share its id), so every control is labelled and described the same way and no
// control imports FormField. FormField provides it; each control claims it with useField.
import { getContext, setContext } from 'svelte';

export interface FieldContext {
  /** The control's id: the label's `for` target, or a group's id. */
  readonly controlId: string;
  /** The visible label's id, which a group control names itself by. */
  readonly labelId: string;
  /** The field's generated id, which a control suffixes to name an element it owns. */
  readonly idPrefix: string;
  /** The ids of the displayed description, constraint, count text and validation message. */
  readonly describedBy: string | undefined;
  /** True only while an error is shown; a warning describes without invalidating. */
  readonly invalid: boolean;
  /** A group field captions a group of controls instead of labelling one input. */
  readonly group: boolean;
}

const KEY = Symbol('hielo-field');

/** Provides a field to descendants, or clears an inherited field for a separate region. */
export function provideField(field: FieldContext | undefined): void {
  setContext(KEY, field);
}

/**
 * The enclosing FormField's field, for the one control it holds. A control outside a field, or
 * of the other kind than the field, refuses to render: it would be unlabelled or mislabelled.
 */
export function useField(component: string, kind: 'single' | 'group'): FieldContext {
  const field = findField();
  if (field === undefined) {
    throw new Error(`${component} must be inside a FormField, which labels it`);
  }
  if (field.group !== (kind === 'group')) {
    throw new Error(
      kind === 'group'
        ? `${component} needs a FormField with group, which captions a group`
        : `${component} needs a FormField without group, whose label is for one input`,
    );
  }
  return field;
}

/** The enclosing FormField's field, if any, for a control that can also be named without one. */
export function findField(): FieldContext | undefined {
  return getContext<FieldContext | undefined>(KEY);
}

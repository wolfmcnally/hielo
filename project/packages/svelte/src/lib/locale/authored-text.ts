import { IString, type StringOrIString } from '@wolfmcnally/istring';

/** Resolve authored text with the full requested locale using IString's lookup rules. */
export function resolveAuthoredText(value: StringOrIString | undefined, locale: string): string {
  return value instanceof IString ? value.get(locale) : (value ?? '');
}

import { READING_STATE_LABELS, type StoredObject } from './objects';

type Label = (key: string, english: string) => string;
type ReadingState = StoredObject['readingState'];

export function readingStateLabel(label: Label, value: ReadingState): string {
  return label(value.toLowerCase().replaceAll('_', '-'), READING_STATE_LABELS[value]);
}

export function readingStateOptions(label: Label): { value: ReadingState; label: string }[] {
  return (Object.keys(READING_STATE_LABELS) as ReadingState[]).map((value) => ({
    value,
    label: readingStateLabel(label, value),
  }));
}

export function fillCopy(template: string, fields: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) =>
    Object.hasOwn(fields, name) ? String(fields[name]) : slot,
  );
}

export function collectionStatusText(
  label: Label,
  status: 'idle' | 'loading' | 'loaded' | 'error',
): string {
  switch (status) {
    case 'idle':
      return label('status-idle', 'idle');
    case 'loading':
      return label('status-loading', 'loading');
    case 'loaded':
      return label('status-loaded', 'loaded');
    case 'error':
      return label('status-error', 'error');
  }
}

export function requestOutcomeText(
  label: Label,
  outcome: 'pending' | 'held' | 'done' | 'failed' | 'cancelled',
): string {
  switch (outcome) {
    case 'pending':
      return label('status-pending', 'pending');
    case 'held':
      return label('status-held', 'held');
    case 'done':
      return label('status-done', 'done');
    case 'failed':
      return label('status-failed', 'failed');
    case 'cancelled':
      return label('status-cancelled', 'cancelled');
  }
}

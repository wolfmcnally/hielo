// The severities an alert or notification shows, and the word that names each one.
import type { HieloMessages } from '../locale/messages.js';

export type FeedbackType = 'success' | 'error' | 'warning' | 'info' | 'in-progress';

/** The severity's name, which the icon carries so colour is never the only signal. */
export function severityLabel(messages: HieloMessages, type: FeedbackType): string {
  return type === 'in-progress' ? messages.feedback.inProgress : messages.feedback[type];
}

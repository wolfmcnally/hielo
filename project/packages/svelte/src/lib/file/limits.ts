// The limits a file upload declares (type, size, count) and the one error each file breaks
// first, so every violation shows on its own file before the form is submitted. Dropped files
// bypass the picker's filter, so the type is checked here against the `accept` list.

import type { Formatters } from '../locale/format.js';
import type { HieloMessages } from '../locale/messages.js';

export interface FileLimits {
  /** The `accept` list: extensions (`.pdf`), `audio/*`, `video/*`, `image/*` or media types. */
  readonly accept?: string | undefined;
  /** The largest accepted file, in bytes. */
  readonly maxSize?: number | undefined;
  /** How many files may be listed; files past it, in list order, are over the limit. */
  readonly maxFiles?: number | undefined;
}

// The tokens HTML defines for `accept`: an extension, one of three wildcards, or a media type
// without parameters, of every token character but `*`, so another wildcard such as `text/*` is
// not taken for a type. Any other token is ignored, as the platform ignores it.
const TOKEN = "[\\w!#$%&'+.^`|~-]+";
const ACCEPT_TOKEN = new RegExp(`^(\\.[^\\s,]+|(audio|video|image)/\\*|${TOKEN}/${TOKEN})$`);

/**
 * Whether a file matches an `accept` list by its name and declared type; a list with no valid
 * token accepts every file. A file without a type matches only by extension.
 */
export function matchesAccept(file: File, accept: string | undefined): boolean {
  const tokens = (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => ACCEPT_TOKEN.test(token));
  if (tokens.length === 0) {
    return true;
  }
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) =>
    token.startsWith('.')
      ? name.endsWith(token)
      : token.endsWith('/*')
        ? type.startsWith(token.slice(0, -1))
        : type === token,
  );
}

/** Each file's first broken limit, type before size before count, or undefined. */
export function fileErrors(
  files: readonly File[],
  limits: FileLimits,
  messages: HieloMessages['files'],
  format: Formatters,
): (string | undefined)[] {
  const { accept, maxSize, maxFiles } = limits;
  return files.map((file, index) =>
    !matchesAccept(file, accept)
      ? messages.wrongType({ accept: accept! })
      : maxSize !== undefined && file.size > maxSize
        ? messages.tooLarge({
            sizeText: format.fileSize(maxSize),
            overText: format.fileSize(file.size - maxSize),
          })
        : maxFiles !== undefined && index >= maxFiles
          ? messages.tooMany({ count: maxFiles, countText: format.number(maxFiles) })
          : undefined,
  );
}

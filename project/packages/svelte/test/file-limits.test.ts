import { describe, expect, it } from 'vitest';

import { fileErrors, matchesAccept } from '../src/lib/file/limits';
import { createFormatters } from '../src/lib/locale/format';
import { englishMessages } from '../src/lib/locale/messages';

// The declared limits of a file upload, checked without a browser: dropped files bypass the
// picker's filter, so accept is matched here as the platform matches it, and each file is
// blamed for only the limit it breaks.

const file = (name: string, type = '', size = 1) =>
  new File([new Uint8Array(size)], name, { type });
const en = createFormatters('en-US');

describe('file limits', () => {
  it('matches the accept tokens HTML defines and ignores the rest', () => {
    const accept = ' .PDF , image/* ,text/csv, text/*, csv';
    expect(
      [
        file('report.pdf'),
        file('scan.PDF'),
        file('photo', 'image/png'),
        file('data.csv', 'text/csv'),
        file('odd', 'imagex/png'),
        file('pdf'),
        file('notes.txt', 'text/plain'),
        file('scan.pdf', ''),
        file('photo.png', ''),
      ].map((f) => matchesAccept(f, accept)),
    ).toEqual([true, true, true, true, false, false, false, true, false]);
    expect(matchesAccept(file('any.bin'), undefined)).toBe(true);
    expect(matchesAccept(file('any.bin'), ' , text/*')).toBe(true);
    // Every token character counts: a valid restriction is never dropped to accept-all.
    expect(matchesAccept(file('a.txt', 'text/plain'), "application/x-custom%sheet'~")).toBe(false);
  });

  it('gives each file its first broken limit, count only to the files past it', () => {
    const files = [
      file('big.exe', 'application/x-msdownload', 3000),
      file('big.txt', 'text/plain', 3000),
      file('a.txt', 'text/plain'),
      file('b.txt', 'text/plain'),
    ];
    expect(
      fileErrors(files, { accept: '.txt', maxSize: 2000, maxFiles: 3 }, englishMessages.files, en),
    ).toEqual([
      'Not an accepted type (.txt)',
      'Larger than 2 kB by 1 kB',
      undefined,
      'More than 3 files',
    ]);
    expect(fileErrors(files, {}, englishMessages.files, en)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it('names the overage on a size error, which a rounded size would hide', () => {
    expect(
      fileErrors(
        [file('exact.txt', '', 1_000_000), file('over.txt', '', 1_000_001)],
        { maxSize: 1_000_000 },
        englishMessages.files,
        en,
      ),
    ).toEqual([undefined, 'Larger than 1 MB by 1 byte']);
  });

  it('shows sizes in decimal units in the locale', () => {
    const de = createFormatters('de-DE');
    expect([1500, 999, 12_340_000].map((bytes) => en.fileSize(bytes))).toEqual([
      '1.5 kB',
      '999 byte',
      '12.3 MB',
    ]);
    expect(de.fileSize(1500)).toBe('1,5 kB');
  });
});

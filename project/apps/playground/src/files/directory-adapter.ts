import type { ResourceRecord } from '@wolfmcnally/hielo-core';

/** One entry of a directory listing, as a file system reports it. */
export interface DirectoryEntry {
  readonly path: string;
  readonly kind: 'file' | 'directory';
  readonly size?: number;
  readonly modified: string;
}

export interface FileNode {
  readonly name: string;
  readonly kind: 'file' | 'directory';
  readonly size?: number;
  readonly modified: string;
}

/**
 * A reference adapter from a directory listing to Hielo records. Each entry gets a stable id
 * (`node:<n>`) that does not depend on its path, and names its parent by that id, so renaming
 * changes only the name and moving changes only the parent: selection, expansion and focus
 * keep the id, for as long as the application keeps these records. The ids come from the
 * listing's order, so a second listing ingested afresh gets new ids; a real adapter would use
 * the file system's own stable identity (such as an inode or file id) where it has one.
 */
export function directoryRecords(entries: readonly DirectoryEntry[]): ResourceRecord<FileNode>[] {
  const ids = new Map(entries.map((entry, index) => [entry.path, `node:${index + 1}`]));
  return entries.map((entry) => {
    const slash = entry.path.lastIndexOf('/');
    const parentId = slash < 0 ? undefined : ids.get(entry.path.slice(0, slash));
    return {
      id: ids.get(entry.path)!,
      value: {
        name: entry.path.slice(slash + 1),
        kind: entry.kind,
        ...(entry.size === undefined ? {} : { size: entry.size }),
        modified: entry.modified,
      },
      ...(parentId === undefined ? {} : { parentId }),
      ...(entry.kind === 'file' ? { hasChildren: false } : {}),
    };
  });
}

import { describe, expect, it } from 'vitest';

import { validateHierarchy } from '../src/index';
import { flatRecords, treeRecords } from './fixture-records';

describe('shared fixtures as resource records', () => {
  it('represent the flat dataset as roots', () => {
    expect(flatRecords.length).toBe(8);
    expect(flatRecords.every((record) => record.parentId === undefined)).toBe(true);
  });

  it('represent the flat dataset as records that validate clean', () => {
    expect(validateHierarchy(flatRecords)).toEqual([]);
  });

  it('keep the empty and unloaded prefixes of the object tree distinct', () => {
    const byId = new Map(treeRecords.map((record) => [record.id, record]));
    expect(byId.get('prefix:empty/')?.hasChildren).toBe(false);
    expect(byId.get('prefix:archive/')?.hasChildren).toBe(true);
    expect(treeRecords.some((record) => record.parentId === 'prefix:archive/')).toBe(false);
  });

  it('represent the object tree as records that validate clean', () => {
    expect(validateHierarchy(treeRecords)).toEqual([]);
  });
});

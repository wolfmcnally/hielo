import { describe, expect, it } from 'vitest';

import vectors from '../../../fixtures/hierarchical-pagination.json';
import type { CollectionQuery } from '../src/index';
import { project } from './view';

describe.each(vectors.scenarios)('hierarchical pagination: $name', (scenario) => {
  it('matches every step', () => {
    const expanded = new Set(scenario.expanded);
    for (const step of scenario.steps) {
      const result = project(step.query as CollectionQuery, expanded);
      expect({
        rows: result.rows.map((row) => ({
          id: row.record.id,
          depth: row.depth,
          context: row.context,
        })),
        rootCount: result.rootCount,
        matchingCount: result.matchingCount,
        pageCount: result.pageCount,
        userExpanded: [...expanded],
      }).toEqual(step.expect);
    }
  });
});

import { describe, expect, it } from 'vitest';

import { computePlacement } from '../src/lib/overlay/position';

const viewport = { width: 800, height: 600 };
const anchor = (top: number, left = 100) => ({ top, left, width: 80, height: 30 });

describe('computePlacement', () => {
  it('places the overlay below its anchor when it fits', () => {
    const result = computePlacement({
      anchor: anchor(100),
      overlay: { width: 200, height: 150 },
      viewport,
    });
    expect(result).toMatchObject({ placement: 'bottom-start', top: 134, left: 100 });
    expect(result.maxHeight).toBeGreaterThanOrEqual(150);
  });

  it('flips above when below overflows and above fits', () => {
    const result = computePlacement({
      anchor: anchor(500),
      overlay: { width: 200, height: 150 },
      viewport,
    });
    expect(result).toMatchObject({ placement: 'top-start', top: 346 });
  });

  it('keeps the roomier side when neither fits, limiting the height to that room', () => {
    const result = computePlacement({
      anchor: anchor(200),
      overlay: { width: 200, height: 500 },
      viewport,
    });
    expect(result.placement).toBe('bottom-start');
    expect(result.top).toBe(234);
    expect(result.maxHeight).toBe(600 - 8 - 234);
    const above = computePlacement({
      anchor: anchor(400),
      overlay: { width: 200, height: 500 },
      viewport,
    });
    expect(above.placement).toBe('top-start');
    expect(above.top).toBe(8);
    expect(above.maxHeight).toBe(400 - 4 - 8);
  });

  it('shifts horizontally to stay inside the viewport and limits the width', () => {
    const right = computePlacement({
      anchor: anchor(100, 750),
      overlay: { width: 200, height: 50 },
      viewport,
    });
    expect(right.left).toBe(800 - 8 - 200);
    const left = computePlacement({
      anchor: anchor(100, -40),
      overlay: { width: 200, height: 50 },
      viewport,
    });
    expect(left.left).toBe(8);
    const wide = computePlacement({
      anchor: anchor(100, 300),
      overlay: { width: 1000, height: 50 },
      viewport,
    });
    expect(wide).toMatchObject({ left: 8, maxWidth: 784 });
  });
  it('uses the preferred inline side and clamps the panel vertically', () => {
    expect(
      computePlacement({
        anchor: anchor(550, 350),
        overlay: { width: 200, height: 150 },
        viewport,
        placement: 'left-start',
      }),
    ).toMatchObject({ placement: 'left-start', top: 442, left: 146, maxWidth: 338 });
  });

  it('flips inline before falling back to block placement', () => {
    const input = {
      anchor: anchor(100, 680),
      overlay: { width: 200, height: 150 },
      viewport,
      placement: 'right-start' as const,
    };
    expect(computePlacement(input)).toMatchObject({ placement: 'left-start', left: 476 });
    expect(
      computePlacement({
        ...input,
        anchor: anchor(100, 350),
        overlay: { width: 500, height: 150 },
      }),
    ).toMatchObject({ placement: 'bottom-start', top: 134, left: 292 });
  });

  it('aligns the right edges for a block placement in RTL', () => {
    expect(
      computePlacement({
        anchor: anchor(200, 400),
        overlay: { width: 200, height: 150 },
        viewport,
        placement: 'top-start',
        direction: 'rtl',
      }),
    ).toMatchObject({ placement: 'top-start', top: 46, left: 280 });
  });
});

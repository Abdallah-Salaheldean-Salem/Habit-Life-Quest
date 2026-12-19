import { describe, it, expect } from 'vitest';
import { stickyTop } from './useMedia';

describe('sticky side column', () => {
  it('sticks under the header when the column fits in the window', () => {
    expect(stickyTop(88, 500, 800)).toBe(88);
  });
  it('keeps the bottom of a tall column reachable', () => {
    // 1,000 px column in a 680 px window: sticks with its bottom 16 px above the window's bottom.
    expect(stickyTop(88, 1000, 680)).toBe(680 - 1000 - 16);
  });
});

import { describe, expect, it } from 'vitest';
import { safeEqual } from '../../src/security/timing-safe';

describe('safeEqual', () => {
  it('returns true for identical values', () => {
    expect(safeEqual('super-secret-token', 'super-secret-token')).toBe(true);
  });

  it('returns false for same-length differing values', () => {
    expect(safeEqual('aaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbb')).toBe(false);
  });

  it('returns false for differing lengths without throwing', () => {
    expect(safeEqual('short', 'a-much-longer-secret-value')).toBe(false);
  });

  it('returns false for an undefined candidate', () => {
    expect(safeEqual(undefined, 'super-secret-token')).toBe(false);
  });
});

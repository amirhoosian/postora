import { describe, expect, it } from 'vitest';
import { RateLimiter } from '../../src/application/telegram/rate-limiter';

describe('RateLimiter', () => {
  it('allows requests up to the configured maximum', () => {
    const limiter = new RateLimiter({ maxRequests: 3, windowMs: 60_000 });

    expect(limiter.isAllowed('chat:1')).toBe(true);
    expect(limiter.isAllowed('chat:1')).toBe(true);
    expect(limiter.isAllowed('chat:1')).toBe(true);
    expect(limiter.isAllowed('chat:1')).toBe(false);
  });

  it('tracks keys independently', () => {
    const limiter = new RateLimiter({ maxRequests: 1, windowMs: 60_000 });

    expect(limiter.isAllowed('chat:1')).toBe(true);
    expect(limiter.isAllowed('chat:1')).toBe(false);
    expect(limiter.isAllowed('chat:2')).toBe(true);
  });

  it('resets after the window elapses', () => {
    let now = 1_000;
    const limiter = new RateLimiter({ maxRequests: 1, windowMs: 1_000, now: () => now });

    expect(limiter.isAllowed('chat:1')).toBe(true);
    expect(limiter.isAllowed('chat:1')).toBe(false);

    now += 1_000;
    expect(limiter.isAllowed('chat:1')).toBe(true);
  });

  it('rejects non-positive configuration', () => {
    expect(() => new RateLimiter({ maxRequests: 0, windowMs: 1_000 })).toThrow();
    expect(() => new RateLimiter({ maxRequests: 1, windowMs: 0 })).toThrow();
  });
});

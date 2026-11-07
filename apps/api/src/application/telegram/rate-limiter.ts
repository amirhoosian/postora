/**
 * Minimal fixed-window rate limiter used as an application-level policy for
 * inbound update traffic. It is transport-agnostic and has no external
 * dependencies. Outbound Telegram rate limits (30 msg/s global, 1 msg/s per
 * chat) are a publishing concern and remain deferred until Phase 1.
 */

export interface RateLimiterOptions {
  maxRequests: number;
  windowMs: number;
  now?: () => number;
}

interface WindowState {
  start: number;
  count: number;
}

export class RateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly now: () => number;
  private readonly buckets = new Map<string, WindowState>();

  constructor(options: RateLimiterOptions) {
    if (options.maxRequests <= 0) {
      throw new Error('RateLimiter maxRequests must be a positive integer');
    }
    if (options.windowMs <= 0) {
      throw new Error('RateLimiter windowMs must be a positive integer');
    }
    this.maxRequests = options.maxRequests;
    this.windowMs = options.windowMs;
    this.now = options.now ?? Date.now;
  }

  isAllowed(key: string): boolean {
    const current = this.now();
    const state = this.buckets.get(key);

    if (!state || current - state.start >= this.windowMs) {
      this.buckets.set(key, { start: current, count: 1 });
      return true;
    }

    if (state.count >= this.maxRequests) {
      return false;
    }

    state.count += 1;
    return true;
  }
}

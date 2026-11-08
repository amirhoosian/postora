import { describe, expect, it } from 'vitest';
import { PostBuilderSessionService } from '../../src/application/post-builder/post-builder-session.service';
import type { PostBuilderSession } from '../../src/application/post-builder/post-builder.types';

function makeSession(chatId: number, overrides: Partial<PostBuilderSession> = {}): PostBuilderSession {
  return {
    chatId,
    userId: 7,
    step: 'awaiting_mode',
    headlineIndex: 0,
    variant: 0,
    withCta: false,
    withHashtags: false,
    compact: false,
    createdAt: Date.now(),
    ...overrides,
  };
}

describe('PostBuilderSessionService', () => {
  it('stores and retrieves a session per chat', () => {
    const service = new PostBuilderSessionService();
    service.set(makeSession(1));
    expect(service.get(1)?.step).toBe('awaiting_mode');
  });

  it('keeps sessions of different chats isolated', () => {
    const service = new PostBuilderSessionService();
    service.set(makeSession(1, { input: 'دور اول' }));
    service.set(makeSession(2, { input: 'دور دوم' }));
    expect(service.get(1)?.input).toBe('دور اول');
    expect(service.get(2)?.input).toBe('دور دوم');
  });

  it('overwrites the previous session of the same chat', () => {
    const service = new PostBuilderSessionService();
    service.set(makeSession(1, { step: 'preview' }));
    service.set(makeSession(1, { step: 'awaiting_input' }));
    expect(service.get(1)?.step).toBe('awaiting_input');
  });

  it('cancel removes the session and reports whether one existed', () => {
    const service = new PostBuilderSessionService();
    service.set(makeSession(1));
    expect(service.cancel(1)).toBe(true);
    expect(service.get(1)).toBeUndefined();
    expect(service.cancel(1)).toBe(false);
  });

  it('expires sessions older than the TTL lazily', () => {
    const service = new PostBuilderSessionService();
    const expired = makeSession(1, { createdAt: Date.now() - 31 * 60 * 1000 });
    service.set(expired);
    expect(service.get(1)).toBeUndefined();
  });

  it('keeps fresh sessions alive', () => {
    const service = new PostBuilderSessionService();
    service.set(makeSession(1, { createdAt: Date.now() - 1000 }));
    expect(service.get(1)).toBeDefined();
  });
});

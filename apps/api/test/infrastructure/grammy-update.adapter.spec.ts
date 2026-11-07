import { describe, expect, it } from 'vitest';
import { GrammyUpdateAdapter } from '../../src/infrastructure/telegram/grammy-update.adapter';
import type { TelegramUpdatePayload } from '@postora/contracts';

const adapter = new GrammyUpdateAdapter();

describe('GrammyUpdateAdapter', () => {
  it('maps a message update into an incoming update', () => {
    const update: TelegramUpdatePayload = {
      update_id: 42,
      message: {
        message_id: 7,
        chat: { id: 100, type: 'private' },
        from: { id: 200, is_bot: false, first_name: 'Test' },
        text: 'hello',
        has_protected_content: false,
      },
    };

    const result = adapter.toIncomingUpdate(update);

    expect(result.updateId).toBe(42);
    expect(result.message).toEqual({
      messageId: 7,
      chat: { id: 100, type: 'private' },
      from: {
        id: 200,
        isBot: false,
        firstName: 'Test',
        username: undefined,
        lastName: undefined,
        languageCode: undefined,
      },
      text: 'hello',
      hasProtectedContent: false,
    });
  });

  it('flags protected content', () => {
    const update: TelegramUpdatePayload = {
      update_id: 5,
      message: {
        message_id: 1,
        chat: { id: 1, type: 'channel' },
        has_protected_content: true,
      },
    };

    expect(adapter.toIncomingUpdate(update).message?.hasProtectedContent).toBe(true);
  });

  it('returns a bare update for non-message payloads', () => {
    const update: TelegramUpdatePayload = { update_id: 9 };
    expect(adapter.toIncomingUpdate(update)).toEqual({ updateId: 9 });
  });
});

import { describe, it, expect, vi } from 'vitest';
import { CallbackHandler } from '../../src/application/telegram/callback.handler';
import { createMainMenuKeyboard } from '../../src/application/telegram/menu.util';
import type { IncomingUpdate, IncomingCallbackQuery } from '../../src/domain/telegram/incoming-update';
import type { TelegramBotService } from '../../src/infrastructure/telegram/telegram-bot.service';
import { InlineKeyboard } from 'grammy';

/**
 * Helper to build a mock IncomingUpdate with a callback query.
 */
function mockUpdate(data: string, chatId: number = 12345): IncomingUpdate {
  const cb = {
    id: 'cbid',
    data,
    message: {
      messageId: 1,
      chat: { id: chatId, type: 'private' },
      hasProtectedContent: false,
    },
  } as unknown as IncomingCallbackQuery;
  return { updateId: 1, callbackQuery: cb } as unknown as IncomingUpdate;
}

describe('CallbackHandler', () => {
  it('handles menu action by sending main menu', async () => {
    const mockBot = {
      registerHandler: vi.fn(),
      answerCallbackQuery: vi.fn().mockResolvedValue(undefined),
      sendMessage: vi.fn().mockResolvedValue(undefined),
    } as unknown as TelegramBotService;
    const handler = new CallbackHandler(mockBot);
    await handler.handle(mockUpdate('menu'));
    expect(mockBot.answerCallbackQuery).toHaveBeenCalledWith('cbid');
    expect(mockBot.sendMessage).toHaveBeenCalledWith(
      12345,
      expect.any(String),
      { reply_markup: createMainMenuKeyboard() },
    );
  });

  it('handles analyze action with back button', async () => {
    const mockBot = {
      registerHandler: vi.fn(),
      answerCallbackQuery: vi.fn().mockResolvedValue(undefined),
      sendMessage: vi.fn().mockResolvedValue(undefined),
    } as unknown as TelegramBotService;
    const handler = new CallbackHandler(mockBot);
    await handler.handle(mockUpdate('analyze'));
    const backKeyboard = new InlineKeyboard().text('🔙 برگشت به منو', 'menu');
    expect(mockBot.answerCallbackQuery).toHaveBeenCalledWith('cbid');
    expect(mockBot.sendMessage).toHaveBeenCalledWith(12345, expect.any(String), { reply_markup: backKeyboard });
  });

  it('ignores update without chat context', async () => {
    const mockBot = {
      registerHandler: vi.fn(),
      answerCallbackQuery: vi.fn().mockResolvedValue(undefined),
      sendMessage: vi.fn().mockResolvedValue(undefined),
    } as unknown as TelegramBotService;
    const update: IncomingUpdate = {
      updateId: 1,
      callbackQuery: { id: 'cbid', data: 'help' } as unknown as IncomingCallbackQuery,
    } as unknown as IncomingUpdate;
    const handler = new CallbackHandler(mockBot);
    await handler.handle(update);
    expect(mockBot.answerCallbackQuery).toHaveBeenCalledWith('cbid');
    expect(mockBot.sendMessage).not.toHaveBeenCalled();
  });
});

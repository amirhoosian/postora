import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InlineKeyboard } from 'grammy';
import { AccountHandler } from '../../src/application/telegram/account.handler';
import type { IncomingUpdate, IncomingCallbackQuery } from '../../src/domain/telegram/incoming-update';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeAccountUpdate(fromId: number, chatId = 10000): IncomingUpdate {
  const cb: IncomingCallbackQuery = {
    id: 'cbq-1',
    data: 'account',
    from: { id: fromId, isBot: false, username: 'alice' },
    message: {
      messageId: 5,
      chat: { id: chatId, type: 'private' },
      hasProtectedContent: false,
    },
  };
  return { updateId: 1, callbackQuery: cb };
}

function makeNonAccountUpdate(): IncomingUpdate {
  const cb: IncomingCallbackQuery = { id: 'cbq-2', data: 'help' };
  return { updateId: 2, callbackQuery: cb };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('AccountHandler', () => {
  let mockBot: {
    registerHandler: ReturnType<typeof vi.fn>;
    answerCallbackQuery: ReturnType<typeof vi.fn>;
    sendMessage: ReturnType<typeof vi.fn>;
  };
  let mockUserService: {
    getAccountSummary: ReturnType<typeof vi.fn>;
  };
  let handler: AccountHandler;

  beforeEach(() => {
    mockBot = {
      registerHandler: vi.fn(),
      answerCallbackQuery: vi.fn().mockResolvedValue(undefined),
      sendMessage: vi.fn().mockResolvedValue(undefined),
    };
    mockUserService = {
      getAccountSummary: vi.fn().mockResolvedValue('📊 حساب کاربری\n\n🆔 شناسه: 55'),
    };
    handler = new AccountHandler(mockBot as never, mockUserService as never);
  });

  // ---- canHandle ----

  it('returns true for callbackQuery with data === "account"', async () => {
    expect(await handler.canHandle(makeAccountUpdate(55))).toBe(true);
  });

  it('returns false for callbackQuery with other data', async () => {
    expect(await handler.canHandle(makeNonAccountUpdate())).toBe(false);
  });

  it('returns false for a plain message update (no callbackQuery)', async () => {
    const msgUpdate: IncomingUpdate = {
      updateId: 3,
      message: { messageId: 1, chat: { id: 1, type: 'private' }, hasProtectedContent: false },
    };
    expect(await handler.canHandle(msgUpdate)).toBe(false);
  });

  // ---- handle ----

  it('answers the callback query and sends account summary using sender (from.id)', async () => {
    await handler.handle(makeAccountUpdate(55, 10001));

    expect(mockBot.answerCallbackQuery).toHaveBeenCalledWith('cbq-1');
    // getAccountSummary must be called with the SENDER's id ('55'), not the chat id ('10001')
    expect(mockUserService.getAccountSummary).toHaveBeenCalledWith('55');
    expect(mockBot.sendMessage).toHaveBeenCalledWith(
      10001,
      expect.stringContaining('📊'),
      { reply_markup: new InlineKeyboard().text('🔙 برگشت به منو', 'menu') },
    );
  });

  it('sends an error message when from.id is missing, without crashing', async () => {
    const cb: IncomingCallbackQuery = {
      id: 'cbq-3',
      data: 'account',
      // from is absent
      message: {
        messageId: 2,
        chat: { id: 999, type: 'private' },
        hasProtectedContent: false,
      },
    };
    await handler.handle({ updateId: 4, callbackQuery: cb });

    expect(mockBot.answerCallbackQuery).toHaveBeenCalledWith('cbq-3');
    expect(mockUserService.getAccountSummary).not.toHaveBeenCalled();
    expect(mockBot.sendMessage).toHaveBeenCalledWith(
      999,
      expect.stringContaining('خطا'),
      expect.anything(),
    );
  });

  it('returns early without sending when message (and hence chatId) is absent', async () => {
    const cb: IncomingCallbackQuery = {
      id: 'cbq-4',
      data: 'account',
      from: { id: 77, isBot: false },
      // message absent
    };
    await handler.handle({ updateId: 5, callbackQuery: cb });

    expect(mockBot.answerCallbackQuery).not.toHaveBeenCalled();
    expect(mockBot.sendMessage).not.toHaveBeenCalled();
  });

  // ---- routing priority over CallbackHandler ----

  it('intercepts "account" before a generic callback handler', async () => {
    // Simulate dispatcher-like evaluation: AccountHandler must claim 'account' before CallbackHandler
    const { CallbackHandler } = await import('../../src/application/telegram/callback.handler');
    const genericHandler = new CallbackHandler(mockBot as never);

    const update = makeAccountUpdate(55);

    // AccountHandler claims it
    expect(await handler.canHandle(update)).toBe(true);
    // GenericHandler would also claim it (any callbackQuery.data)
    expect(await genericHandler.canHandle(update)).toBe(true);

    // In the dispatcher, AccountHandler is registered first → it wins.
    // This test verifies that AccountHandler correctly self-identifies as the owner.
    // The registration order is an integration concern tested elsewhere.
  });

  // ---- back-to-menu button ----

  it('includes a "back to menu" button in its response', async () => {
    await handler.handle(makeAccountUpdate(55, 10001));

    const sendArgs = mockBot.sendMessage.mock.calls[0];
    const keyboard: InlineKeyboard = sendArgs[2]?.reply_markup;
    const expected = new InlineKeyboard().text('🔙 برگشت به منو', 'menu');
    expect(keyboard).toEqual(expected);
  });
});

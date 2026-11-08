import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PostBuilderCallbackHandler } from '../../src/application/post-builder/post-builder-callback.handler';
import { PostBuilderMessageHandler } from '../../src/application/post-builder/post-builder-message.handler';
import { PostBuilderSessionService } from '../../src/application/post-builder/post-builder-session.service';
import { PostComposerService } from '../../src/application/post-builder/post-composer.service';
import { CallbackHandler } from '../../src/application/telegram/callback.handler';
import { BUILDER_MESSAGES } from '../../src/application/post-builder/post-builder.messages';
import type { TelegramBotService } from '../../src/infrastructure/telegram/telegram-bot.service';
import type { IncomingUpdate } from '../../src/domain/telegram/incoming-update';

const CHAT = 1000;
const USER = 7;
const RAW_TEXT = 'افتتاح شعبه جدید\nامروز شعبه جدید ما در تهران افتتاح شد.\nآدرس: خیابان ولیعصر';
const BRIEF_TEXT = 'معرفی کتاب آموزش فارسی\nکتاب ۲۰۰ صفحه‌ای است\nنویسنده: علی رضایی\nمناسب برای مبتدیان';

type SendMessageCall = [number, string, Record<string, unknown> | undefined];

function makeBot(): { sendMessage: ReturnType<typeof vi.fn>; answerCallbackQuery: ReturnType<typeof vi.fn> } & Record<string, unknown> {
  return {
    registerHandler: vi.fn(),
    sendMessage: vi.fn().mockResolvedValue(undefined),
    answerCallbackQuery: vi.fn().mockResolvedValue(undefined),
  };
}

function cbUpdate(data: string, userId = USER): IncomingUpdate {
  return {
    updateId: 1,
    callbackQuery: {
      id: 'cb1',
      from: { id: userId, isBot: false, firstName: 'U' },
      data,
      message: { messageId: 1, chat: { id: CHAT, type: 'private' }, hasProtectedContent: false },
    },
  } as unknown as IncomingUpdate;
}

function textUpdate(text: string, userId = USER): IncomingUpdate {
  return {
    updateId: 2,
    message: {
      messageId: 2,
      chat: { id: CHAT, type: 'private' },
      from: { id: userId, isBot: false, firstName: 'U' },
      text,
      hasProtectedContent: false,
    },
  } as unknown as IncomingUpdate;
}

function mediaUpdate(): IncomingUpdate {
  return {
    updateId: 3,
    message: {
      messageId: 3,
      chat: { id: CHAT, type: 'private' },
      from: { id: USER, isBot: false, firstName: 'U' },
      photo: [{ file_id: 'x' }],
      hasProtectedContent: false,
    },
  } as unknown as IncomingUpdate;
}

describe('Post Builder end-to-end conversation', () => {
  let bot: ReturnType<typeof makeBot>;
  let sessions: PostBuilderSessionService;
  let messageHandler: PostBuilderMessageHandler;
  let callbackHandler: PostBuilderCallbackHandler;

  beforeEach(() => {
    bot = makeBot();
    sessions = new PostBuilderSessionService();
    const composer = new PostComposerService();
    messageHandler = new PostBuilderMessageHandler(
      bot as unknown as TelegramBotService,
      sessions,
      composer,
    );
    callbackHandler = new PostBuilderCallbackHandler(
      bot as unknown as TelegramBotService,
      sessions,
      composer,
    );
  });

  const sentTexts = (): string[] => (bot.sendMessage.mock.calls as SendMessageCall[]).map((c) => c[1]);
  const sentOptions = (): (Record<string, unknown> | undefined)[] =>
    (bot.sendMessage.mock.calls as SendMessageCall[]).map((c) => c[2]);

  async function driveToPreview(
    text = RAW_TEXT,
    mode: 'raw' | 'brief' = 'raw',
    category = 'news',
    tone = 'professional',
  ): Promise<void> {
    await callbackHandler.handle(cbUpdate('builder:start'));
    await callbackHandler.handle(cbUpdate(`builder:mode:${mode}`));
    await messageHandler.handle(textUpdate(text));
    await callbackHandler.handle(cbUpdate(`builder:cat:${category}`));
    await callbackHandler.handle(cbUpdate(`builder:tone:${tone}`));
  }

  it('runs the complete raw-text flow up to the preview', async () => {
    await driveToPreview();
    const options = sentOptions().at(-1) ?? {};
    expect(options.parse_mode).toBe('HTML');
    expect(options.reply_markup).toBeDefined();
    expect(sentTexts().at(-1)).toContain('افتتاح شعبه جدید');
    expect(sessions.get(CHAT)?.step).toBe('preview');
    expect(sessions.get(CHAT)?.category).toBe('news');
    expect(sessions.get(CHAT)?.tone).toBe('professional');
  });

  it('runs the complete brief flow and never invents facts', async () => {
    await driveToPreview(BRIEF_TEXT, 'brief', 'product', 'friendly');
    const last = sentTexts().at(-1) ?? '';
    for (const fact of ['کتاب ۲۰۰ صفحه‌ای است', 'نویسنده: علی رضایی', 'مناسب برای مبتدیان']) {
      expect(last).toContain(fact);
    }
    expect(last).not.toMatch(/به‌زودی|ارزان‌تر|سال آینده/);
  });

  it('cycles the headline via the improve-headline action', async () => {
    await driveToPreview();
    const before = sentTexts().at(-1);
    await callbackHandler.handle(cbUpdate('builder:act:headline'));
    const after = sentTexts().at(-1);
    expect(after).not.toBe(before);
    expect(sessions.get(CHAT)?.headlineIndex).toBe(1);
    expect(bot.answerCallbackQuery).toHaveBeenLastCalledWith('cb1', undefined);
  });

  it('toggles the call-to-action on and off', async () => {
    await driveToPreview(BRIEF_TEXT, 'brief', 'promotional', 'marketing');
    await callbackHandler.handle(cbUpdate('builder:act:cta'));
    expect(sentTexts().at(-1)).toContain('فرصت را از دست ندهید');
    await callbackHandler.handle(cbUpdate('builder:act:cta'));
    expect(sentTexts().at(-1)).not.toContain('فرصت را از دست ندهید');
  });

  it('adds hashtags derived from user words via the tags action', async () => {
    await driveToPreview(BRIEF_TEXT, 'brief', 'educational', 'professional');
    await callbackHandler.handle(cbUpdate('builder:act:tags'));
    const last = sentTexts().at(-1) ?? '';
    expect(last).toContain('#آموزش');
    expect(last).not.toContain('#تخفیف');
  });

  it('compacts the post on first shorter action and refuses unsafe further shortening', async () => {
    await driveToPreview();
    await callbackHandler.handle(cbUpdate('builder:act:shorter'));
    expect(sessions.get(CHAT)?.compact).toBe(true);
    const compactText = sentTexts().at(-1);
    expect(compactText).toContain('افتتاح شعبه جدید');
    await callbackHandler.handle(cbUpdate('builder:act:shorter'));
    expect(sentTexts().at(-1)).toContain(BUILDER_MESSAGES.cannotShortenMore);
    expect(compactText).not.toBe(sentTexts().at(-1));
  });

  it('creates another version with different structure but same facts', async () => {
    await driveToPreview(BRIEF_TEXT, 'brief', 'product', 'professional');
    const first = sentTexts().at(-1);
    await callbackHandler.handle(cbUpdate('builder:act:version'));
    const second = sentTexts().at(-1);
    expect(second).not.toBe(first);
    expect(second).toContain('کتاب ۲۰۰ صفحه‌ای است');
    expect(sessions.get(CHAT)?.variant).toBe(1);
  });

  it('changes the tone from the preview and rebuilds the post', async () => {
    await driveToPreview(BRIEF_TEXT, 'brief', 'general', 'professional');
    await callbackHandler.handle(cbUpdate('builder:tonechg'));
    expect(sentTexts().at(-1)).toContain(BUILDER_MESSAGES.chooseToneChange);
    await callbackHandler.handle(cbUpdate('builder:tone:formal'));
    expect(sentTexts().at(-1)).toContain('با سلام و احترام');
    expect(sessions.get(CHAT)?.tone).toBe('formal');
  });

  it('collects additional facts via the detail action and merges them', async () => {
    await driveToPreview();
    await callbackHandler.handle(cbUpdate('builder:act:detail'));
    expect(sessions.get(CHAT)?.step).toBe('awaiting_detail');
    await messageHandler.handle(textUpdate('ساعت کاری: ۹ تا ۱۷'));
    const last = sentTexts().at(-1) ?? '';
    expect(last).toContain('ساعت کاری: ۹ تا ۱۷');
    expect(last).toContain('خیابان ولیعصر');
    expect(sessions.get(CHAT)?.step).toBe('preview');
  });

  it('replaces the input via the edit action and resets derived flags', async () => {
    await driveToPreview();
    await callbackHandler.handle(cbUpdate('builder:act:headline'));
    await callbackHandler.handle(cbUpdate('builder:act:edit'));
    expect(sessions.get(CHAT)?.step).toBe('awaiting_replace');
    await messageHandler.handle(textUpdate('جلسهٔ ماهانهٔ انجمن\nپنج‌شنبه ساعت ۱۸ برگزار می‌شود.'));
    const session = sessions.get(CHAT);
    expect(session?.headlineIndex).toBe(0);
    expect(session?.compact).toBe(false);
    expect(sentTexts().at(-1)).toContain('جلسهٔ ماهانهٔ انجمن');
    expect(sentTexts().at(-1)).not.toContain('افتتاح شعبه جدید');
  });

  it('delivers the final post and clears the session on finish', async () => {
    await driveToPreview();
    await callbackHandler.handle(cbUpdate('builder:act:finish'));
    expect(sessions.get(CHAT)).toBeUndefined();
    const lastText = sentTexts().at(-1) ?? '';
    const lastOptions = sentOptions().at(-1) ?? {};
    expect(lastText).toContain('افتتاح شعبه جدید');
    expect(lastText).toContain('پست نهایی');
    const markup = lastOptions.reply_markup as { inline_keyboard?: unknown[] } | undefined;
    expect(markup?.inline_keyboard).toHaveLength(1);
  });

  it('cancels the builder from any step', async () => {
    await driveToPreview();
    await callbackHandler.handle(cbUpdate('builder:cancel'));
    expect(sessions.get(CHAT)).toBeUndefined();
    expect(sentTexts().at(-1)).toContain('لغو شد');
  });

  it('answers invalid callback data with a corrective message, not a dead end', async () => {
    await driveToPreview();
    await callbackHandler.handle(cbUpdate('builder:act:totally-unknown'));
    expect(sentTexts().at(-1)).toBe(BUILDER_MESSAGES.invalidOption);
    expect(bot.answerCallbackQuery).toHaveBeenLastCalledWith('cb1', { text: BUILDER_MESSAGES.invalidOption });
    await callbackHandler.handle(cbUpdate('builder:nonsense'));
    expect(sentTexts().at(-1)).toBe(BUILDER_MESSAGES.invalidOption);
  });

  it('rejects an invalid category key without corrupting the session', async () => {
    await driveToPreview();
    sessions.set({ ...(sessions.get(CHAT) as NonNullable<ReturnType<typeof sessions.get>>), step: 'awaiting_category', category: undefined, input: RAW_TEXT });
    await callbackHandler.handle(cbUpdate('builder:cat:not-a-category'));
    expect(sessions.get(CHAT)?.category).toBeUndefined();
    expect(sessions.get(CHAT)?.step).toBe('awaiting_category');
    expect(sentTexts().at(-1)).toBe(BUILDER_MESSAGES.invalidOption);
  });

  it('blocks callbacks from a different user in the same chat', async () => {
    await driveToPreview();
    await callbackHandler.handle(cbUpdate('builder:act:headline', 999));
    expect(bot.answerCallbackQuery).toHaveBeenLastCalledWith('cb1', { text: BUILDER_MESSAGES.sessionTaken });
    expect(sessions.get(CHAT)?.headlineIndex).toBe(0);
  });

  it('answers callbacks without chat context and sends nothing', async () => {
    const update = { updateId: 9, callbackQuery: { id: 'cb9', from: { id: USER, isBot: false }, data: 'builder:start' } } as unknown as IncomingUpdate;
    await callbackHandler.handle(update);
    expect(bot.answerCallbackQuery).toHaveBeenCalledWith('cb9', undefined);
    expect(bot.sendMessage).not.toHaveBeenCalled();
  });

  it('guides free-text typed outside an input step', async () => {
    await driveToPreview();
    await messageHandler.handle(textUpdate('سلام این یک متن آزاد است'));
    expect(sessions.get(CHAT)?.input).toBe(RAW_TEXT);
    expect(bot.sendMessage).toHaveBeenCalled();
  });

  it('rejects media during an input step and keeps the session', async () => {
    await callbackHandler.handle(cbUpdate('builder:start'));
    await callbackHandler.handle(cbUpdate('builder:mode:raw'));
    await messageHandler.handle(mediaUpdate());
    expect(sentTexts().at(-1)).toBe(BUILDER_MESSAGES.mediaNotSupported);
    expect(sessions.get(CHAT)?.step).toBe('awaiting_input');
  });

  it('rejects too-short and too-long inputs at the input step', async () => {
    await callbackHandler.handle(cbUpdate('builder:start'));
    await callbackHandler.handle(cbUpdate('builder:mode:raw'));
    await messageHandler.handle(textUpdate('ok'));
    expect(sentTexts().at(-1)).toBe(BUILDER_MESSAGES.inputTooShort);
    expect(sessions.get(CHAT)?.step).toBe('awaiting_input');
    await messageHandler.handle(textUpdate('ط'.repeat(4001)));
    expect(sentTexts().at(-1)).toBe(BUILDER_MESSAGES.inputTooLong);
  });

  it('does not intercept messages when no builder session exists', async () => {
    expect(messageHandler.canHandle(textUpdate('سلام'))).toBe(false);
    await messageHandler.handle(textUpdate('سلام'));
    expect(bot.sendMessage).not.toHaveBeenCalled();
  });

  it('splits preview into several HTML messages for very long input', async () => {
    // Unique sentences so duplicate-removal does not collapse the paragraph.
    const sentences: string[] = [];
    let length = 0;
    for (let i = 0; length < 3850 && i < 120; i += 1) {
      const sentence = `جملهٔ آزمایشی شمارهٔ ${i} برای بررسی شکستن پیام. `;
      sentences.push(sentence);
      length += sentence.length;
    }
    const longText = `تیتر طولانی\n${sentences.join('')}`;
    expect(longText.length).toBeLessThanOrEqual(4000);
    await driveToPreview(longText);
    const htmlCalls = (bot.sendMessage.mock.calls as SendMessageCall[]).filter(
      (c) => (c[2] as { parse_mode?: string } | undefined)?.parse_mode === 'HTML',
    );
    expect(htmlCalls.length).toBeGreaterThan(1);
    for (const call of htmlCalls) {
      expect(call[1].length).toBeLessThanOrEqual(4096);
    }
  });
});

describe('Menu integration with the builder session', () => {
  it('main menu callback cancels an active builder session', async () => {
    const bot = makeBot();
    const sessions = new PostBuilderSessionService();
    sessions.set({
      chatId: CHAT,
      userId: USER,
      step: 'preview',
      input: RAW_TEXT,
      inputMode: 'raw',
      category: 'news',
      tone: 'professional',
      headlineIndex: 0,
      variant: 0,
      withCta: false,
      withHashtags: false,
      compact: false,
      createdAt: Date.now(),
    });
    const callback = new CallbackHandler(
      bot as unknown as TelegramBotService,
      undefined,
      undefined,
      sessions,
    );
    await callback.handle(cbUpdate('menu'));
    expect(sessions.get(CHAT)).toBeUndefined();
    expect(bot.sendMessage).toHaveBeenCalledTimes(1);
  });
});

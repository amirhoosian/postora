import { Injectable, OnModuleInit } from '@nestjs/common';
import { InlineKeyboard } from 'grammy';
import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import { TelegramUpdateHandler } from '../ports/telegram-update-handler.port';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';
import { PostBuilderSessionService } from './post-builder-session.service';
import { PostComposerService } from './post-composer.service';
import { composeOptionsForSession, sendComposedPost } from './post-preview.renderer';
import {
  createAwaitingTextKeyboard,
  createBackToMenuKeyboard,
  createCategoryKeyboard,
  createModeKeyboard,
  createPreviewKeyboard,
  createToneKeyboard,
} from './post-builder.keyboard';
import { BUILDER_ACTIONS, BUILDER_CALLBACK, BUILDER_MESSAGES } from './post-builder.messages';
import { POST_CATEGORY_KEYS, WRITING_TONE_KEYS } from './post-builder.types';
import type { PostBuilderSession } from './post-builder.types';

/**
 * Routes all `builder:*` callback queries of the Post Builder conversation.
 * Every button shown to the user resolves to a branch here; unexpected data
 * produces a corrective message instead of a dead end.
 */
@Injectable()
export class PostBuilderCallbackHandler implements TelegramUpdateHandler, OnModuleInit {
  constructor(
    private readonly botService: TelegramBotService,
    private readonly sessions: PostBuilderSessionService,
    private readonly composer: PostComposerService,
  ) {}

  onModuleInit(): void {
    this.botService.registerHandler(this);
  }

  canHandle(update: IncomingUpdate): boolean {
    return !!update.callbackQuery?.data?.startsWith('builder:');
  }

  async handle(update: IncomingUpdate): Promise<void> {
    const cb = update.callbackQuery;
    if (!cb?.data) return;
    const chatId = cb.message?.chat.id;
    const toast = await this.route(cb.data, chatId, cb.from?.id ?? 0);
    await this.botService.answerCallbackQuery(cb.id, toast ? { text: toast } : undefined);
  }

  /** Executes the callback and returns an optional toast text. */
  private async route(data: string, chatId?: number, userId = 0): Promise<string | undefined> {
    if (!chatId) return undefined;
    const session = this.sessions.get(chatId);
    if (session && userId !== session.userId) {
      return BUILDER_MESSAGES.sessionTaken;
    }

    if (data === BUILDER_CALLBACK.start) {
      await this.startSession(chatId, userId);
      return undefined;
    }
    if (data === BUILDER_CALLBACK.cancel) {
      this.sessions.cancel(chatId);
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.canceled, {
        reply_markup: createBackToMenuKeyboard(),
      });
      return undefined;
    }
    if (data.startsWith(BUILDER_CALLBACK.mode)) {
      await this.selectMode(session, chatId, data.slice(BUILDER_CALLBACK.mode.length));
      return undefined;
    }
    if (data.startsWith(BUILDER_CALLBACK.category)) {
      await this.selectCategory(session, chatId, data.slice(BUILDER_CALLBACK.category.length));
      return undefined;
    }
    if (data.startsWith(BUILDER_CALLBACK.tone)) {
      await this.selectTone(session, chatId, data.slice(BUILDER_CALLBACK.tone.length));
      return undefined;
    }
    if (data === BUILDER_CALLBACK.toneChange) {
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.chooseToneChange, {
        reply_markup: createToneKeyboard(true),
      });
      return undefined;
    }
    if (data.startsWith(BUILDER_CALLBACK.action)) {
      return this.runAction(session, chatId, data.slice(BUILDER_CALLBACK.action.length));
    }
    await this.botService.sendMessage(chatId, BUILDER_MESSAGES.invalidOption, {
      reply_markup: createBackToMenuKeyboard(),
    });
    return BUILDER_MESSAGES.invalidOption;
  }

  private async startSession(chatId: number, userId: number): Promise<void> {
    this.sessions.set({
      chatId,
      userId,
      step: 'awaiting_mode',
      headlineIndex: 0,
      variant: 0,
      withCta: false,
      withHashtags: false,
      compact: false,
      createdAt: Date.now(),
    });
    await this.botService.sendMessage(chatId, BUILDER_MESSAGES.chooseMode, {
      reply_markup: createModeKeyboard(),
    });
  }

  private async selectMode(
    session: PostBuilderSession | undefined,
    chatId: number,
    mode: string,
  ): Promise<void> {
    if ((mode !== 'raw' && mode !== 'brief') || !session || session.step !== 'awaiting_mode') {
      await this.replyInvalid(chatId, createModeKeyboard());
      return;
    }
    session.inputMode = mode;
    session.step = 'awaiting_input';
    this.sessions.set(session);
    const prompt = mode === 'raw' ? BUILDER_MESSAGES.sendRawText : BUILDER_MESSAGES.sendBrief;
    await this.botService.sendMessage(chatId, prompt, { reply_markup: createBackToMenuKeyboard() });
  }

  private async selectCategory(
    session: PostBuilderSession | undefined,
    chatId: number,
    key: string,
  ): Promise<void> {
    if (!(POST_CATEGORY_KEYS as readonly string[]).includes(key) || session?.step !== 'awaiting_category') {
      await this.replyInvalid(chatId, createCategoryKeyboard());
      return;
    }
    session.category = key as PostBuilderSession['category'];
    session.step = 'awaiting_tone';
    this.sessions.set(session);
    await this.botService.sendMessage(chatId, BUILDER_MESSAGES.chooseTone, {
      reply_markup: createToneKeyboard(),
    });
  }

  private async selectTone(
    session: PostBuilderSession | undefined,
    chatId: number,
    key: string,
  ): Promise<void> {
    if (!(WRITING_TONE_KEYS as readonly string[]).includes(key) || !session || !session.input) {
      await this.replyInvalid(chatId, session?.input ? createToneKeyboard(true) : createBackToMenuKeyboard());
      return;
    }
    session.tone = key as PostBuilderSession['tone'];
    session.step = 'preview';
    this.sessions.set(session);
    await this.renderPreview(chatId, session, '');
  }

  private async renderPreview(chatId: number, session: PostBuilderSession, notice: string): Promise<void> {
    const post = this.composer.compose(
      session.input ?? '',
      session.inputMode ?? 'raw',
      composeOptionsForSession(session),
    );
    if (!post) {
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.unexpectedError, {
        reply_markup: createBackToMenuKeyboard(),
      });
      return;
    }
    await sendComposedPost(this.botService, chatId, notice, post, createPreviewKeyboard());
  }

  private async replyInvalid(chatId: number, keyboard: InlineKeyboard): Promise<void> {
    await this.botService.sendMessage(chatId, BUILDER_MESSAGES.invalidOption, { reply_markup: keyboard });
  }

  private async runAction(
    session: PostBuilderSession | undefined,
    chatId: number,
    action: string,
  ): Promise<string | undefined> {
    if (action === BUILDER_ACTIONS.back) {
      await this.resumePreview(session, chatId);
      return undefined;
    }
    if (action === BUILDER_ACTIONS.edit && session?.step === 'preview') {
      session.step = 'awaiting_replace';
      this.sessions.set(session);
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.promptReplace, {
        reply_markup: createAwaitingTextKeyboard(),
      });
      return undefined;
    }
    if (action === BUILDER_ACTIONS.detail && session?.step === 'preview') {
      session.step = 'awaiting_detail';
      this.sessions.set(session);
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.promptDetail, {
        reply_markup: createAwaitingTextKeyboard(),
      });
      return undefined;
    }
    if (action === BUILDER_ACTIONS.finish && session?.step === 'preview') {
      await this.finish(session, chatId);
      return undefined;
    }
    if (session?.step === 'preview') {
      return this.applyRefinement(session, chatId, action);
    }
    await this.replyInvalid(chatId, createBackToMenuKeyboard());
    return BUILDER_MESSAGES.invalidOption;
  }

  private async applyRefinement(
    session: PostBuilderSession,
    chatId: number,
    action: string,
  ): Promise<string | undefined> {
    switch (action) {
      case BUILDER_ACTIONS.shorter:
        if (session.compact) {
          await this.renderPreview(chatId, session, BUILDER_MESSAGES.cannotShortenMore);
          return undefined;
        }
        session.compact = true;
        break;
      case BUILDER_ACTIONS.headline:
        session.headlineIndex += 1;
        break;
      case BUILDER_ACTIONS.cta:
        session.withCta = !session.withCta;
        break;
      case BUILDER_ACTIONS.tags:
        session.withHashtags = !session.withHashtags;
        break;
      case BUILDER_ACTIONS.version:
        session.variant += 1;
        break;
      default:
        await this.replyInvalid(chatId, createPreviewKeyboard());
        return BUILDER_MESSAGES.invalidOption;
    }
    this.sessions.set(session);
    await this.renderPreview(chatId, session, '');
    return undefined;
  }

  private async resumePreview(session: PostBuilderSession | undefined, chatId: number): Promise<void> {
    if (!session?.input || !session.category || !session.tone) {
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.chooseMode, {
        reply_markup: createModeKeyboard(),
      });
      return;
    }
    session.step = 'preview';
    this.sessions.set(session);
    await this.renderPreview(chatId, session, '');
  }

  private async finish(session: PostBuilderSession, chatId: number): Promise<void> {
    const post = this.composer.compose(
      session.input ?? '',
      session.inputMode ?? 'raw',
      composeOptionsForSession(session),
    );
    this.sessions.cancel(chatId);
    if (!post) {
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.unexpectedError, {
        reply_markup: createBackToMenuKeyboard(),
      });
      return;
    }
    await sendComposedPost(this.botService, chatId, BUILDER_MESSAGES.finished, post, createBackToMenuKeyboard());
  }
}

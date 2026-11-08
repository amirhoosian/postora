import { Injectable, OnModuleInit } from '@nestjs/common';
import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import { TelegramUpdateHandler } from '../ports/telegram-update-handler.port';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';
import { PostBuilderSessionService } from './post-builder-session.service';
import { PostComposerService } from './post-composer.service';
import { composeOptionsForSession, sendComposedPost } from './post-preview.renderer';
import { BUILDER_MESSAGES, MAX_INPUT_LENGTH } from './post-builder.messages';
import {
  createAwaitingTextKeyboard,
  createBackToMenuKeyboard,
  createCategoryKeyboard,
  createPreviewKeyboard,
} from './post-builder.keyboard';
import type { PostBuilderSession } from './post-builder.types';

const MIN_INPUT_LENGTH = 3;

/**
 * Consumes user text messages while a Post Builder session is active, so the
 * conversation steps (submit input, add details, replace content) never leak
 * into the generic analyze flow. Messages from other users in the same chat
 * are ignored.
 */
@Injectable()
export class PostBuilderMessageHandler implements TelegramUpdateHandler, OnModuleInit {
  constructor(
    private readonly botService: TelegramBotService,
    private readonly sessions: PostBuilderSessionService,
    private readonly composer: PostComposerService,
  ) {}

  onModuleInit(): void {
    this.botService.registerHandler(this);
  }

  canHandle(update: IncomingUpdate): boolean {
    const msg = update.message;
    if (!msg) return false;
    if (msg.text?.startsWith('/')) return false;
    const session = this.sessions.get(msg.chat.id);
    if (!session) return false;
    return msg.from?.id === undefined || msg.from.id === session.userId;
  }

  async handle(update: IncomingUpdate): Promise<void> {
    const msg = update.message;
    if (!msg) return;
    const chatId = msg.chat.id;
    const session = this.sessions.get(chatId);
    if (!session) return;

    const text = msg.text?.trim();
    if (!text) {
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.mediaNotSupported, {
        reply_markup: this.keyboardForStep(session),
      });
      return;
    }

    switch (session.step) {
      case 'awaiting_input':
        await this.acceptInput(chatId, session, text);
        return;
      case 'awaiting_detail':
        await this.acceptDetail(chatId, session, text);
        return;
      case 'awaiting_replace':
        await this.acceptReplacement(chatId, session, text);
        return;
      default:
        await this.botService.sendMessage(chatId, BUILDER_MESSAGES.invalidOption, {
          reply_markup: this.keyboardForStep(session),
        });
    }
  }

  private keyboardForStep(session: PostBuilderSession) {
    if (session.step === 'awaiting_detail' || session.step === 'awaiting_replace') {
      return createAwaitingTextKeyboard();
    }
    if (session.step === 'awaiting_category') return createCategoryKeyboard();
    if (session.step === 'preview') return createPreviewKeyboard();
    return createBackToMenuKeyboard();
  }

  private async acceptInput(chatId: number, session: PostBuilderSession, text: string): Promise<void> {
    if (text.length < MIN_INPUT_LENGTH) {
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.inputTooShort, {
        reply_markup: createBackToMenuKeyboard(),
      });
      return;
    }
    if (text.length > MAX_INPUT_LENGTH) {
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.inputTooLong, {
        reply_markup: createBackToMenuKeyboard(),
      });
      return;
    }
    session.input = text;
    session.step = 'awaiting_category';
    this.sessions.set(session);
    await this.botService.sendMessage(chatId, BUILDER_MESSAGES.chooseCategory, {
      reply_markup: createCategoryKeyboard(),
    });
  }

  private async acceptDetail(chatId: number, session: PostBuilderSession, text: string): Promise<void> {
    const merged = `${session.input ?? ''}\n${text}`;
    if (merged.length > MAX_INPUT_LENGTH) {
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.inputTooLong, {
        reply_markup: createAwaitingTextKeyboard(),
      });
      return;
    }
    session.input = merged;
    session.step = 'preview';
    this.sessions.set(session);
    await this.renderPreview(chatId, session, BUILDER_MESSAGES.detailApplied);
  }

  private async acceptReplacement(chatId: number, session: PostBuilderSession, text: string): Promise<void> {
    if (text.length > MAX_INPUT_LENGTH) {
      await this.botService.sendMessage(chatId, BUILDER_MESSAGES.inputTooLong, {
        reply_markup: createAwaitingTextKeyboard(),
      });
      return;
    }
    session.input = text;
    session.headlineIndex = 0;
    session.variant = 0;
    session.compact = false;
    session.step = 'preview';
    this.sessions.set(session);
    await this.renderPreview(chatId, session, BUILDER_MESSAGES.replaceApplied);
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
}

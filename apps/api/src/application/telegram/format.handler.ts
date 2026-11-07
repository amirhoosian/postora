import { Injectable, OnModuleInit } from '@nestjs/common';
import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import { TelegramUpdateHandler } from '../ports/telegram-update-handler.port';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';
import { PostFormatterService } from './post-formatter.service';
import { DraftStateService } from './draft-state.service';
import { InlineKeyboard } from 'grammy';

/**
 * Handles raw text messages from the user and formats them into a structured Telegram post.
 * Provides a preview with simple edit/regenerate actions (AI features are coming soon).
 */
@Injectable()
export class FormatHandler implements TelegramUpdateHandler, OnModuleInit {
  constructor(
    private readonly botService: TelegramBotService,
    private readonly formatter: PostFormatterService,
    private readonly draftState: DraftStateService,
  ) {}

  onModuleInit(): void {
    this.botService.registerHandler(this);
  }

  async canHandle(update: IncomingUpdate): Promise<boolean> {
    const msg = update.message;
    if (!msg || !msg.text) return false;
    // Exclude commands (starting with '/') which are handled by other handlers.
    return !msg.text.startsWith('/') && !msg.text.startsWith('🔙');
  }

  async handle(update: IncomingUpdate): Promise<void> {
    const msg = update.message!;
    const chatId = msg.chat.id;
    const raw = msg.text;
    // Validate input
    if (!raw?.trim()) {
      await this.botService.sendMessage(chatId, '❌ متن خالی است. لطفاً متنی برای فرمت‌کردن ارسال کنید.', {
        reply_markup: new InlineKeyboard().text('🔙 برگشت به منو', 'menu'),
      });
      return;
    }
    if (raw.length > 4096) {
      await this.botService.sendMessage(chatId, '❌ متن بیش از طول حداکثر ۴۰۹۶ کاراکتر است.', {
        reply_markup: new InlineKeyboard().text('🔙 برگشت به منو', 'menu'),
      });
      return;
    }
    const formatted = this.formatter.format(raw);
    // Save draft state
    this.draftState.save(chatId, raw, formatted);
    const keyboard = new InlineKeyboard()
      .text('✅ منتشر کن', 'publish')
      .text('✏️ ویرایش', 'edit')
      .text('🔄 دوباره', 'regenerate')
      .text('🔙 برگشت به منو', 'menu');
    await this.botService.sendMessage(chatId, formatted, { reply_markup: keyboard });
  }
}

import { Injectable, OnModuleInit } from '@nestjs/common';
import { InlineKeyboard } from 'grammy';
import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import { TelegramUpdateHandler } from '../ports/telegram-update-handler.port';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';
import { createMainMenuKeyboard } from './menu.util';
import { DraftStateService } from './draft-state.service';
import { PostFormatterService } from './post-formatter.service';
import { PostBuilderSessionService } from '../post-builder/post-builder-session.service';


/**
 * Handles Telegram callback queries from inline keyboards.
 * Supports the actions defined in the main menu: "analyze", "help", "last", "menu".
 * Replies using answerCallbackQuery to stop the loading indicator and
 * sends a short Persian message to the chat.
 */
@Injectable()
export class CallbackHandler implements TelegramUpdateHandler, OnModuleInit {
  constructor(
    private readonly botService: TelegramBotService,
    private readonly draftState?: DraftStateService,
    private readonly formatter?: PostFormatterService,
    private readonly builderSessions?: PostBuilderSessionService,
  ) {}

  // Register with the dispatcher when the module is initialized
  onModuleInit(): void {
    this.botService.registerHandler(this);
  }

  async canHandle(update: IncomingUpdate): Promise<boolean> {
    const cb = update.callbackQuery;
    return !!cb?.data;
  }

  async handle(update: IncomingUpdate): Promise<void> {
    const cb = update.callbackQuery;
    if (!cb) return;
    const data = cb.data ?? '';
    const chatId = cb.message?.chat.id;
    // Always answer the callback query to clear Telegram's loading state
    await this.botService.answerCallbackQuery(cb.id);

    if (!chatId) {
      // No chat context to send a message, nothing more to do
      return;
    }

    // Back button keyboard for non‑menu responses
    const backKeyboard = new InlineKeyboard().text('🔙 برگشت به منو', 'menu');

    if (data === 'menu') {
      // Leaving to the main menu ends any active Post Builder conversation.
      this.builderSessions?.cancel(chatId);
      const welcome = `👋 خوش آمدید!\nبه پستورا خوش‌آمدید. این ربات می‌تواند پست‌های تلگرام را دریافت و تحلیل کند.`;
      const menuKeyboard = createMainMenuKeyboard();
      await this.botService.sendMessage(chatId, welcome, { reply_markup: menuKeyboard });
      return;
    }

    let response = '';
    switch (data) {
      case 'edit':
        // Prompt user to send edited text; keep current draft unchanged.
        response = 'لطفاً متن ویرایش شده را ارسال کنید.';
        break;
      case 'regenerate':
        // Re‑format the original raw text and resend preview.
        const draft = this.draftState?.get(chatId);
        if (draft) {
          const regenerated = this.formatter ? this.formatter.format(draft.raw) : draft.raw;
          // Update stored formatted version
          this.draftState?.save(chatId, draft.raw, regenerated);
          await this.botService.sendMessage(chatId, regenerated, {
            reply_markup: new InlineKeyboard()
              .text('✅ منتشر کن', 'publish')
              .text('✏️ ویرایش', 'edit')
              .text('🔄 دوباره', 'regenerate')
              .text('🔙 برگشت به منو', 'menu'),
          });
          return;
        }
        response = 'پیش‌نویس پیدا نشد. لطفاً متن جدیدی ارسال کنید.';
        break;
      case 'publish':
        response = 'این قابلیت در حال توسعه است و به‌زودی فعال خواهد شد.';
        break;
      case 'analyze':
        response = 'برای تحلیل یک پست، متن یا رسانه‌ای را ارسال کنید؛ پس از دریافت، نوع محتوا شناسایی می‌شود.';
        break;
      case 'help':
        response = 'این ربات به شما امکان می‌دهد پیام‌های تلگرام را دریافت و بررسی کنید. از منوی زیر استفاده کنید.';
        break;
      case 'last':
        response = 'در حال حاضر تاریخچه تحلیل‌ها ذخیره نمی‌شود؛ بعداً این قابلیت اضافه خواهد شد.';
        break;
      default:
        response = 'دستور نامشخص دریافت شد.';
        break;
    }

    await this.botService.sendMessage(chatId, response, { reply_markup: backKeyboard });
  }
}

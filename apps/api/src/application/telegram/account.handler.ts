import { Injectable, OnModuleInit } from '@nestjs/common';
import { InlineKeyboard } from 'grammy';
import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import { TelegramUpdateHandler } from '../ports/telegram-update-handler.port';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';
import { UserService } from './user.service';

/**
 * Handles the "👤 حساب کاربری" callback button.
 * Retrieves the user's account summary from the database and sends it.
 */
@Injectable()
export class AccountHandler implements TelegramUpdateHandler, OnModuleInit {
  constructor(
    private readonly botService: TelegramBotService,
    private readonly userService: UserService,
  ) {}

  onModuleInit(): void {
    this.botService.registerHandler(this);
  }

  async canHandle(update: IncomingUpdate): Promise<boolean> {
    const cb = update.callbackQuery;
    return !!cb?.data && cb.data === 'account';
  }

  async handle(update: IncomingUpdate): Promise<void> {
    const cb = update.callbackQuery!;
    const chatId = cb.message?.chat.id;
    if (!chatId) return;

    // Answer the callback to remove loading state
    await this.botService.answerCallbackQuery(cb.id);

    const telegramId = cb.from?.id?.toString();
    if (!telegramId) {
      await this.botService.sendMessage(chatId, 'خطا: شناسهٔ تلگرام یافت نشد.', {
        reply_markup: new InlineKeyboard().text('🔙 برگشت به منو', 'menu'),
      });
      return;
    }

    const summary = await this.userService.getAccountSummary(telegramId);
    await this.botService.sendMessage(chatId, summary, {
      reply_markup: new InlineKeyboard().text('🔙 برگشت به منو', 'menu'),
    });
  }
}

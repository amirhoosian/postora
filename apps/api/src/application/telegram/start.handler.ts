import { Injectable, OnModuleInit } from '@nestjs/common';
import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import { TelegramUpdateHandler } from '../ports/telegram-update-handler.port';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';
import { createMainMenuKeyboard } from './menu.util';

/**
 * Handles the `/start` command.
 * Sends a Persian welcome message with an inline keyboard menu.
 */
@Injectable()
export class StartHandler implements TelegramUpdateHandler, OnModuleInit {
  constructor(private readonly botService: TelegramBotService) {}

  // Register this handler with the dispatcher when the module initializes
  onModuleInit(): void {
    this.botService.registerHandler(this);
  }

  async canHandle(update: IncomingUpdate): Promise<boolean> {
    return !!update.message?.text?.startsWith('/start');
  }

  async handle(update: IncomingUpdate): Promise<void> {
    const chatId = update.message?.chat.id;
    if (!chatId) return;
    const welcome = `👋 خوش آمدید!\nبه پستورا خوش‌آمدید. این ربات می‌تواند پست‌های تلگرام را دریافت و تحلیل کند.`;
    const keyboard = createMainMenuKeyboard();
    await this.botService.sendMessage(chatId, welcome, { reply_markup: keyboard });
  }
}

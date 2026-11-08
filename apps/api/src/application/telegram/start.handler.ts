import { Injectable, OnModuleInit } from '@nestjs/common';
import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import { TelegramUpdateHandler } from '../ports/telegram-update-handler.port';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';
import { createMainMenuKeyboard } from './menu.util';
import { UserService } from './user.service';
import { PostBuilderSessionService } from '../post-builder/post-builder-session.service';

/**
 * Handles the `/start` command. Registers the user (idempotent), resets any
 * active Post Builder conversation and sends the main menu.
 */
@Injectable()
export class StartHandler implements TelegramUpdateHandler, OnModuleInit {
  constructor(
    private readonly botService: TelegramBotService,
    private readonly userService: UserService,
    private readonly builderSessions?: PostBuilderSessionService,
  ) {}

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

    // /start is the universal reset for bot conversations
    this.builderSessions?.cancel(chatId);

    // Register or fetch the user (atomic upsert)
    const user = await this.userService.findOrCreateFromUpdate(update);

    const welcome = `👋 خوش آمدید!\nبه پستورا خوش‌آمدید. این ربات می‌تواند پست‌های تلگرام را دریافت و تحلیل کند.`;
    // Show subscription info if a valid subscription exists
    const subInfo = this.userService.getValidSubscription(user)
      ? `\n🔔 اشتراک فعال: ${user.subscriptions[0].plan?.name}`
      : '';
    const keyboard = createMainMenuKeyboard();
    await this.botService.sendMessage(chatId, welcome + subInfo, { reply_markup: keyboard });
  }
}

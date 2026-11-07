import { Injectable, OnModuleInit } from '@nestjs/common';
import { InlineKeyboard } from 'grammy';
import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import { TelegramUpdateHandler } from '../ports/telegram-update-handler.port';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';

/**
 * Handles user messages after the start menu.
 * For now, it performs a simple classification of the incoming content type
 * and replies with a short Persian description.
 */
@Injectable()
export class AnalyzeHandler implements TelegramUpdateHandler, OnModuleInit {
  constructor(private readonly botService: TelegramBotService) {}

  // Register this handler with the dispatcher when the module initializes
  onModuleInit(): void {
    this.botService.registerHandler(this);
  }

  /**
   * Determines whether this handler can process the update.
   * It handles any update that contains a message (text, photo, video, document, etc.)
   * but is not a /start command (the StartHandler will handle that).
   */
  async canHandle(update: IncomingUpdate): Promise<boolean> {
    const msg = update.message;
    if (!msg) return false;
    // Exclude /start which is already handled
    if (msg.text?.startsWith('/start')) return false;
    return true;
  }

  /**
   * Simple analysis: detect content type and echo back a brief report.
   */
  async handle(update: IncomingUpdate): Promise<void> {
    const msg = update.message;
    if (!msg) return;
    const chatId = msg.chat.id;
    let analysis = '';
    if (msg.text) {
      analysis = `📝 متن دریافت شد: "${msg.text}"`;
    } else if (msg.photo?.length) {
      analysis = '📷 تصویری دریافت شد';
    } else if (msg.video) {
      analysis = '🎞️ ویدئویی دریافت شد';
    } else if (msg.document) {
      analysis = `📄 سند دریافت شد: ${msg.document.file_name ?? 'بدون نام'}`;
    } else if (msg.media_group_id) {
      analysis = '🖼️ گروه رسانه‌ای دریافت شد';
    } else {
      analysis = '❓ نوع محتوا شناخته نشد';
    }

    const backKeyboard = new InlineKeyboard().text('🔙 برگشت به منو', 'menu');
    await this.botService.sendMessage(chatId, analysis, { reply_markup: backKeyboard });
  }
}

import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import type { TelegramUpdatePayload } from '@postora/contracts';
import { Bot, GrammyError, HttpError } from 'grammy';
import { AppConfigService } from '../../config/app-config.service';
import { AppLogger } from '../logging/logger.service';
import { isProtectedUpdate, type IncomingUpdate } from '../../domain/telegram/incoming-update';
import type { TelegramInboundPort } from '../../application/ports/telegram-inbound.port';
import type { TelegramUpdateHandler } from '../../application/ports/telegram-update-handler.port';
import { UpdateDispatcher } from '../../application/telegram/update-dispatcher';
import { RateLimiter } from '../../application/telegram/rate-limiter';
import { GrammyUpdateAdapter } from './grammy-update.adapter';

const DEFAULT_INBOUND_RATE_LIMIT = { maxRequests: 60, windowMs: 60_000 };

@Injectable()
export class TelegramBotService implements TelegramInboundPort, OnModuleInit, OnModuleDestroy {
  private bot: Bot | null = null;
  private isPollingActive = false;
  private readonly adapter = new GrammyUpdateAdapter();
  private readonly rateLimiter = new RateLimiter(DEFAULT_INBOUND_RATE_LIMIT);

  constructor(
    private readonly config: AppConfigService,
    private readonly logger: AppLogger,
    private readonly dispatcher: UpdateDispatcher,
  ) {}

  /**
   * Answers a callback query to stop the loading indicator.
   */
  async answerCallbackQuery(queryId: string, options?: Parameters<Bot['api']['answerCallbackQuery']>[1]): Promise<void> {
    if (!this.bot) {
      this.logger.warn('Attempted to answer callback query before bot initialization', 'TelegramBotService');
      return;
    }
    await this.bot.api.answerCallbackQuery(queryId, options);
  }

  /**
   * Sends a message using the underlying Bot instance.
   */
  async sendMessage(chatId: number | string, text: string, options?: Parameters<Bot['api']['sendMessage']>[2]): Promise<void> {
    if (!this.bot) {
      this.logger.warn('Attempted to send message before bot initialization', 'TelegramBotService');
      return;
    }
    await this.bot.api.sendMessage(chatId, text, options);
  }

  onModuleInit(): void {
    const { botToken, mode } = this.config.telegram;
    if (!botToken || botToken.includes('dummy') || this.config.isTest) {
      this.logger.log('Telegram bot running in foundation mode (live API calls deferred)', 'TelegramBotService');
      return;
    }
    this.bot = new Bot(botToken);
    this.setupErrorHandling();
    this.setupMiddleware();
    if (mode === 'polling') {
      this.startPolling();
    } else {
      this.logger.log('Telegram bot configured in webhook mode', 'TelegramBotService');
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.isPollingActive && this.bot) {
      await this.bot.stop();
      this.isPollingActive = false;
      this.logger.log('Telegram polling stopped', 'TelegramBotService');
    }
  }

  registerHandler(handler: TelegramUpdateHandler): void {
    this.dispatcher.register(handler);
  }

  async handleUpdate(update: IncomingUpdate): Promise<void> {
    if (isProtectedUpdate(update)) {
      this.logger.warn(`Ignoring protected-content update ${update.updateId}`, 'TelegramBotService');
      return;
    }
    const chatKey = update.message ? `chat:${update.message.chat.id}` : 'chat:unknown';
    if (!this.rateLimiter.isAllowed(chatKey)) {
      this.logger.warn(`Inbound rate limit exceeded for ${chatKey}`, 'TelegramBotService');
      return;
    }
    await this.dispatcher.dispatch(update);
  }

  async handleWebhookUpdate(rawUpdate: TelegramUpdatePayload): Promise<void> {
    await this.handleUpdate(this.adapter.toIncomingUpdate(rawUpdate));
  }

  private setupErrorHandling(): void {
    if (!this.bot) return;
    this.bot.catch(err => {
      const { ctx, error } = err;
      const updateId = ctx.update.update_id;
      if (error instanceof GrammyError) {
        this.logger.error(`Telegram GrammyError on update ${updateId}: ${error.description} (code ${error.error_code})`, error.stack, 'TelegramBotService');
      } else if (error instanceof HttpError) {
        this.logger.error(`Telegram HttpError on update ${updateId}: ${error.message}`, error.stack, 'TelegramBotService');
      } else {
        this.logger.error(`Unhandled Telegram error on update ${updateId}`, error instanceof Error ? error.stack : undefined, 'TelegramBotService');
      }
    });
  }

  private setupMiddleware(): void {
    if (!this.bot) return;
    this.bot.use(async ctx => {
      await this.handleUpdate(this.adapter.fromContext(ctx));
    });
  }

  private startPolling(): void {
    if (!this.bot) return;
    this.isPollingActive = true;
    this.bot
      .start({
        onStart: botInfo => {
          this.logger.log(`Telegram bot started polling as @${botInfo.username}`, 'TelegramBotService');
        },
      })
      .catch(err => {
        this.isPollingActive = false;
        this.logger.error('Failed to start Telegram long-polling', err.stack, 'TelegramBotService');
      });
  }
}

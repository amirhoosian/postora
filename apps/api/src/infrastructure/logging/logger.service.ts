import { Injectable, LoggerService } from '@nestjs/common';
import pino, { Logger as PinoInstance } from 'pino';

@Injectable()
export class AppLogger implements LoggerService {
  private readonly logger: PinoInstance;

  constructor() {
    const isDev = process.env.NODE_ENV !== 'production';

    this.logger = pino({
      level: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),
      redact: [
        'req.headers.authorization',
        'req.headers["x-telegram-bot-api-secret-token"]',
        'req.headers.x-telegram-bot-api-secret-token',
        '*.authorization',
        '*.token',
        '*.botToken',
        '*.bot_token',
        '*.webhookSecret',
        '*.jwtSecret',
        '*.password',
        '*.secret',
        '*.TELEGRAM_BOT_TOKEN',
        '*.TELEGRAM_WEBHOOK_SECRET',
        '*.JWT_SECRET',
        '*.DATABASE_URL',
      ],
      transport: isDev
        ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
              singleLine: true,
              translateTime: 'SYS:standard',
            },
          }
        : undefined,
    });
  }

  log(message: string, context?: string, ...meta: unknown[]): void {
    this.logger.info({ context, meta }, message);
  }

  error(message: string, trace?: string, context?: string): void {
    this.logger.error({ context, trace }, message);
  }

  warn(message: string, context?: string): void {
    this.logger.warn({ context }, message);
  }

  debug(message: string, context?: string): void {
    this.logger.debug({ context }, message);
  }

  verbose(message: string, context?: string): void {
    this.logger.trace({ context }, message);
  }
}

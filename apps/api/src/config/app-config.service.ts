import { Injectable } from '@nestjs/common';
import { Environment, validateEnvironment } from './env.schema';

@Injectable()
export class AppConfigService {
  private readonly env: Environment;

  constructor() {
    this.env = validateEnvironment(process.env);
  }

  get nodeEnv(): string {
    return this.env.NODE_ENV;
  }

  get isProduction(): boolean {
    return this.env.NODE_ENV === 'production';
  }

  get isTest(): boolean {
    return this.env.NODE_ENV === 'test';
  }

  get port(): number {
    return this.env.PORT;
  }

  get apiPrefix(): string {
    return this.env.API_PREFIX;
  }

  get apiVersion(): string {
    return this.env.API_VERSION;
  }

  get databaseUrl(): string {
    return this.env.DATABASE_URL;
  }

  get redisUrl(): string {
    return this.env.REDIS_URL;
  }

  get redisQueueUrl(): string {
    return this.env.REDIS_QUEUE_URL ?? this.env.REDIS_URL;
  }

  get telegram(): {
    botToken: string;
    mode: 'polling' | 'webhook';
    webhookUrl?: string;
    webhookSecret: string;
  } {
    return {
      botToken: this.env.TELEGRAM_BOT_TOKEN,
      mode: this.env.TELEGRAM_BOT_MODE,
      webhookUrl: this.env.TELEGRAM_WEBHOOK_URL,
      webhookSecret: this.env.TELEGRAM_WEBHOOK_SECRET,
    };
  }

  get corsOrigin(): string {
    return this.env.CORS_ORIGIN;
  }

  get jwtSecret(): string {
    return this.env.JWT_SECRET;
  }
}

import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { AppConfigService } from '../../config/app-config.service';
import { AppLogger } from '../logging/logger.service';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis | null = null;

  constructor(
    private readonly config: AppConfigService,
    private readonly logger: AppLogger,
  ) {}

  onModuleInit(): void {
    try {
      this.client = new Redis(this.config.redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 2,
        enableReadyCheck: false,
      });

      this.client.on('error', err => {
        this.logger.warn(`Redis connection error: ${err.message}`, 'RedisService');
      });

      this.client.connect().catch(err => {
        this.logger.warn(`Redis initial connection deferred: ${err.message}`, 'RedisService');
      });
    } catch (error) {
      this.logger.warn(
        `Failed to initialize Redis client: ${error instanceof Error ? error.message : String(error)}`,
        'RedisService',
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.quit().catch(() => {
        this.client?.disconnect();
      });
      this.logger.log('Redis client disconnected', 'RedisService');
    }
  }

  getClient(): Redis | null {
    return this.client;
  }

  async ping(): Promise<boolean> {
    if (!this.client) {
      return false;
    }
    try {
      const response = await this.client.ping();
      return response === 'PONG';
    } catch {
      return false;
    }
  }
}

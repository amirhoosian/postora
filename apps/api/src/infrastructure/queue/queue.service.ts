import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { AppConfigService } from '../../config/app-config.service';
import { AppLogger } from '../logging/logger.service';

/**
 * BullMQ queue factory. Owns a single shared ioredis connection (distinct from
 * the cache-oriented {@link RedisService}) configured with
 * `maxRetriesPerRequest: null`, which BullMQ requires for its retry behaviour.
 */
@Injectable()
export class QueueService implements OnModuleDestroy {
  private connection: Redis | null = null;
  private readonly queues = new Map<string, Queue>();

  constructor(
    private readonly config: AppConfigService,
    private readonly logger: AppLogger,
  ) {}

  getQueue(name: string): Queue {
    const existing = this.queues.get(name);
    if (existing) {
      return existing;
    }

    const queue = new Queue(name, {
      connection: this.getConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
      },
    });

    queue.on('error', err => {
      this.logger.warn(`BullMQ queue "${name}" error: ${err.message}`, 'QueueService');
    });

    this.queues.set(name, queue);
    this.logger.log(`Initialized BullMQ queue: ${name}`, 'QueueService');
    return queue;
  }

  private getConnection(): Redis {
    if (this.connection) {
      return this.connection;
    }

    this.connection = new Redis(this.config.redisQueueUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });

    this.connection.on('error', err => {
      this.logger.warn(`BullMQ Redis connection error: ${err.message}`, 'QueueService');
    });

    return this.connection;
  }

  async onModuleDestroy(): Promise<void> {
    for (const [name, queue] of this.queues.entries()) {
      try {
        await queue.close();
        this.logger.log(`Closed queue: ${name}`, 'QueueService');
      } catch (err) {
        this.logger.warn(
          `Error closing queue ${name}: ${err instanceof Error ? err.message : String(err)}`,
          'QueueService',
        );
      }
    }
    this.queues.clear();

    if (this.connection) {
      await this.connection.quit().catch(() => this.connection?.disconnect());
      this.connection = null;
      this.logger.log('BullMQ Redis connection closed', 'QueueService');
    }
  }
}

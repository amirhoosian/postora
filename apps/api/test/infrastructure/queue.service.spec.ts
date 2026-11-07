import { beforeEach, describe, expect, it, vi } from 'vitest';

interface FakeRedisInstance {
  url: string;
  opts: Record<string, unknown>;
  on: ReturnType<typeof vi.fn>;
  quit: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

interface FakeQueueInstance {
  name: string;
  opts: Record<string, unknown>;
  on: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
}

const mocks = vi.hoisted(() => ({
  redisInstances: [] as FakeRedisInstance[],
  queueInstances: [] as FakeQueueInstance[],
}));

vi.mock('bullmq', () => ({
  Queue: class {
    opts: Record<string, unknown>;
    on = vi.fn();
    close = vi.fn().mockResolvedValue(undefined);

    constructor(name: string, opts: Record<string, unknown>) {
      this.opts = opts;
      mocks.queueInstances.push({ name, opts, on: this.on, close: this.close });
    }
  },
}));

vi.mock('ioredis', () => ({
  default: class {
    url: string;
    opts: Record<string, unknown>;
    on = vi.fn();
    quit = vi.fn().mockResolvedValue('OK');
    disconnect = vi.fn();

    constructor(url: string, opts: Record<string, unknown>) {
      this.url = url;
      this.opts = opts;
      mocks.redisInstances.push(this as unknown as FakeRedisInstance);
    }
  },
}));

import { QueueService } from '../../src/infrastructure/queue/queue.service';
import { AppConfigService } from '../../src/config/app-config.service';
import { AppLogger } from '../../src/infrastructure/logging/logger.service';

const config = { redisQueueUrl: 'redis://queue:6379' } as unknown as AppConfigService;
const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() } as unknown as AppLogger;

describe('QueueService', () => {
  beforeEach(() => {
    mocks.redisInstances.length = 0;
    mocks.queueInstances.length = 0;
  });

  it('configures the BullMQ connection with maxRetriesPerRequest: null', () => {
    const service = new QueueService(config, logger);
    service.getQueue('test');

    expect(mocks.redisInstances).toHaveLength(1);
    expect(mocks.redisInstances[0].url).toBe('redis://queue:6379');
    expect(mocks.redisInstances[0].opts.maxRetriesPerRequest).toBeNull();
  });

  it('reuses a single Redis connection and deduplicates queues', () => {
    const service = new QueueService(config, logger);
    const a1 = service.getQueue('a');
    const a2 = service.getQueue('a');
    const b = service.getQueue('b');

    expect(a1).toBe(a2);
    expect(a1).not.toBe(b);
    expect(mocks.redisInstances).toHaveLength(1);
    expect(mocks.queueInstances).toHaveLength(2);
  });

  it('closes queues and the shared connection on shutdown', async () => {
    const service = new QueueService(config, logger);
    service.getQueue('a');
    service.getQueue('b');

    await service.onModuleDestroy();

    expect(mocks.queueInstances[0].close).toHaveBeenCalled();
    expect(mocks.queueInstances[1].close).toHaveBeenCalled();
    expect(mocks.redisInstances[0].quit).toHaveBeenCalled();
  });
});

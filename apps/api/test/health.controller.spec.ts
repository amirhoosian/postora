import { describe, it, expect, vi } from 'vitest';
import { HealthController } from '../src/presentation/controllers/health.controller';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';

describe('HealthController', () => {
  it('returns ok status when database and redis are healthy', async () => {
    const mockPrisma = {
      ping: vi.fn().mockResolvedValue(true),
    } as unknown as PrismaService;

    const mockRedis = {
      ping: vi.fn().mockResolvedValue(true),
    } as unknown as RedisService;

    const controller = new HealthController(mockPrisma, mockRedis);
    const result = await controller.check();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('postora-api');
    expect(result.details?.database).toBe('up');
    expect(result.details?.redis).toBe('up');
    expect(result.uptime).toBeGreaterThanOrEqual(0);
  });

  it('returns error status when a dependency is down', async () => {
    const mockPrisma = {
      ping: vi.fn().mockResolvedValue(false),
    } as unknown as PrismaService;

    const mockRedis = {
      ping: vi.fn().mockResolvedValue(true),
    } as unknown as RedisService;

    const controller = new HealthController(mockPrisma, mockRedis);
    const result = await controller.check();

    expect(result.status).toBe('error');
    expect(result.details?.database).toBe('down');
    expect(result.details?.redis).toBe('up');
  });
});

import { Controller, Get } from '@nestjs/common';
import { HealthResponse } from '@postora/contracts';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';

@Controller('health')
export class HealthController {
  private readonly startTime = Date.now();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  async check(): Promise<HealthResponse> {
    const [dbHealthy, redisHealthy] = await Promise.all([this.prisma.ping(), this.redis.ping()]);

    const allOk = dbHealthy && redisHealthy;

    return {
      status: allOk ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      service: 'postora-api',
      version: '0.1.0',
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      details: {
        database: dbHealthy ? 'up' : 'down',
        redis: redisHealthy ? 'up' : 'down',
      },
    };
  }
}

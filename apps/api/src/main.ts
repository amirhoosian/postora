try {
  process.loadEnvFile();
} catch {
  // Pass through if .env is not present or variables are provided in process.env
}

import { NestFactory } from '@nestjs/core';
import { VersioningType } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AppConfigService } from './config/app-config.service';
import { AppLogger } from './infrastructure/logging/logger.service';
import { GlobalExceptionFilter } from './presentation/filters/global-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const config = app.get(AppConfigService);
  const logger = app.get(AppLogger);

  app.useLogger(logger);

  // Security defaults
  app.use(helmet());
  app.enableCors({
    origin: [config.corsOrigin],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-telegram-bot-api-secret-token'],
  });

  // Global prefix & URI versioning: /api/v1/...
  app.setGlobalPrefix(config.apiPrefix);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: config.apiVersion,
  });

  // Global exception filter
  app.useGlobalFilters(new GlobalExceptionFilter(logger));

  // Enable graceful shutdown hooks
  app.enableShutdownHooks();

  await app.listen(config.port);
  logger.log(
    `Postora API initialized and listening on port ${config.port} (prefix: /${config.apiPrefix}/v${config.apiVersion})`,
    'Bootstrap',
  );
}

void bootstrap();

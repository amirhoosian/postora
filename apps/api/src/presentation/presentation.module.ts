import { Module } from '@nestjs/common';
import { HealthController } from './controllers/health.controller';
import { TelegramWebhookController } from './controllers/telegram-webhook.controller';

@Module({
  controllers: [HealthController, TelegramWebhookController],
})
export class PresentationModule {}

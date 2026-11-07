import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { TelegramUpdatePayloadSchema, type TelegramUpdatePayload } from '@postora/contracts';
import { AppConfigService } from '../../config/app-config.service';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';
import { safeEqual } from '../../security/timing-safe';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';

@Controller('telegram')
export class TelegramWebhookController {
  constructor(
    private readonly config: AppConfigService,
    private readonly telegramService: TelegramBotService,
  ) {}

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Headers('x-telegram-bot-api-secret-token') secretToken: string | undefined,
    @Body(new ZodValidationPipe(TelegramUpdatePayloadSchema)) update: TelegramUpdatePayload,
  ): Promise<{ ok: boolean }> {
    const expectedSecret = this.config.telegram.webhookSecret;

    if (!expectedSecret || !safeEqual(secretToken, expectedSecret)) {
      throw new UnauthorizedException('Invalid Telegram secret token');
    }

    await this.telegramService.handleWebhookUpdate(update);
    return { ok: true };
  }
}

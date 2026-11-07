import { describe, expect, it, vi } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import type { TelegramUpdatePayload } from '@postora/contracts';
import { TelegramWebhookController } from '../src/presentation/controllers/telegram-webhook.controller';
import type { AppConfigService } from '../src/config/app-config.service';
import type { TelegramBotService } from '../src/infrastructure/telegram/telegram-bot.service';

const config = {
  telegram: { webhookSecret: 'correct-horse-battery-staple' },
} as unknown as AppConfigService;

const botService = {
  handleWebhookUpdate: vi.fn().mockResolvedValue(undefined),
} as unknown as TelegramBotService;

describe('TelegramWebhookController', () => {
  it('accepts a matching secret and delegates to the bot service', async () => {
    const controller = new TelegramWebhookController(config, botService);
    const update: TelegramUpdatePayload = { update_id: 1 };

    await expect(controller.handleWebhook('correct-horse-battery-staple', update)).resolves.toEqual(
      {
        ok: true,
      },
    );
    expect(botService.handleWebhookUpdate).toHaveBeenCalledWith(update);
  });

  it('rejects an invalid secret', async () => {
    const controller = new TelegramWebhookController(config, botService);

    await expect(controller.handleWebhook('wrong-secret', { update_id: 1 })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

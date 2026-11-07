import { describe, expect, it } from 'vitest';
import { validateEnvironment } from '../../src/config/env.schema';

const productionSecrets = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://postora:realpassword@db:5432/postora',
  TELEGRAM_BOT_TOKEN: '123456:real-bot-token-value',
  TELEGRAM_WEBHOOK_SECRET: 'a-very-long-production-webhook-secret-value',
  JWT_SECRET: 'a-very-long-production-jwt-secret-value',
};

describe('validateEnvironment', () => {
  it('rejects development fallback credentials in production', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://postora:postora_dev_secret@localhost:5432/postora_dev',
        TELEGRAM_BOT_TOKEN: 'dummy_token_for_foundation_setup',
        JWT_SECRET: 'development_jwt_secret_key_minimum_16_chars',
      }),
    ).toThrow(/production/i);
  });

  it('accepts real credentials in production polling mode', () => {
    expect(() =>
      validateEnvironment({ ...productionSecrets, TELEGRAM_BOT_MODE: 'polling' }),
    ).not.toThrow();
  });

  it('requires a webhook URL in webhook mode', () => {
    expect(() =>
      validateEnvironment({ ...productionSecrets, TELEGRAM_BOT_MODE: 'webhook' }),
    ).toThrow(/TELEGRAM_WEBHOOK_URL/);
  });

  it('accepts development defaults outside production', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'development' })).not.toThrow();
  });
});

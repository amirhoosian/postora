import { z } from 'zod';

const DEV_FALLBACK_MARKERS = [
  'dummy',
  'your_telegram_bot_token',
  'development_',
  'replace_with',
  'postora_dev_secret',
];

function containsFallbackMarker(value: string): boolean {
  const normalized = value.toLowerCase();
  return DEV_FALLBACK_MARKERS.some(marker => normalized.includes(marker));
}

export const EnvironmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(4000),
    API_PREFIX: z.string().default('api'),
    API_VERSION: z.string().default('1'),

    DATABASE_URL: z
      .string()
      .url()
      .default('postgresql://postora:postora_dev_secret@localhost:5432/postora_dev?schema=public'),
    REDIS_URL: z.string().url().default('redis://localhost:6379'),
    REDIS_QUEUE_URL: z.string().url().optional(),

    TELEGRAM_BOT_TOKEN: z.string().min(1).default('dummy_token_for_foundation_setup'),
    TELEGRAM_BOT_MODE: z.enum(['polling', 'webhook']).default('polling'),
    TELEGRAM_WEBHOOK_URL: z.string().url().optional(),
    TELEGRAM_WEBHOOK_SECRET: z.string().min(16).default('development_webhook_secret_key_12345'),

    CORS_ORIGIN: z.string().default('http://localhost:3000'),
    JWT_SECRET: z.string().min(16).default('development_jwt_secret_key_minimum_16_chars'),
  })
  .superRefine((env, ctx) => {
    const isProduction = env.NODE_ENV === 'production';
    const isWebhook = env.TELEGRAM_BOT_MODE === 'webhook';

    if (isWebhook && !env.TELEGRAM_WEBHOOK_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['TELEGRAM_WEBHOOK_URL'],
        message: 'TELEGRAM_WEBHOOK_URL is required when TELEGRAM_BOT_MODE is "webhook"',
      });
    }

    if (!isProduction) {
      return;
    }

    const productionSecrets: Array<[string, string]> = [
      ['DATABASE_URL', env.DATABASE_URL],
      ['TELEGRAM_BOT_TOKEN', env.TELEGRAM_BOT_TOKEN],
      ['JWT_SECRET', env.JWT_SECRET],
    ];

    if (isWebhook) {
      productionSecrets.push(['TELEGRAM_WEBHOOK_SECRET', env.TELEGRAM_WEBHOOK_SECRET]);
    }

    for (const [path, value] of productionSecrets) {
      if (containsFallbackMarker(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [path],
          message: `${path} must not use a development fallback value in production`,
        });
      }
    }
  });

export type Environment = z.infer<typeof EnvironmentSchema>;

export function validateEnvironment(config: Record<string, unknown>): Environment {
  const parsed = EnvironmentSchema.safeParse(config);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map(issue => `- ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Config validation failed:\n${issues}`);
  }

  return parsed.data;
}

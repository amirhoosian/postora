import { z } from 'zod';

export const TelegramModeSchema = z.enum(['polling', 'webhook']);
export type TelegramMode = z.infer<typeof TelegramModeSchema>;

export const TelegramWebhookHeadersSchema = z.object({
  'x-telegram-bot-api-secret-token': z.string().min(1).optional(),
});

export type TelegramWebhookHeaders = z.infer<typeof TelegramWebhookHeadersSchema>;

export const TelegramChatSchema = z
  .object({
    id: z.number().int(),
    type: z.string(),
  })
  .passthrough();

export const TelegramUserSchema = z
  .object({
    id: z.number().int(),
    is_bot: z.boolean(),
    username: z.string().optional(),
    first_name: z.string().optional(),
    last_name: z.string().optional(),
    language_code: z.string().optional(),
  })
  .passthrough();

export const TelegramMessageSchema = z
  .object({
    message_id: z.number().int(),
    chat: TelegramChatSchema,
    from: TelegramUserSchema.optional(),
    text: z.string().optional(),
    caption: z.string().optional(),
    has_protected_content: z.boolean().optional(),
  })
  .passthrough();

/**
 * Minimal runtime schema for the subset of a Telegram update that Postora
 * consumes. `passthrough()` preserves the remaining Telegram fields without
 * duplicating the complete Bot API schema.
 */
export const TelegramUpdatePayloadSchema = z
  .object({
    update_id: z.number().int(),
    message: TelegramMessageSchema.optional(),
  })
  .passthrough();

export type TelegramUpdatePayload = z.infer<typeof TelegramUpdatePayloadSchema>;

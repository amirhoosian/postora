import type { Context } from 'grammy';
import type { IncomingMessage, IncomingUpdate, IncomingCallbackQuery } from '../../domain/telegram/incoming-update';

interface TelegramChatInput {
  id: number;
  type: string;
}

interface TelegramUserInput {
  id: number;
  is_bot: boolean;
  username?: string;
  first_name?: string;
  last_name?: string;
  language_code?: string;
}

interface TelegramMessageInput {
  message_id: number;
  chat: TelegramChatInput;
  from?: TelegramUserInput;
  text?: string;
  caption?: string;
  has_protected_content?: boolean;
}

interface TelegramCallbackQueryInput {
  id: string;
  from?: TelegramUserInput;
  data?: string;
  message?: TelegramMessageInput;
}

interface TelegramUpdateInput {
  update_id: number;
  message?: TelegramMessageInput;
  callback_query?: TelegramCallbackQueryInput;
}

/**
 * Translates grammY {@link Context} / webhook payload values into
 * framework-independent {@link IncomingUpdate} contracts. The input type is
 * structural (no Zod passthrough index signatures) so both grammY's `Update`
 * and a Zod-validated {@link import('@postora/contracts').TelegramUpdatePayload}
 * are accepted.
 */
export class GrammyUpdateAdapter {
  fromContext(ctx: Context): IncomingUpdate {
    return this.toIncomingUpdate(ctx.update);
  }

  toIncomingUpdate(update: TelegramUpdateInput): IncomingUpdate {
    const message = update.message;

    if (message) {
      const incomingMessage: IncomingMessage = {
        messageId: message.message_id,
        chat: { id: message.chat.id, type: message.chat.type },
        from: message.from
          ? {
              id: message.from.id,
              isBot: message.from.is_bot,
              username: message.from.username,
              firstName: message.from.first_name,
              lastName: message.from.last_name,
              languageCode: message.from.language_code,
            }
          : undefined,
        text: message.text ?? message.caption,
        hasProtectedContent: Boolean(message.has_protected_content),
      };

      return { updateId: update.update_id, message: incomingMessage };
    }

    const cb = update.callback_query;
    if (cb) {
      const incomingCallback: IncomingCallbackQuery = {
        id: cb.id,
        from: cb.from
          ? {
              id: cb.from.id,
              isBot: cb.from.is_bot,
              username: cb.from.username,
              firstName: cb.from.first_name,
              lastName: cb.from.last_name,
              languageCode: cb.from.language_code,
            }
          : undefined,
        data: cb.data,
        message: cb.message
          ? {
              messageId: cb.message.message_id,
              chat: { id: cb.message.chat.id, type: cb.message.chat.type },
              from: cb.message.from
                ? {
                    id: cb.message.from.id,
                    isBot: cb.message.from.is_bot,
                    username: cb.message.from.username,
                    firstName: cb.message.from.first_name,
                    lastName: cb.message.from.last_name,
                    languageCode: cb.message.from.language_code,
                  }
                : undefined,
              text: cb.message.text ?? cb.message.caption,
              hasProtectedContent: Boolean(cb.message.has_protected_content),
            }
          : undefined,
      };
      return { updateId: update.update_id, callbackQuery: incomingCallback };
    }

    return { updateId: update.update_id };
  }
}

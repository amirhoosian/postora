import type { InlineKeyboard } from 'grammy';
import type { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';
import type { ComposeOptions, ComposedPost, PostBuilderSession } from './post-builder.types';
import { renderPostChunks } from './telegram-html.util';

/** Maps session flags to composer options. */
export function composeOptionsForSession(session: PostBuilderSession): ComposeOptions {
  return {
    category: session.category ?? 'general',
    tone: session.tone ?? 'professional',
    variant: session.variant,
    headlineIndex: session.headlineIndex,
    withCta: session.withCta,
    withHashtags: session.withHashtags,
    compact: session.compact,
  };
}

/**
 * Sends a composed post as one or more HTML messages. Chunks are split at
 * block boundaries so no HTML tag breaks; the keyboard rides on the last chunk.
 */
export async function sendComposedPost(
  botService: TelegramBotService,
  chatId: number,
  prefix: string,
  post: ComposedPost,
  replyMarkup: InlineKeyboard,
): Promise<void> {
  const chunks = renderPostChunks(post);
  for (let i = 0; i < chunks.length; i += 1) {
    const isLast = i === chunks.length - 1;
    await botService.sendMessage(chatId, `${i === 0 ? prefix : ''}${chunks[i]}`, {
      parse_mode: 'HTML',
      ...(isLast ? { reply_markup: replyMarkup } : {}),
    });
  }
}

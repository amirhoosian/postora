/**
 * Core contracts for the Post Builder feature.
 *
 * The builder is fully deterministic: it reorganizes user-supplied content and
 * never fabricates facts. These types are transport-agnostic so the composer
 * can later be backed by an optional AI provider without changing handlers.
 */

export const POST_CATEGORY_KEYS = [
  'news',
  'educational',
  'promotional',
  'product',
  'announcement',
  'general',
] as const;

export type PostCategoryKey = (typeof POST_CATEGORY_KEYS)[number];

export const WRITING_TONE_KEYS = ['professional', 'friendly', 'formal', 'marketing'] as const;

export type WritingToneKey = (typeof WRITING_TONE_KEYS)[number];

export type PostInputMode = 'raw' | 'brief';

/**
 * A logical block of the composed post. Blocks are rendered to Telegram HTML
 * and are also the unit used for safe message splitting.
 */
export interface PostBlock {
  /** Optional section heading rendered in bold. */
  heading?: string;
  /** Plain paragraphs, each rendered as its own block of text. */
  paragraphs?: string[];
  /** Bullet lines rendered with a leading bullet character. */
  bullets?: string[];
}

export interface ComposedPost {
  headline: string;
  blocks: PostBlock[];
  /** Optional closing call-to-action line. */
  closing?: string;
  hashtags: string[];
  /** Fully escaped, Telegram-compatible HTML (single message content). */
  html: string;
  /** Character length of the HTML payload. */
  length: number;
}

export interface ComposeOptions {
  category: PostCategoryKey;
  tone: WritingToneKey;
  /** Structural variant index used by "create another version". */
  variant: number;
  /** Headline variant index used by "improve headline". */
  headlineIndex: number;
  withCta: boolean;
  withHashtags: boolean;
  /** Compact rendering used by the "make shorter" refinement. */
  compact: boolean;
}

export type PostBuilderStep =
  | 'awaiting_mode'
  | 'awaiting_input'
  | 'awaiting_category'
  | 'awaiting_tone'
  | 'preview'
  | 'awaiting_detail'
  | 'awaiting_replace';

export interface PostBuilderSession {
  chatId: number;
  userId: number;
  step: PostBuilderStep;
  inputMode?: PostInputMode;
  /** Original user text, possibly extended via the "more detailed" action. */
  input?: string;
  category?: PostCategoryKey;
  tone?: WritingToneKey;
  headlineIndex: number;
  variant: number;
  withCta: boolean;
  withHashtags: boolean;
  compact: boolean;
  createdAt: number;
}

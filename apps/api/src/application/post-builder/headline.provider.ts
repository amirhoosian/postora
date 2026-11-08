import type { PostCategoryKey, PostInputMode } from './post-builder.types';
import { getCategory } from './post-categories';
import { splitSentences, truncateAtWord } from './persian-text.util';

const TOPIC_MAX_LENGTH = 60;
const TITLE_MAX_LENGTH = 70;

/**
 * Extracts the topic phrase (first sentence of the user's text) used to build
 * headline variants. The phrase is verbatim user content, only trimmed.
 */
export function deriveTopicPhrase(text: string): string {
  const firstSentence = splitSentences(text)[0] ?? text;
  const cleaned = firstSentence.replace(/[.،؛؟!…\s]+$/g, '').trim();
  return truncateAtWord(cleaned, TOPIC_MAX_LENGTH);
}

/**
 * Builds ordered headline variants for the given input. Every variant reuses
 * only words supplied by the user plus neutral structural framing. In raw mode
 * the user's own opening line leads; in brief mode the category framing leads.
 */
export function buildHeadlineVariants(
  text: string,
  category: PostCategoryKey,
  mode: PostInputMode,
): string[] {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const topic = deriveTopicPhrase(text);
  const definition = getCategory(category);
  const firstLine = lines[0] ?? '';
  const firstLineIsTitle =
    firstLine.length > 0 && firstLine.length <= TITLE_MAX_LENGTH && !/[.؟!…]$/.test(firstLine);
  const ownLine = firstLineIsTitle && firstLine !== topic ? firstLine : undefined;
  const prefixed = definition.headlinePrefix ? `${definition.headlinePrefix} ${topic}` : undefined;
  const extras: string[] = [];
  if (category === 'educational' || category === 'general') {
    extras.push(`هر آنچه باید درباره ${topic} بدانید`);
  }
  if (category === 'news') {
    extras.push(`${topic}؛ چه اتفاقی رخ داده است؟`);
  }

  const base: string[] = [];
  if (mode === 'brief') {
    if (prefixed) base.push(prefixed);
    base.push(topic);
    if (ownLine) base.push(ownLine);
  } else {
    if (ownLine) base.push(ownLine);
    base.push(topic);
    if (prefixed) base.push(prefixed);
  }
  return [...base, ...extras].filter((v) => v.length > 0);
}

/** Picks the headline for the given variant index, cycling safely. */
export function pickHeadline(variants: string[], index: number): string {
  if (variants.length === 0) return '';
  const safeIndex = ((index % variants.length) + variants.length) % variants.length;
  return variants[safeIndex];
}

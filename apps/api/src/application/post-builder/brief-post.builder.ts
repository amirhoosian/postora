import type { PostBlock, PostCategoryKey, WritingToneKey } from './post-builder.types';
import { getCategory } from './post-categories';
import { getTone } from './writing-tones';
import { hasLetters, normalizePersianText, splitSentences } from './persian-text.util';

export interface BriefBuildOptions {
  variant: number;
  /** Tone greeting shown in brief mode only. */
  opener?: string;
}

const FACT_MIN_LENGTH = 3;
const LONG_LINE_SPLIT_THRESHOLD = 120;

/**
 * Extracts the facts supplied by the user. Facts are verbatim fragments:
 * nothing is added, merged across sentences or paraphrased.
 */
export function extractFacts(input: string): string[] {
  const normalized = normalizePersianText(input);
  const fragments: string[] = [];
  for (const line of normalized.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.length === 0) continue;
    if (trimmed.length > LONG_LINE_SPLIT_THRESHOLD) {
      fragments.push(...splitSentences(trimmed));
    } else {
      fragments.push(trimmed);
    }
  }
  const seen = new Set<string>();
  const facts: string[] = [];
  for (const fragment of fragments) {
    const cleaned = fragment.replace(/^[-–—•*+]\s+/, '').trim();
    if (cleaned.length < FACT_MIN_LENGTH || !hasLetters(cleaned)) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    facts.push(cleaned);
  }
  return facts;
}

/**
 * Builds a structured post from the brief. The first fact becomes the
 * introduction, remaining facts become the body — either as bullets (variant 0)
 * or as short paragraphs (variant 1). No statistics, dates or claims are added.
 */
export function buildBriefPost(
  input: string,
  category: PostCategoryKey,
  tone: WritingToneKey,
  options: BriefBuildOptions,
): PostBlock[] {
  const facts = extractFacts(input);
  if (facts.length === 0) return [];

  const blocks: PostBlock[] = [];
  const opener = options.opener ?? getTone(tone).opener;
  if (opener) {
    blocks.push({ paragraphs: [opener] });
  }
  blocks.push({ paragraphs: [facts[0]] });

  const body = facts.slice(1);
  if (body.length > 0) {
    const heading = getCategory(category).briefHeading;
    if (body.length >= 2) {
      blocks.push(
        options.variant % 2 === 0
          ? { heading, bullets: body }
          : { heading, paragraphs: [...body] },
      );
    } else {
      blocks.push({ paragraphs: [body[0]] });
    }
  }
  return blocks;
}

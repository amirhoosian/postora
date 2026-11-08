import type { PostBlock } from './post-builder.types';
import { normalizePersianText, splitSentences } from './persian-text.util';

export interface RawBuildOptions {
  variant: number;
  /** Compact rendering: decorative headings are dropped, short paragraphs merged. */
  compact: boolean;
  /** Optional tone lead-in shown before bullet groups. */
  leadIn?: string;
}

const BULLET_PATTERN = /^[-–—•*+]\s+/;
const MARKDOWN_HEADING = /^#{1,6}\s+/;
const SHORT_HEADING_MAX = 60;
const SHORT_PARAGRAPH_MAX = 40;
const VARIANT_SENTENCES_PER_PARAGRAPH = 2;

interface Accumulator {
  heading?: string;
  paragraphLines: string[];
  bullets: string[];
}

function emptyAccumulator(): Accumulator {
  return { paragraphLines: [], bullets: [] };
}

/**
 * Removes repeated lines: consecutive duplicates always, and any exact
 * duplicate of a previously seen line (safe — identical sentences repeated
 * verbatim are noise, and no unique information is dropped).
 */
function dedupeLines(lines: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    if (line.length > 0 && seen.has(line)) continue;
    result.push(line);
    if (line.length > 0) seen.add(line);
  }
  return result;
}

function dedupeSentences(paragraph: string): string {
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const sentence of splitSentences(paragraph)) {
    const key = sentence.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(sentence);
  }
  return kept.join(' ');
}

function classify(line: string): { kind: 'bullet' | 'heading' | 'text'; content: string } {
  if (BULLET_PATTERN.test(line)) {
    return { kind: 'bullet', content: line.replace(BULLET_PATTERN, '').trim() };
  }
  if (MARKDOWN_HEADING.test(line)) {
    return { kind: 'heading', content: line.replace(MARKDOWN_HEADING, '').replace(/:$/, '').trim() };
  }
  if (line.endsWith(':') && line.length <= SHORT_HEADING_MAX) {
    return { kind: 'heading', content: line.slice(0, -1).trim() };
  }
  return { kind: 'text', content: line };
}

function flush(acc: Accumulator, blocks: PostBlock[], keepHeadings: boolean): void {
  const hasContent = acc.paragraphLines.length > 0 || acc.bullets.length > 0;
  if (!hasContent) {
    return;
  }
  const block: PostBlock = {};
  if (acc.heading && keepHeadings) block.heading = acc.heading;
  if (acc.paragraphLines.length > 0) block.paragraphs = [dedupeSentences(acc.paragraphLines.join(' '))];
  if (acc.bullets.length > 0) block.bullets = [...acc.bullets];
  blocks.push(block);
}

function splitLongParagraphs(blocks: PostBlock[]): PostBlock[] {
  const result: PostBlock[] = [];
  for (const block of blocks) {
    const paragraph = block.paragraphs?.[0];
    const sentences = paragraph ? splitSentences(paragraph) : [];
    if (sentences.length <= VARIANT_SENTENCES_PER_PARAGRAPH) {
      result.push(block);
      continue;
    }
    for (let i = 0; i < sentences.length; i += VARIANT_SENTENCES_PER_PARAGRAPH) {
      result.push({ ...block, paragraphs: [sentences.slice(i, i + VARIANT_SENTENCES_PER_PARAGRAPH).join(' ')] });
    }
  }
  return result;
}

function mergeShortParagraphs(blocks: PostBlock[]): PostBlock[] {
  const result: PostBlock[] = [];
  for (const block of blocks) {
    const paragraph = block.paragraphs?.[0];
    const previous = result[result.length - 1];
    const canMerge =
      paragraph !== undefined &&
      paragraph.length <= SHORT_PARAGRAPH_MAX &&
      previous !== undefined &&
      previous.paragraphs?.[0] !== undefined &&
      previous.bullets === undefined &&
      block.bullets === undefined &&
      block.heading === undefined &&
      previous.heading === undefined;
    if (canMerge) {
      previous.paragraphs = [`${previous.paragraphs![0]} ${paragraph}`];
      continue;
    }
    result.push(block);
  }
  return result;
}

function prependLeadIn(blocks: PostBlock[], leadIn?: string): PostBlock[] {
  if (!leadIn) return blocks;
  const index = blocks.findIndex((b) => (b.bullets?.length ?? 0) >= 2);
  if (index === -1) return blocks;
  const bulletBlock = blocks[index];
  const leadBlock: PostBlock = { paragraphs: [leadIn] };
  return [...blocks.slice(0, index), leadBlock, bulletBlock, ...blocks.slice(index + 1)];
}

/**
 * Organizes the user's raw text into post blocks. Only structural reorganization
 * is applied: paragraphs are grouped, bullets recognized, exact repetitions
 * removed and Persian typography normalized. No wording is rewritten.
 */
export function buildRawPost(input: string, options: RawBuildOptions): PostBlock[] {
  const normalized = normalizePersianText(input);
  const lines = dedupeLines(normalized.split('\n').map((l) => l.trim()));
  const blocks: PostBlock[] = [];
  let acc = emptyAccumulator();

  for (const line of lines) {
    if (line.length === 0) {
      flush(acc, blocks, !options.compact);
      acc = emptyAccumulator();
      continue;
    }
    const { kind, content } = classify(line);
    if (kind === 'heading') {
      flush(acc, blocks, !options.compact);
      acc = { ...emptyAccumulator(), heading: content.length > 0 ? content : undefined };
      continue;
    }
    if (kind === 'bullet') {
      if (acc.paragraphLines.length > 0) {
        flush(acc, blocks, !options.compact);
        acc = emptyAccumulator();
      }
      acc.bullets.push(content);
      continue;
    }
    acc.paragraphLines.push(content);
  }
  flush(acc, blocks, !options.compact);

  let result = options.compact ? mergeShortParagraphs(blocks) : blocks;
  if (!options.compact && options.variant % 2 === 1) {
    result = splitLongParagraphs(result);
  }
  if (!options.compact) {
    result = prependLeadIn(result, options.leadIn);
  }
  return result.filter(
    (b) => (b.paragraphs?.length ?? 0) > 0 || (b.bullets?.length ?? 0) > 0 || !!b.heading,
  );
}

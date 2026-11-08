import type { ComposedPost, PostBlock } from './post-builder.types';

/** Telegram hard limit for a single text message. */
export const TELEGRAM_MESSAGE_LIMIT = 4096;

/**
 * Safety margin kept below the hard limit so headings, keyboard payloads and
 * future renderings never push a chunk over the wire limit.
 */
export const TELEGRAM_CHUNK_TARGET = 3800;

/** Escapes the three entities Telegram HTML requires. */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const BULLET = '• ';

/** Rendered length of `text` after escaping. */
function escapedLength(text: string): number {
  let extra = 0;
  for (const ch of text) {
    if (ch === '&') extra += 4;
    else if (ch === '<' || ch === '>') extra += 3;
  }
  return text.length + extra;
}

/**
 * Splits raw user text into pieces whose escaped length stays below `target`.
 * Splitting happens at spaces; a pathological word without spaces is hard-sliced
 * (safe because escaping is applied after the split, never across pieces).
 */
export function splitForTelegram(text: string, target = TELEGRAM_CHUNK_TARGET): string[] {
  if (escapedLength(text) <= target) return [text];
  const pieces: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    if (escapedLength(word) > target) {
      if (current.length > 0) {
        pieces.push(current);
        current = '';
      }
      let rest = word;
      while (escapedLength(rest) > target) {
        const slice = rest.slice(0, Math.floor(target / 6));
        pieces.push(slice);
        rest = rest.slice(slice.length);
      }
      current = rest;
      continue;
    }
    const candidate = current.length === 0 ? word : `${current} ${word}`;
    if (escapedLength(candidate) > target && current.length > 0) {
      pieces.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current.length > 0) pieces.push(current);
  return pieces.filter((p) => p.length > 0);
}

function renderBlock(block: PostBlock, target: number): string[] {
  const parts: string[] = [];
  if (block.heading) parts.push(`<b>${escapeHtml(block.heading)}</b>`);
  for (const paragraph of block.paragraphs ?? []) {
    parts.push(...splitForTelegram(paragraph, target).map(escapeHtml));
  }
  if (block.bullets && block.bullets.length > 0) {
    parts.push(...renderBulletGroups(block.bullets, target));
  }
  return parts;
}

/** Renders bullets as newline-joined groups, each group below `target`. */
function renderBulletGroups(bullets: string[], target: number): string[] {
  const lines = bullets.flatMap((bullet) =>
    splitForTelegram(bullet, target - BULLET.length).map(
      (piece, index) => `${index === 0 ? BULLET : '  '}${escapeHtml(piece)}`,
    ),
  );
  const parts: string[] = [];
  let group: string[] = [];
  let size = 0;
  for (const line of lines) {
    if (size > 0 && size + line.length + 1 > target) {
      parts.push(group.join('\n'));
      group = [];
      size = 0;
    }
    group.push(line);
    size += line.length + 1;
  }
  if (group.length > 0) parts.push(group.join('\n'));
  return parts;
}

/**
 * Splits a composed post into message-sized HTML chunks. Splitting happens
 * only between whole blocks (or inside an oversized block at word boundaries),
 * so no HTML tag or entity is ever broken.
 */
export function renderPostChunks(post: ComposedPost, chunkTarget = TELEGRAM_CHUNK_TARGET): string[] {
  const opening = `<b>${escapeHtml(post.headline)}</b>`;
  const blockParts = post.blocks.flatMap((block) => renderBlock(block, chunkTarget));
  if (post.closing) blockParts.push(`<i>${escapeHtml(post.closing)}</i>`);
  if (post.hashtags.length > 0) blockParts.push(escapeHtml(post.hashtags.join(' ')));

  const chunks: string[] = [];
  let current: string[] = [opening];
  let size = opening.length;

  const flush = (): void => {
    if (current.length > 0) chunks.push(current.join('\n\n'));
    current = [];
    size = 0;
  };

  for (const part of blockParts) {
    if (size > 0 && size + part.length + 2 > chunkTarget) {
      flush();
    }
    current.push(part);
    size += part.length + 2;
  }
  flush();
  return chunks.length > 0 ? chunks : [opening];
}

/** Total rendered length across all chunks (for user-facing length checks). */
export function totalRenderedLength(post: ComposedPost): number {
  return renderPostChunks(post).reduce((sum, chunk) => sum + chunk.length, 0);
}

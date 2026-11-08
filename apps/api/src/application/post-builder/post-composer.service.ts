import { Injectable } from '@nestjs/common';
import type { ComposeOptions, ComposedPost, PostCategoryKey, PostInputMode } from './post-builder.types';
import { getCategory } from './post-categories';
import { getTone } from './writing-tones';
import { buildRawPost } from './raw-post.builder';
import { buildBriefPost } from './brief-post.builder';
import { buildHeadlineVariants, pickHeadline } from './headline.provider';
import { extractKeywords, hasLetters, normalizePersianText, toHashtag } from './persian-text.util';
import { renderPostChunks } from './telegram-html.util';

const MIN_INPUT_LENGTH = 3;
const MAX_HASHTAGS = 5;

/**
 * Deterministic post composition engine. Combines the raw-text and brief
 * builders with tone/category framing and renders Telegram-safe HTML.
 * It never calls external services, so an optional AI provider can later be
 * layered in front of or beside this service without changing handlers.
 */
@Injectable()
export class PostComposerService {
  /**
   * Composes a post from the user's input. Returns null when the input has no
   * usable textual content (empty, punctuation-only or too short).
   */
  compose(input: string, mode: PostInputMode, options: ComposeOptions): ComposedPost | null {
    const normalized = normalizePersianText(input);
    if (normalized.length < MIN_INPUT_LENGTH || !hasLetters(normalized)) {
      return null;
    }

    const tone = getTone(options.tone);
    const blocks =
      mode === 'raw'
        ? buildRawPost(normalized, { variant: options.variant, compact: options.compact, leadIn: tone.leadIn })
        : buildBriefPost(normalized, options.category, options.tone, {
            variant: options.variant,
            opener: tone.opener,
          });

    const variants = buildHeadlineVariants(normalized, options.category, mode);
    if (blocks.length === 0 || variants.length === 0) {
      return null;
    }

    const headline = pickHeadline(variants, options.headlineIndex);
    const closing = options.withCta ? tone.cta : undefined;
    const hashtags = options.withHashtags ? this.buildHashtags(normalized, options.category) : [];
    const post: ComposedPost = {
      headline,
      blocks,
      closing,
      hashtags,
      html: '',
      length: 0,
    };
    const chunks = renderPostChunks(post);
    post.html = chunks.join('\n\n');
    post.length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    return post;
  }

  /**
   * Derives hashtags from the user's own words plus the category tag. No
   * hashtag references a fact that is absent from the input.
   */
  buildHashtags(input: string, category: PostCategoryKey): string[] {
    const tags: string[] = [];
    const addTag = (candidate: string): void => {
      const tag = toHashtag(candidate);
      if (tag.length > 1 && !tags.includes(tag) && tags.length < MAX_HASHTAGS) {
        tags.push(tag);
      }
    };
    addTag(getCategory(category).defaultTag);
    for (const keyword of extractKeywords(input, MAX_HASHTAGS)) {
      addTag(keyword);
    }
    return tags;
  }
}

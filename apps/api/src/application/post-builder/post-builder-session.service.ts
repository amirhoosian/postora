import { Injectable } from '@nestjs/common';
import type { PostBuilderSession } from './post-builder.types';

const SESSION_TTL_MS = 30 * 60 * 1000;

/**
 * In-memory, per-chat store for active Post Builder conversations. Follows the
 * same pattern as DraftStateService: acceptable for the MVP, data is lost when
 * the process restarts. Sessions are isolated per chat and per user, so users
 * cannot interfere with each other's drafts.
 */
@Injectable()
export class PostBuilderSessionService {
  private readonly sessions = new Map<number, PostBuilderSession>();

  /** Returns the active session for the chat, or undefined if expired/absent. */
  get(chatId: number): PostBuilderSession | undefined {
    const session = this.sessions.get(chatId);
    if (!session) return undefined;
    if (Date.now() - session.createdAt > SESSION_TTL_MS) {
      this.sessions.delete(chatId);
      return undefined;
    }
    return session;
  }

  set(session: PostBuilderSession): void {
    this.sessions.set(session.chatId, session);
  }

  /** Cancels and removes the session. Returns true when a session existed. */
  cancel(chatId: number): boolean {
    return this.sessions.delete(chatId);
  }
}

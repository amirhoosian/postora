import { Injectable } from '@nestjs/common';

/**
 * In‑memory storage for a user's current draft.
 * Used by the FormatHandler to store the raw and formatted text, and by the CallbackHandler
 * to retrieve it for edit and regenerate actions.
 * This is acceptable for the MVP – data is lost when the process restarts.
 */
@Injectable()
export class DraftStateService {
  /** Map key is Telegram chat id */
  private readonly drafts = new Map<number, { raw: string; formatted: string }>();

  save(chatId: number, raw: string, formatted: string): void {
    this.drafts.set(chatId, { raw, formatted });
  }

  get(chatId: number): { raw: string; formatted: string } | undefined {
    return this.drafts.get(chatId);
  }

  clear(chatId: number): void {
    this.drafts.delete(chatId);
  }
}

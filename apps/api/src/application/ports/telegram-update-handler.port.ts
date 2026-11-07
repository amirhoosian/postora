import type { IncomingUpdate } from '../../domain/telegram/incoming-update';

/**
 * A framework-independent handler for incoming updates. Infrastructure adapters
 * translate transport payloads into {@link IncomingUpdate} and hand them to
 * handlers through this port.
 */
export interface TelegramUpdateHandler {
  canHandle(update: IncomingUpdate): boolean | Promise<boolean>;
  handle(update: IncomingUpdate): Promise<void>;
}

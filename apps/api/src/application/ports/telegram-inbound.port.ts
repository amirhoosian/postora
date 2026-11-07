import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import type { TelegramUpdateHandler } from './telegram-update-handler.port';

/**
 * Inbound boundary for Telegram updates. The grammY-backed infrastructure
 * service implements this port; presentation and application code depend on
 * the port rather than on grammY.
 */
export interface TelegramInboundPort {
  registerHandler(handler: TelegramUpdateHandler): void;
  handleUpdate(update: IncomingUpdate): Promise<void>;
}

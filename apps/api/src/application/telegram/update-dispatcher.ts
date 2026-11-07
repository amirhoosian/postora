import type { IncomingUpdate } from '../../domain/telegram/incoming-update';
import type { TelegramUpdateHandler } from '../ports/telegram-update-handler.port';

/**
 * Routes an incoming update to the first registered handler that can process
 * it. Pure application logic: depends only on the handler port.
 */
export class UpdateDispatcher {
  private readonly handlers: TelegramUpdateHandler[] = [];

  register(handler: TelegramUpdateHandler): void {
    this.handlers.push(handler);
  }

  async dispatch(update: IncomingUpdate): Promise<void> {
    for (const handler of this.handlers) {
      if (await handler.canHandle(update)) {
        await handler.handle(update);
        return;
      }
    }
  }
}

import { describe, expect, it, vi } from 'vitest';
import { UpdateDispatcher } from '../../src/application/telegram/update-dispatcher';
import type { IncomingUpdate } from '../../src/domain/telegram/incoming-update';
import type { TelegramUpdateHandler } from '../../src/application/ports/telegram-update-handler.port';

const update: IncomingUpdate = {
  updateId: 1,
  message: { messageId: 10, chat: { id: 99, type: 'private' }, hasProtectedContent: false },
};

describe('UpdateDispatcher', () => {
  it('dispatches to the first handler that can handle the update', async () => {
    const firstHandle = vi.fn().mockResolvedValue(undefined);
    const secondHandle = vi.fn().mockResolvedValue(undefined);

    const first: TelegramUpdateHandler = { canHandle: () => false, handle: firstHandle };
    const second: TelegramUpdateHandler = { canHandle: () => true, handle: secondHandle };

    const dispatcher = new UpdateDispatcher();
    dispatcher.register(first);
    dispatcher.register(second);

    await dispatcher.dispatch(update);

    expect(firstHandle).not.toHaveBeenCalled();
    expect(secondHandle).toHaveBeenCalledWith(update);
  });

  it('does nothing when no handler matches', async () => {
    const handler: TelegramUpdateHandler = { canHandle: () => false, handle: vi.fn() };

    const dispatcher = new UpdateDispatcher();
    dispatcher.register(handler);

    await expect(dispatcher.dispatch(update)).resolves.toBeUndefined();
    expect(handler.handle).not.toHaveBeenCalled();
  });
});

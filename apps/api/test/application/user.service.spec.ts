import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { UserService } from '../../src/application/telegram/user.service';
import type { IncomingUpdate } from '../../src/domain/telegram/incoming-update';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeUpdate(overrides: Partial<{
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  languageCode: string;
}> = {}): IncomingUpdate {
  return {
    updateId: 1,
    message: {
      messageId: 1,
      chat: { id: 100, type: 'private' },
      hasProtectedContent: false,
      from: {
        id: overrides.id ?? 42,
        isBot: false,
        username: overrides.username ?? 'testuser',
        firstName: overrides.firstName ?? 'Test',
        lastName: overrides.lastName ?? 'User',
        languageCode: overrides.languageCode ?? 'fa',
      },
    },
  };
}

function makePrismaUser(partial: Record<string, unknown> = {}) {
  return {
    id: 'uuid-1',
    telegramId: '42',
    username: 'testuser',
    firstName: 'Test',
    lastName: 'User',
    languageCode: 'fa',
    role: 'USER',
    status: 'ACTIVE',
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-01T00:00:00Z'),
    subscriptions: [],
    ...partial,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('UserService', () => {
  let prisma: {
    user: {
      upsert: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
  };
  let service: UserService;

  beforeEach(() => {
    prisma = {
      user: {
        upsert: vi.fn(),
        findUnique: vi.fn(),
      },
    };
    service = new UserService(prisma as never);
  });

  // ---- findOrCreateFromUpdate ----

  it('creates a new user on first /start', async () => {
    const user = makePrismaUser();
    prisma.user.upsert.mockResolvedValue(user);

    const result = await service.findOrCreateFromUpdate(makeUpdate());

    expect(prisma.user.upsert).toHaveBeenCalledOnce();
    const call = prisma.user.upsert.mock.calls[0][0];
    expect(call.where).toEqual({ telegramId: '42' });
    expect(call.create).toMatchObject({ telegramId: '42', firstName: 'Test', lastName: 'User', languageCode: 'fa' });
    expect(result).toBe(user);
  });

  it('is idempotent — repeated calls upsert the same record', async () => {
    const user = makePrismaUser();
    prisma.user.upsert.mockResolvedValue(user);

    await service.findOrCreateFromUpdate(makeUpdate());
    await service.findOrCreateFromUpdate(makeUpdate());

    expect(prisma.user.upsert).toHaveBeenCalledTimes(2);
    // Both calls target the same telegramId
    expect(prisma.user.upsert.mock.calls[0][0].where).toEqual({ telegramId: '42' });
    expect(prisma.user.upsert.mock.calls[1][0].where).toEqual({ telegramId: '42' });
  });

  it('updates existing user profile fields on subsequent /start', async () => {
    const user = makePrismaUser({ firstName: 'NewName' });
    prisma.user.upsert.mockResolvedValue(user);

    await service.findOrCreateFromUpdate(makeUpdate({ firstName: 'NewName' }));

    const call = prisma.user.upsert.mock.calls[0][0];
    expect(call.update).toMatchObject({ firstName: 'NewName' });
  });

  it('handles missing optional profile fields (username, lastName)', async () => {
    const user = makePrismaUser({ username: undefined, lastName: undefined });
    prisma.user.upsert.mockResolvedValue(user);

    const update = makeUpdate({ username: undefined, lastName: undefined });
    // remove optional fields from from
    delete (update.message!.from as unknown as Record<string, unknown>)['username'];
    delete (update.message!.from as unknown as Record<string, unknown>)['lastName'];

    await expect(service.findOrCreateFromUpdate(update)).resolves.toBe(user);
    const call = prisma.user.upsert.mock.calls[0][0];
    expect(call.create.username).toBeUndefined();
    expect(call.create.lastName).toBeUndefined();
  });

  it('defaults languageCode to "fa" when not provided', async () => {
    const user = makePrismaUser({ languageCode: 'fa' });
    prisma.user.upsert.mockResolvedValue(user);

    const update = makeUpdate({ languageCode: undefined });
    delete (update.message!.from as unknown as Record<string, unknown>)['languageCode'];

    await service.findOrCreateFromUpdate(update);

    const call = prisma.user.upsert.mock.calls[0][0];
    expect(call.create.languageCode).toBe('fa');
    expect(call.update.languageCode).toBe('fa');
  });

  it('throws BadRequestException when Telegram user ID is missing', async () => {
    const update: IncomingUpdate = {
      updateId: 1,
      message: {
        messageId: 1,
        chat: { id: 100, type: 'private' },
        hasProtectedContent: false,
        // from is undefined
      },
    };

    await expect(service.findOrCreateFromUpdate(update)).rejects.toThrow(BadRequestException);
  });

  // ---- getAccountSummary ----

  it('returns a summary string for a free user (no subscriptions)', async () => {
    prisma.user.findUnique.mockResolvedValue(makePrismaUser({ subscriptions: [] }));

    const summary = await service.getAccountSummary('42');

    expect(summary).toContain('42');
    expect(summary).toContain('بدون اشتراک');
  });

  it('returns a summary with plan name for a premium user', async () => {
    const premiumUser = makePrismaUser({
      subscriptions: [
        {
          id: 'sub-1',
          status: 'ACTIVE',
          endsAt: new Date(Date.now() + 86_400_000), // tomorrow
          plan: { name: 'Premium ماهانه', tier: 'PREMIUM' },
        },
      ],
    });
    prisma.user.findUnique.mockResolvedValue(premiumUser);

    const summary = await service.getAccountSummary('42');

    expect(summary).toContain('Premium ماهانه');
  });

  it('returns "کاربری یافت نشد" when user does not exist', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    const summary = await service.getAccountSummary('999');

    expect(summary).toBe('کاربری یافت نشد.');
  });

  // ---- getValidSubscription ----

  it('returns null when there are no subscriptions', () => {
    const user = makePrismaUser({ subscriptions: [] }) as never;
    expect(service.getValidSubscription(user)).toBeNull();
  });

  it('returns null for an EXPIRED subscription status', () => {
    const user = makePrismaUser({
      subscriptions: [{ id: 's1', status: 'EXPIRED', endsAt: null, plan: {} }],
    }) as never;
    expect(service.getValidSubscription(user)).toBeNull();
  });

  it('returns null when endsAt is in the past', () => {
    const user = makePrismaUser({
      subscriptions: [
        {
          id: 's1',
          status: 'ACTIVE',
          endsAt: new Date(Date.now() - 1000), // past
          plan: {},
        },
      ],
    }) as never;
    expect(service.getValidSubscription(user)).toBeNull();
  });

  it('returns the subscription when active and endsAt is in the future', () => {
    const sub = { id: 's1', status: 'ACTIVE', endsAt: new Date(Date.now() + 86_400_000), plan: {} };
    const user = makePrismaUser({ subscriptions: [sub] }) as never;
    expect(service.getValidSubscription(user)).toBe(sub);
  });

  it('returns the subscription when active and endsAt is null (no expiry)', () => {
    const sub = { id: 's1', status: 'ACTIVE', endsAt: null, plan: {} };
    const user = makePrismaUser({ subscriptions: [sub] }) as never;
    expect(service.getValidSubscription(user)).toBe(sub);
  });
});

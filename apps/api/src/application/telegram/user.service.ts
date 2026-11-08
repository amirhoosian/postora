import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { User, Subscription, Plan } from '@prisma/client';
import { IncomingUpdate } from '../../domain/telegram/incoming-update';

/**
 * Service responsible for user lookup/creation and basic account queries.
 * All operations use Prisma and are safe for concurrent calls.
 */
@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find an existing user by Telegram ID or create a new one atomically.
   * Returns the user together with active subscriptions (including the plan).
   */
  async findOrCreateFromUpdate(
    update: IncomingUpdate,
  ): Promise<User & { subscriptions: (Subscription & { plan: Plan })[] }> {
    const tgUser = update.message?.from;
    if (!tgUser?.id) {
      throw new BadRequestException('Telegram user ID missing from update');
    }
    const telegramId = tgUser.id.toString();

    // Prisma upsert guarantees a single row even under concurrent calls.
    const user = await this.prisma.user.upsert({
      where: { telegramId },
      update: {
        username: tgUser.username,
        firstName: tgUser.firstName,
        lastName: tgUser.lastName,
        languageCode: tgUser.languageCode ?? 'fa',
      },
      create: {
        telegramId,
        username: tgUser.username,
        firstName: tgUser.firstName,
        lastName: tgUser.lastName,
        languageCode: tgUser.languageCode ?? 'fa',
      },
      include: { subscriptions: { include: { plan: true } } },
    });
    return user;
  }

  /**
   * Return a short account summary for a given Telegram ID.
   */
  async getAccountSummary(telegramId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { telegramId },
      include: {
        subscriptions: {
          where: { status: 'ACTIVE' },
          include: { plan: true },
        },
      },
    });
    if (!user) {
      return 'کاربری یافت نشد.';
    }
    const activeSub = user.subscriptions[0];
    const planName = activeSub?.plan?.name ?? 'بدون اشتراک';
    const status = user.status;
    const created = user.createdAt.toISOString().split('T')[0];
    return (
      `📊 حساب کاربری\n\n` +
      `🆔 شناسه تلگرام: ${telegramId}\n` +
      `👤 نام کاربری: @${user.username ?? '---'}\n` +
      `🗂️ نام: ${user.firstName ?? ''} ${user.lastName ?? ''}\n` +
      `📅 تاریخ ثبت: ${created}\n` +
      `🔹 وضعیت: ${status}\n` +
      `💎 اشتراک: ${planName}`
    );
  }

  /**
   * Return the first active, non‑expired subscription (if any).
   */
  getValidSubscription(user: User & { subscriptions: (Subscription & { plan: Plan })[] }) {
    const now = new Date();
    const sub = user.subscriptions.find((s) => {
      if (s.status !== 'ACTIVE') return false;
      if (s.endsAt && new Date(s.endsAt) < now) return false;
      return true;
    });
    return sub ?? null;
  }
}

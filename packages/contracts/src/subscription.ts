import { z } from 'zod';

export const PlanTierSchema = z.enum(['FREE', 'PREMIUM', 'ENTERPRISE']);
export type PlanTier = z.infer<typeof PlanTierSchema>;

export const SubscriptionStatusSchema = z.enum(['ACTIVE', 'EXPIRED', 'CANCELED', 'PAST_DUE']);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const SubscriptionSummarySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  planTier: PlanTierSchema,
  status: SubscriptionStatusSchema,
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().nullable(),
});

export type SubscriptionSummary = z.infer<typeof SubscriptionSummarySchema>;

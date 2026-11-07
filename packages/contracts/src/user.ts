import { z } from 'zod';

export const UserRoleSchema = z.enum(['USER', 'ADMIN', 'SUPER_ADMIN']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const UserStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'BLOCKED']);
export type UserStatus = z.infer<typeof UserStatusSchema>;

export const UserSummarySchema = z.object({
  id: z.string().uuid(),
  telegramId: z.string(),
  username: z.string().nullable().optional(),
  firstName: z.string().nullable().optional(),
  lastName: z.string().nullable().optional(),
  languageCode: z.string().default('fa'),
  role: UserRoleSchema,
  status: UserStatusSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type UserSummary = z.infer<typeof UserSummarySchema>;

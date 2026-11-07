import { z } from 'zod';

export const PaymentStatusSchema = z.enum(['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED']);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const PaymentProviderSchema = z.enum([
  'ZARINPAL',
  'NOWPAYMENTS',
  'TELEGRAM_STARS',
  'MANUAL',
]);
export type PaymentProvider = z.infer<typeof PaymentProviderSchema>;

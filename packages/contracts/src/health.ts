import { z } from 'zod';

export const ServiceStatusSchema = z.enum(['up', 'down', 'degraded']);
export type ServiceStatus = z.infer<typeof ServiceStatusSchema>;

export const HealthCheckDetailsSchema = z.object({
  database: ServiceStatusSchema,
  redis: ServiceStatusSchema,
});

export type HealthCheckDetails = z.infer<typeof HealthCheckDetailsSchema>;

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'error']),
  timestamp: z.string().datetime(),
  service: z.string(),
  version: z.string(),
  uptime: z.number().nonnegative(),
  details: HealthCheckDetailsSchema.optional(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

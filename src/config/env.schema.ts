import { z } from 'zod';

const emptyToUndefined = (value: unknown): unknown =>
  value === '' || value === undefined ? undefined : value;

const positiveInt = (fallback: number) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(fallback),
  );

const optionalBoolean = z
  .preprocess(emptyToUndefined, z.enum(['true', 'false']))
  .optional()
  .transform((value) => (value === undefined ? undefined : value === 'true'));

const timeZoneSchema = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .min(1)
    .default('Asia/Kuala_Lumpur')
    .refine((timeZone) => {
      try {
        Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
        return true;
      } catch {
        return false;
      }
    }, 'Invalid IANA time zone'),
);

export const envSchema = z.object({
  PORT: positiveInt(3000),
  DATABASE_URL: z.string().min(1),
  DATABASE_SSL: optionalBoolean,
  REDIS_URL: z.string().min(1),
  SERPAPI_API_KEY: z.string().min(1),
  API_KEY: z.string().min(1),
  MAX_SEARCHES_PER_RUN: positiveInt(100),
  SEARCH_WORKER_CONCURRENCY: positiveInt(3),
  SERPAPI_LIMITER_MAX: positiveInt(5),
  SERPAPI_LIMITER_DURATION_MS: positiveInt(10_000),
  SERPAPI_TIMEOUT_MS: positiveInt(30_000),
  SEARCH_TIMEZONE: timeZoneSchema,
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment: ${message}`);
  }
  return parsed.data;
}

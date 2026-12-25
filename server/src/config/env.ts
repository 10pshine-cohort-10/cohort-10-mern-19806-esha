import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters')
    .refine((s) => !/replace_me|your_secret|changeme/i.test(s), 'JWT_SECRET is still the example value. Generate a real one'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  TRUST_PROXY: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const source = { ...process.env };
  if (source.NODE_ENV === 'test') {
    // Tests empty their database, so they must never run against the app database.
    if (!source.TEST_DATABASE_URL) {
      throw new Error('TEST_DATABASE_URL is required to run the tests (use a separate, empty database)');
    }
    if (source.TEST_DATABASE_URL === source.DATABASE_URL) {
      throw new Error('TEST_DATABASE_URL must be different from DATABASE_URL');
    }
    source.DATABASE_URL = source.TEST_DATABASE_URL;
  }
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n  ');
    throw new Error(`Invalid environment configuration:\n  ${problems}`);
  }
  return parsed.data;
}

export const env = loadEnv();
export const isProduction = env.NODE_ENV === 'production';

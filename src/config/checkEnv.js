import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  PORT: z.string().transform(Number),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  AI_SERVICES_URL: z.string(),
  AI_SERVICES_TIMEOUT: z.string().transform(Number),
  MICROSOFT_GRAPH_CLIENT_ID: z.string(),
  MICROSOFT_GRAPH_CLIENT_SECRET: z.string(),
  MICROSOFT_GRAPH_TENANT_ID: z.string(),
});

// Parse and validate
const env = envSchema.safeParse(process.env);

if (!env.success) {
  console.error('Invalid environment variables:', env.error.format());
  process.exit(1); // Exit if validation fails
}

export const ENV = env.data;

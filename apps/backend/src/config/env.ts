import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  DEFAULT_EXECUTOR_MODE: z.enum(["local_cli", "api"]).default("local_cli"),
  LOCAL_CLI_EXECUTOR_BIN: z.string().optional(),
  LOCAL_CLI_EXECUTOR_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  API_EXECUTOR_URL: z.string().url().optional()
});

export const env = envSchema.parse(process.env);

import { z } from "zod";

/**
 * Strict runtime validation for all environment variables.
 * The process fails fast at boot if any required secret is missing or malformed,
 * rather than failing later (and less safely) deep inside a request handler.
 */
const envSchema = z.object({
  // --- Core app ---
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXTAUTH_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string().min(32, "NEXTAUTH_SECRET must be at least 32 characters"),

  // --- Database ---
  DATABASE_URL: z.string().url(),

  // --- Token encryption (AES-256-GCM requires a 32-byte key) ---
  TOKEN_ENCRYPTION_KEY: z
    .string()
    .length(64, "TOKEN_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)")
    .regex(/^[0-9a-fA-F]+$/, "TOKEN_ENCRYPTION_KEY must be hex-encoded"),

  // --- Plaid ---
  PLAID_CLIENT_ID: z.string().min(1),
  PLAID_SECRET: z.string().min(1),
  PLAID_ENV: z.enum(["sandbox", "development", "production"]).default("sandbox"),

  // --- Rate limiting (Upstash Redis) ---
  // Set DISABLE_RATE_LIMIT=true in local dev to skip these
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  DISABLE_RATE_LIMIT: z.string().optional(),

  // --- Agentic email workflow (optional — dashboard works without this) ---
  QSTASH_CURRENT_SIGNING_KEY: z.string().min(1).optional(),
  QSTASH_NEXT_SIGNING_KEY: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM_ADDRESS: z.string().email().optional(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const formatted = parsed.error.flatten().fieldErrors;
    console.error("Invalid environment variables:", formatted);
    throw new Error(
      "Invalid environment variables. Check the server logs for details."
    );
  }

  return parsed.data;
}

export const env = loadEnv();

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";
import { env } from "@/env";

const redis = new Redis({
  url: env.UPSTASH_REDIS_REST_URL,
  token: env.UPSTASH_REDIS_REST_TOKEN,
});

/**
 * General-purpose API rate limiter: 30 requests / minute per identifier.
 * Used for most authenticated read endpoints (accounts, transactions).
 */
export const apiRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  prefix: "ratelimit:api",
  analytics: true,
});

/**
 * Strict limiter for authentication-sensitive endpoints (login, MFA verify,
 * Plaid link token / token exchange) to mitigate brute-force and credential
 * stuffing attacks: 5 requests / minute per identifier.
 */
export const authRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 m"),
  prefix: "ratelimit:auth",
  analytics: true,
});

/**
 * Resolves a stable identifier for rate limiting: prefer an authenticated
 * user id, fall back to the client IP address.
 */
export function getClientIdentifier(request: Request, userId?: string | null): string {
  if (userId) return `user:${userId}`;

  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() ?? "unknown";
  return `ip:${ip}`;
}

/**
 * Applies a Ratelimit instance to the given identifier and returns a
 * 429 response if the limit has been exceeded, or null if the request
 * may proceed.
 */
export async function enforceRateLimit(
  limiter: Ratelimit,
  identifier: string
): Promise<NextResponse | null> {
  if (process.env.DISABLE_RATE_LIMIT === "true") return null;
  const { success, limit, remaining, reset } = await limiter.limit(identifier);

  if (!success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": limit.toString(),
          "X-RateLimit-Remaining": remaining.toString(),
          "X-RateLimit-Reset": reset.toString(),
          "Retry-After": Math.max(0, Math.ceil((reset - Date.now()) / 1000)).toString(),
        },
      }
    );
  }

  return null;
}

import { NextResponse } from "next/server";

// Rate limiting is skipped entirely when DISABLE_RATE_LIMIT=true
// or when Upstash credentials are not configured (local dev).
const SKIP =
  process.env.DISABLE_RATE_LIMIT === "true" ||
  !process.env.UPSTASH_REDIS_REST_URL ||
  !process.env.UPSTASH_REDIS_REST_TOKEN;

// Lazy-initialise so the Redis client is never constructed when skipping.
let _apiLimiter: import("@upstash/ratelimit").Ratelimit | null = null;
let _authLimiter: import("@upstash/ratelimit").Ratelimit | null = null;

async function getLimiters() {
  if (SKIP) return { apiRateLimiter: null, authRateLimiter: null };
  if (_apiLimiter && _authLimiter) return { apiRateLimiter: _apiLimiter, authRateLimiter: _authLimiter };

  const { Ratelimit } = await import("@upstash/ratelimit");
  const { Redis } = await import("@upstash/redis");
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  });
  _apiLimiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(30, "1 m"), prefix: "ratelimit:api", analytics: true });
  _authLimiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(5, "1 m"), prefix: "ratelimit:auth", analytics: true });
  return { apiRateLimiter: _apiLimiter, authRateLimiter: _authLimiter };
}

export const apiRateLimiter = null as unknown as import("@upstash/ratelimit").Ratelimit;
export const authRateLimiter = null as unknown as import("@upstash/ratelimit").Ratelimit;

export function getClientIdentifier(request: Request, userId?: string | null): string {
  if (userId) return `user:${userId}`;
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() ?? "unknown";
  return `ip:${ip}`;
}

export async function enforceRateLimit(
  _limiterIgnored: unknown,
  identifier: string,
  kind: "api" | "auth" = "api",
): Promise<NextResponse | null> {
  if (SKIP) return null;

  const { apiRateLimiter, authRateLimiter } = await getLimiters();
  const limiter = kind === "auth" ? authRateLimiter : apiRateLimiter;
  if (!limiter) return null;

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
      },
    );
  }
  return null;
}

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { CountryCode, Products } from "plaid";

import { authOptions } from "@/lib/auth";
import { plaidClient } from "@/lib/plaid";
import { apiRateLimiter, enforceRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { env } from "@/env";

/**
 * Creates a Plaid Link token used by the frontend to launch the
 * Plaid Link OAuth flow. Only requests read-only `transactions` access —
 * this app never requests `auth`, `transfer`, or `payment_initiation` products.
 */
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(
    apiRateLimiter,
    getClientIdentifier(request, session.user.id)
  );
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: session.user.id },
      client_name: "BankView Dashboard",
      products: [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: "en",
      webhook: `${env.NEXTAUTH_URL}/api/plaid/webhook`,
    });

    return NextResponse.json({ linkToken: response.data.link_token });
  } catch (error) {
    console.error("Failed to create Plaid link token", error);
    return NextResponse.json(
      { error: "Unable to initialize bank connection. Please try again." },
      { status: 502 }
    );
  }
}

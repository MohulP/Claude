import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { CountryCode } from "plaid";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { encryptSecret } from "@/lib/encryption";
import { authRateLimiter, enforceRateLimit, getClientIdentifier } from "@/lib/rate-limit";

const exchangeRequestSchema = z.object({
  publicToken: z.string().min(1),
});

/**
 * Exchanges a Plaid Link `public_token` for a permanent `access_token`,
 * encrypts it with AES-256-GCM, and stores it as a PlaidItem. The raw
 * access token is never persisted or logged in plaintext.
 */
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Strict limiter: exchanging tokens is a sensitive, infrequent operation.
  const rateLimitResponse = await enforceRateLimit(
    authRateLimiter,
    getClientIdentifier(request, session.user.id)
  );
  if (rateLimitResponse) return rateLimitResponse;

  const body = await request.json().catch(() => null);
  const parsed = exchangeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    const exchangeResponse = await plaidClient.itemPublicTokenExchange({
      public_token: parsed.data.publicToken,
    });

    const { access_token: accessToken, item_id: plaidItemId } = exchangeResponse.data;

    const itemResponse = await plaidClient.itemGet({ access_token: accessToken });
    const institutionId = itemResponse.data.item.institution_id ?? null;

    let institutionName: string | null = null;
    if (institutionId) {
      const institutionResponse = await plaidClient.institutionsGetById({
        institution_id: institutionId,
        country_codes: [CountryCode.Us],
      });
      institutionName = institutionResponse.data.institution.name;
    }

    const encrypted = encryptSecret(accessToken);

    await prisma.plaidItem.upsert({
      where: { plaidItemId },
      create: {
        userId: session.user.id,
        plaidItemId,
        institutionId,
        institutionName,
        accessTokenCiphertext: encrypted.ciphertext,
        accessTokenIv: encrypted.iv,
        accessTokenAuthTag: encrypted.authTag,
      },
      update: {
        accessTokenCiphertext: encrypted.ciphertext,
        accessTokenIv: encrypted.iv,
        accessTokenAuthTag: encrypted.authTag,
        status: "ACTIVE",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to exchange Plaid public token", error);
    return NextResponse.json(
      { error: "Unable to link bank account. Please try again." },
      { status: 502 }
    );
  }
}

import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/encryption";
import type { PlaidItem } from "@prisma/client";

/** Decrypts the stored Plaid access token for a given PlaidItem. */
export function getDecryptedAccessToken(item: PlaidItem): string {
  return decryptSecret({
    ciphertext: item.accessTokenCiphertext,
    iv: item.accessTokenIv,
    authTag: item.accessTokenAuthTag,
  });
}

/**
 * Fetches the latest account balances from Plaid for a single PlaidItem
 * and upserts them into the local read-only cache.
 */
export async function syncAccountsForItem(item: PlaidItem) {
  const accessToken = getDecryptedAccessToken(item);

  const response = await plaidClient.accountsBalanceGet({ access_token: accessToken });

  for (const account of response.data.accounts) {
    await prisma.bankAccount.upsert({
      where: { plaidAccountId: account.account_id },
      create: {
        plaidItemId: item.id,
        plaidAccountId: account.account_id,
        name: account.name,
        officialName: account.official_name ?? null,
        mask: account.mask ?? null,
        type: account.type,
        subtype: account.subtype ?? null,
        currentBalanceCents: toCents(account.balances.current),
        availableBalanceCents: toCents(account.balances.available),
        isoCurrencyCode: account.balances.iso_currency_code ?? "USD",
      },
      update: {
        name: account.name,
        officialName: account.official_name ?? null,
        mask: account.mask ?? null,
        currentBalanceCents: toCents(account.balances.current),
        availableBalanceCents: toCents(account.balances.available),
        isoCurrencyCode: account.balances.iso_currency_code ?? "USD",
      },
    });
  }

  return response.data.accounts;
}

/**
 * Fetches recent transactions (default: last 30 days) from Plaid for a
 * single PlaidItem and upserts them into the local read-only cache.
 */
export async function syncTransactionsForItem(item: PlaidItem, daysBack = 30) {
  const accessToken = getDecryptedAccessToken(item);

  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - daysBack);

  const response = await plaidClient.transactionsGet({
    access_token: accessToken,
    start_date: formatDate(startDate),
    end_date: formatDate(endDate),
    options: { count: 250, offset: 0 },
  });

  for (const transaction of response.data.transactions) {
    const bankAccount = await prisma.bankAccount.findUnique({
      where: { plaidAccountId: transaction.account_id },
    });
    if (!bankAccount) continue;

    await prisma.transaction.upsert({
      where: { plaidTransactionId: transaction.transaction_id },
      create: {
        bankAccountId: bankAccount.id,
        plaidTransactionId: transaction.transaction_id,
        name: transaction.name,
        merchantName: transaction.merchant_name ?? null,
        amountCents: toCents(transaction.amount) ?? 0,
        isoCurrencyCode: transaction.iso_currency_code ?? "USD",
        category: transaction.personal_finance_category?.primary ?? transaction.category?.[0] ?? null,
        pending: transaction.pending,
        date: new Date(transaction.date),
      },
      update: {
        name: transaction.name,
        merchantName: transaction.merchant_name ?? null,
        amountCents: toCents(transaction.amount) ?? 0,
        category: transaction.personal_finance_category?.primary ?? transaction.category?.[0] ?? null,
        pending: transaction.pending,
      },
    });
  }

  return response.data.transactions;
}

function toCents(amount: number | null | undefined): number | null {
  if (amount === null || amount === undefined) return null;
  return Math.round(amount * 100);
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0]!;
}

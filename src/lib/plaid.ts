import {
  Configuration,
  PlaidApi,
  PlaidEnvironments,
  Products,
  CountryCode,
} from "plaid";
import { env } from "@/env";

const configuration = new Configuration({
  basePath: PlaidEnvironments[env.PLAID_ENV],
  baseOptions: {
    headers: {
      "PLAID-CLIENT-ID": env.PLAID_CLIENT_ID,
      "PLAID-SECRET": env.PLAID_SECRET,
    },
  },
});

/**
 * Shared Plaid client. This app only ever requests read-only products —
 * never `auth`, `transfer`, or `payment_initiation` (money movement).
 */
export const plaidClient = new PlaidApi(configuration);

// Transactions: checking/savings/credit activity
// Investments: brokerage, 401k, IRA, RSU accounts — balances + holdings, read-only
export const PLAID_PRODUCTS: Products[] = [Products.Transactions, Products.Investments];
export const PLAID_COUNTRY_CODES: CountryCode[] = [CountryCode.Us];

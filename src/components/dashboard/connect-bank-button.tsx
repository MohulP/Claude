"use client";

import { useCallback, useEffect, useState } from "react";
import { usePlaidLink } from "react-plaid-link";
import { Landmark } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Launches the Plaid Link OAuth flow to connect a new bank account.
 * Only requests read-only `transactions` access (configured server-side
 * in /api/plaid/create-link-token).
 */
export function ConnectBankButton({ onSuccess }: { onSuccess?: () => void }) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch("/api/plaid/create-link-token", { method: "POST" })
      .then((res) => res.json())
      .then((data) => setLinkToken(data.linkToken ?? null))
      .catch(() => setLinkToken(null));
  }, []);

  const onPlaidSuccess = useCallback(
    async (publicToken: string) => {
      setIsLoading(true);
      try {
        await fetch("/api/plaid/exchange-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publicToken }),
        });
        onSuccess?.();
      } finally {
        setIsLoading(false);
      }
    },
    [onSuccess]
  );

  const { open, ready } = usePlaidLink({
    token: linkToken ?? "",
    onSuccess: onPlaidSuccess,
  });

  return (
    <Button onClick={() => open()} disabled={!ready || isLoading}>
      <Landmark className="mr-2 h-4 w-4" />
      {isLoading ? "Connecting..." : "Connect bank account"}
    </Button>
  );
}

import { serve } from "@upstash/workflow/nextjs";
import { Resend } from "resend";

import { prisma } from "@/lib/prisma";
import { syncAccountsForItem, syncTransactionsForItem } from "@/lib/plaid-sync";
import { generateUserInsights } from "@/lib/insights";
import { renderDailyInsightsEmail } from "@/emails/daily-insights-email";
import { env } from "@/env";

const resend = new Resend(env.RESEND_API_KEY);

/**
 * Agentic daily insights workflow.
 *
 * Triggered on a schedule via Upstash Workflow/QStash (see README for cron
 * configuration). For each user with notifications enabled, this agent:
 *
 *   1. Refreshes account balances and transactions from Plaid.
 *   2. Runs the anomaly-detection heuristics in `generateUserInsights`.
 *   3. Renders and sends a styled HTML summary email via Resend.
 *   4. Logs the summary for auditing.
 *
 * Each user is processed as its own durable workflow step, so a failure
 * for one user does not affect the others and Upstash will retry only
 * the failed step.
 */
// QStash signature verification is performed automatically using
// QSTASH_CURRENT_SIGNING_KEY / QSTASH_NEXT_SIGNING_KEY from the environment.
export const { POST } = serve<{ trigger: "scheduled" | "manual" }>(
  async (context) => {
    const users = await context.run("load-eligible-users", async () => {
      return prisma.user.findMany({
        where: {
          dailyInsightsEnabled: true,
          plaidItems: { some: { status: "ACTIVE" } },
        },
        select: { id: true, email: true, name: true },
      });
    });

    for (const user of users) {
      await context.run(`process-user-${user.id}`, async () => {
        await refreshUserData(user.id);

        const insights = await generateUserInsights(user.id);

        if (!user.email) return;

        const { subject, html, text } = renderDailyInsightsEmail({
          userName: user.name ?? "there",
          totalBalanceCents: insights.totalBalanceCents,
          monthlySpentCents: insights.monthlySpentCents,
          alerts: insights.alerts,
          dashboardUrl: `${env.NEXTAUTH_URL}/dashboard`,
        });

        await resend.emails.send({
          from: env.EMAIL_FROM_ADDRESS ?? "noreply@example.com",
          to: user.email,
          subject,
          html,
          text,
        });

        await prisma.insightEmailLog.create({
          data: {
            userId: user.id,
            summary: JSON.stringify({
              totalBalanceCents: insights.totalBalanceCents,
              monthlySpentCents: insights.monthlySpentCents,
              alertCount: insights.alerts.length,
            }),
          },
        });
      });
    }
  }
);

async function refreshUserData(userId: string) {
  const plaidItems = await prisma.plaidItem.findMany({
    where: { userId, status: "ACTIVE" },
  });

  for (const item of plaidItems) {
    try {
      await syncAccountsForItem(item);
      await syncTransactionsForItem(item);
    } catch (error) {
      console.error(`Failed to refresh Plaid data for item ${item.id}`, error);
    }
  }
}

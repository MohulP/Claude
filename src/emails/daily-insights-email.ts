import type { InsightAlert } from "@/lib/insights";
import { formatCurrency } from "@/lib/insights";

export interface DailyInsightsEmailProps {
  userName: string;
  totalBalanceCents: number;
  monthlySpentCents: number;
  alerts: InsightAlert[];
  dashboardUrl: string;
}

const ALERT_ICONS: Record<InsightAlert["type"], string> = {
  low_balance: "⚠️",
  high_spending: "📈",
  subscription_renewal: "🔁",
  large_transaction: "💳",
};

/**
 * Renders a self-contained, inline-styled HTML email for the daily
 * insights summary. Inline styles are used throughout for maximum
 * compatibility with email clients. The email never includes full
 * account numbers, balances beyond totals, or any other sensitive PII —
 * only masked identifiers and aggregate figures already used in alerts.
 */
export function renderDailyInsightsEmail({
  userName,
  totalBalanceCents,
  monthlySpentCents,
  alerts,
  dashboardUrl,
}: DailyInsightsEmailProps): { subject: string; html: string; text: string } {
  const subject =
    alerts.length > 0
      ? `Your daily financial summary — ${alerts.length} new alert${alerts.length === 1 ? "" : "s"}`
      : "Your daily financial summary";

  const alertsHtml =
    alerts.length > 0
      ? alerts
          .map(
            (alert) => `
        <tr>
          <td style="padding: 12px 0; border-bottom: 1px solid #27272a;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="width: 32px; vertical-align: top; font-size: 20px;">${ALERT_ICONS[alert.type]}</td>
                <td style="padding-left: 8px;">
                  <p style="margin: 0; font-weight: 600; color: #fafafa; font-size: 14px;">${escapeHtml(alert.title)}</p>
                  <p style="margin: 4px 0 0; color: #a1a1aa; font-size: 13px; line-height: 1.5;">${escapeHtml(alert.description)}</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>`
          )
          .join("")
      : `<tr><td style="padding: 16px 0; color: #a1a1aa; font-size: 14px;">No anomalies detected today — everything looks normal.</td></tr>`;

  const html = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
  </head>
  <body style="margin:0; padding:0; background-color:#09090b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090b; padding: 32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color:#18181b; border-radius: 12px; border: 1px solid #27272a; overflow: hidden;">
            <tr>
              <td style="padding: 28px 32px; border-bottom: 1px solid #27272a;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background-color:#10b981; margin-right:8px; vertical-align:middle;"></span>
                      <span style="color:#fafafa; font-size: 16px; font-weight: 700; vertical-align:middle;">BankView</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding: 32px;">
                <p style="margin:0 0 4px; color:#a1a1aa; font-size: 14px;">Good morning, ${escapeHtml(userName)}</p>
                <h1 style="margin:0 0 24px; color:#fafafa; font-size: 22px; font-weight: 700;">Your daily financial summary</h1>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
                  <tr>
                    <td style="width: 50%; padding: 16px; background-color:#27272a; border-radius: 10px;">
                      <p style="margin:0; color:#a1a1aa; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em;">Total balance</p>
                      <p style="margin:4px 0 0; color:#fafafa; font-size: 22px; font-weight: 700;">${formatCurrency(totalBalanceCents)}</p>
                    </td>
                    <td style="width: 12px;"></td>
                    <td style="width: 50%; padding: 16px; background-color:#27272a; border-radius: 10px;">
                      <p style="margin:0; color:#a1a1aa; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em;">Spent this month</p>
                      <p style="margin:4px 0 0; color:#fafafa; font-size: 22px; font-weight: 700;">${formatCurrency(monthlySpentCents)}</p>
                    </td>
                  </tr>
                </table>

                <h2 style="margin:0 0 8px; color:#fafafa; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">Alerts</h2>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  ${alertsHtml}
                </table>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top: 28px;">
                  <tr>
                    <td align="center">
                      <a href="${dashboardUrl}" style="display:inline-block; background-color:#10b981; color:#09090b; font-weight:600; font-size: 14px; text-decoration:none; padding: 12px 24px; border-radius: 8px;">View dashboard</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding: 20px 32px; border-top: 1px solid #27272a;">
                <p style="margin:0; color:#71717a; font-size: 12px; line-height: 1.5;">
                  This is an automated read-only summary. Account numbers are never included in these emails.
                  If you did not expect this email, please secure your account immediately.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  const text = [
    `Your daily financial summary`,
    ``,
    `Total balance: ${formatCurrency(totalBalanceCents)}`,
    `Spent this month: ${formatCurrency(monthlySpentCents)}`,
    ``,
    `Alerts:`,
    ...(alerts.length > 0
      ? alerts.map((a) => `- ${a.title}: ${a.description}`)
      : ["No anomalies detected today — everything looks normal."]),
    ``,
    `View your dashboard: ${dashboardUrl}`,
  ].join("\n");

  return { subject, html, text };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

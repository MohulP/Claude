"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, ShieldAlert } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface UserSettings {
  dailyInsightsEnabled: boolean;
  mfaEnabled: boolean;
  email: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetch("/api/user/settings")
      .then((res) => res.json())
      .then(setSettings);
  }, []);

  async function toggleDailyInsights() {
    if (!settings) return;
    const next = !settings.dailyInsightsEnabled;
    setSettings({ ...settings, dailyInsightsEnabled: next });
    setIsSaving(true);
    try {
      await fetch("/api/user/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dailyInsightsEnabled: next }),
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Settings</h2>
        <p className="text-sm text-muted-foreground">Manage your account preferences and security.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">Security</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {settings?.mfaEnabled ? (
              <ShieldCheck className="h-5 w-5 text-accent" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-destructive" />
            )}
            <div>
              <p className="text-sm font-medium text-foreground">Multi-factor authentication</p>
              <p className="text-xs text-muted-foreground">{settings?.email}</p>
            </div>
          </div>
          <Badge variant={settings?.mfaEnabled ? "default" : "destructive"}>
            {settings?.mfaEnabled ? "Enabled" : "Required"}
          </Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">Notifications</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Daily insights email</p>
            <p className="text-xs text-muted-foreground">
              Receive a daily summary of balances, spending, and anomalies.
            </p>
          </div>
          <button
            onClick={toggleDailyInsights}
            disabled={!settings || isSaving}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              settings?.dailyInsightsEnabled ? "bg-accent" : "bg-muted"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                settings?.dailyInsightsEnabled ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        </CardContent>
      </Card>
    </div>
  );
}

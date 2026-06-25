"use client";

import { useState } from "react";
import { ExternalLink, Sparkles, Users, Flame, Loader2, MapPin, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatPayRange, formatPostedAge } from "@/lib/utils";
import type { JobDTO, TailoredStrategy, NetworkResult } from "./types";

/** A single posting in the Active Pipeline View (PRD wireframe §4). */
export function JobCard({ job }: { job: JobDTO }) {
  const [panel, setPanel] = useState<"tailor" | "network" | null>(null);
  const [tailor, setTailor] = useState<TailoredStrategy | null>(null);
  const [network, setNetwork] = useState<NetworkResult | null>(null);
  const [loading, setLoading] = useState(false);

  const openTailor = async () => {
    if (panel === "tailor") return setPanel(null);
    setPanel("tailor");
    if (!tailor) {
      setLoading(true);
      try {
        const res = await fetch(`/api/jobs/${job.id}/tailor`, { method: "POST" });
        setTailor((await res.json()).strategy);
      } finally {
        setLoading(false);
      }
    }
  };

  const openNetwork = async () => {
    if (panel === "network") return setPanel(null);
    setPanel("network");
    if (!network) {
      setLoading(true);
      try {
        const res = await fetch(`/api/jobs/${job.id}/network`);
        setNetwork(await res.json());
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <Card className="overflow-hidden transition-colors hover:border-accent/40">
      {/* Header row: title + match score */}
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold uppercase tracking-wide">{job.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{job.company}</span>
            <span aria-hidden>{"//"}</span>
            <span>Level: {job.level}</span>
            <span aria-hidden>{"//"}</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatPostedAge(job.postedAt)}
            </span>
            <span aria-hidden>{"//"}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {job.location}
              {job.remote && " · Remote"}
            </span>
          </div>
        </div>
        <MatchBadge score={job.matchScore} />
      </div>

      <div className="border-t border-border" />

      {/* Skills + tier */}
      <div className="flex flex-wrap items-center gap-2 px-5 py-3">
        <Badge variant="outline" className="border-accent/40 text-accent">
          Tier {job.companyTier}
        </Badge>
        {job.skills.map((skill) => (
          <Badge key={skill} variant="default">
            {skill}
          </Badge>
        ))}
      </div>

      <div className="border-t border-border" />

      {/* Pay range */}
      <div className="flex flex-wrap items-center gap-2 px-5 py-3 text-sm">
        <span className="text-muted-foreground">Pay Range:</span>
        <span className="font-medium tabular-nums">
          {formatPayRange(job.baseMinCents, job.baseMaxCents)}
        </span>
        {!job.compDisclosed && (
          <Badge variant="warning" title="Backfilled from historical tier-level data">
            Disclosed Upon Request
          </Badge>
        )}
        {job.topQuartile && (
          <Badge variant="default" className="bg-emerald-500/15 text-emerald-400">
            <Flame className="mr-1 h-3 w-3" />
            Top Quartile
          </Badge>
        )}
        {job.marketPercentile != null && (
          <span className="text-xs text-muted-foreground">~p{job.marketPercentile} of market</span>
        )}
      </div>

      <div className="border-t border-border" />

      {/* Actions */}
      <div className="flex flex-wrap gap-2 p-4">
        <Button asChild variant="outline" size="sm">
          <a href={job.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
            View Original
          </a>
        </Button>
        <Button
          variant={panel === "tailor" ? "default" : "outline"}
          size="sm"
          onClick={openTailor}
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          Tailor Resume
        </Button>
        <Button
          variant={panel === "network" ? "default" : "outline"}
          size="sm"
          onClick={openNetwork}
        >
          <Users className="mr-1.5 h-3.5 w-3.5" />
          Identify Network
        </Button>
      </div>

      {/* Expandable panels */}
      {panel && (
        <div className="animate-fade-in border-t border-border bg-muted/30 p-5 text-sm">
          {loading ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {panel === "tailor" ? "Generating tailored strategy…" : "Mapping org structure…"}
            </div>
          ) : panel === "tailor" && tailor ? (
            <TailorPanel strategy={tailor} />
          ) : panel === "network" && network ? (
            <NetworkPanel result={network} />
          ) : null}
        </div>
      )}
    </Card>
  );
}

function MatchBadge({ score }: { score: number }) {
  const tone =
    score >= 85
      ? "bg-emerald-500/15 text-emerald-400"
      : score >= 65
        ? "bg-accent/15 text-accent"
        : "bg-muted text-muted-foreground";
  return (
    <div
      className={cn("shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums", tone)}
      title="GenAI Match Score vs your resume"
    >
      Match: {score}%
    </div>
  );
}

function TailorPanel({ strategy }: { strategy: TailoredStrategy }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground">{strategy.headline}</p>
      {strategy.emphasize.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-emerald-400">Lead with:</span>
          {strategy.emphasize.map((s) => (
            <Badge key={s} className="bg-emerald-500/15 text-emerald-400">
              {s}
            </Badge>
          ))}
        </div>
      )}
      {strategy.bridge.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-amber-400">Bridge gaps:</span>
          {strategy.bridge.map((s) => (
            <Badge key={s} variant="warning">
              {s}
            </Badge>
          ))}
        </div>
      )}
      <ul className="ml-4 list-disc space-y-1.5 text-muted-foreground">
        {strategy.bullets.map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>
    </div>
  );
}

function NetworkPanel({ result }: { result: NetworkResult }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground">
        Inferred target org: <span className="font-medium text-foreground">{result.org}</span>
      </p>
      <ul className="space-y-2.5">
        {result.suggestions.map((s, i) => (
          <li key={i} className="flex gap-2">
            <Badge variant="outline" className="mt-0.5 shrink-0">
              {s.degree}°
            </Badge>
            <div>
              <div className="font-medium">{s.role}</div>
              <div className="text-xs text-muted-foreground">{s.rationale}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

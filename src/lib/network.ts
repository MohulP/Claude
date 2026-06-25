/**
 * Micro-Networking & Backchannel Identifier (PRD §3.2.C).
 *
 * For an opening, suggest the org "surfaces" where a 1st/2nd-degree connection
 * most likely manages or sits adjacent to the target team, derived from the
 * posting's company, level and focus skills. These are heuristic, clearly
 * synthetic suggestions — a production build would cross-reference a real
 * connections graph (e.g. LinkedIn) against inferred team structure.
 */

export interface NetworkSuggestion {
  role: string;
  rationale: string;
  degree: 1 | 2;
}

const FOCUS_TO_ORG: { match: RegExp; org: string }[] = [
  { match: /AI|GenAI|Agentic|LLM|RAG|ML/i, org: "GenAI / ML Platform" },
  { match: /Platform|API|Infra|Distributed|Cloud/i, org: "Core Platform & Infrastructure" },
  { match: /Payments|Fintech|Billing/i, org: "Payments & Monetization" },
  { match: /Growth/i, org: "Growth & Activation" },
  { match: /Data|Analytics/i, org: "Data Platform" },
];

function inferOrg(company: string, skills: string[]): string {
  const hay = skills.join(" ");
  return FOCUS_TO_ORG.find((f) => f.match.test(hay))?.org ?? `${company} Product org`;
}

export function identifyNetwork(input: {
  company: string;
  level: string;
  skills: string[];
}): { org: string; suggestions: NetworkSuggestion[] } {
  const org = inferOrg(input.company, input.skills);

  const suggestions: NetworkSuggestion[] = [
    {
      role: `Group PM, ${org} — ${input.company}`,
      rationale: `Likely the hiring manager's peer or skip for a ${input.level} opening in this org. Warmest entry point if a 1st-degree contact reports into this group.`,
      degree: 1,
    },
    {
      role: `Engineering Manager, ${org} — ${input.company}`,
      rationale: `Cross-functional partner who interviews PM candidates for this team. Often responsive to a brief, specific backchannel.`,
      degree: 2,
    },
    {
      role: `Director of Product — ${input.company}`,
      rationale: `Sits above the target org; a 2nd-degree intro here can route your profile internally ahead of the application queue.`,
      degree: 2,
    },
  ];

  return { org, suggestions };
}

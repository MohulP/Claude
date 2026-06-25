/**
 * Curated Bay Area PM postings used as ApexTrack's local-data substrate.
 *
 * These double as (a) a realistic dataset when no upstream API key is set and
 * (b) the historical local averages referenced by the comp backfill (PRD §6).
 * `postedHoursAgo` is converted to an absolute `postedAt` at insert time and is
 * preserved across refreshes so recency buckets stay stable.
 */

export interface RawPosting {
  externalId: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  postedHoursAgo: number;
  url: string;
  description: string;
}

export const SEED_POSTINGS: RawPosting[] = [
  {
    externalId: "seed-google-agentic-staff",
    title: "Staff Product Manager, Agentic Platforms",
    company: "Google",
    location: "Sunnyvale, CA",
    remote: false,
    postedHoursAgo: 4,
    url: "https://careers.google.com/jobs/results/agentic-platforms-staff-pm",
    description:
      "Own the roadmap for Google's agentic platform. You'll drive AI orchestration, " +
      "RAG retrieval quality, and the distributed systems powering autonomous agents at scale. " +
      "Base salary range: $220,000 - $310,000. 9+ years PM experience required.",
  },
  {
    externalId: "seed-openai-platform-senior",
    title: "Senior Product Manager - Developer Platform",
    company: "OpenAI",
    location: "San Francisco, CA",
    remote: false,
    postedHoursAgo: 9,
    url: "https://openai.com/careers/senior-pm-developer-platform",
    description:
      "Shape the API and SDK surface developers use to build with our foundation models. " +
      "Deep experience with developer experience, APIs, and LLM products. " +
      "Compensation: $245,000 – $300,000 base.",
  },
  {
    externalId: "seed-meta-genai-staff",
    title: "Staff Technical Product Manager, GenAI Infrastructure",
    company: "Meta",
    location: "Menlo Park, CA",
    remote: false,
    postedHoursAgo: 20,
    url: "https://www.metacareers.com/jobs/genai-infra-staff-tpm",
    description:
      "Lead product for Meta's GenAI inference and ML platform. Generative AI, ML platforms, " +
      "and distributed systems at massive scale. Base: $230,000 to $295,000.",
  },
  {
    externalId: "seed-apple-senior-platform",
    title: "Senior Product Manager - Core Platform",
    company: "Apple",
    location: "Cupertino, CA",
    remote: false,
    postedHoursAgo: 30,
    url: "https://jobs.apple.com/senior-pm-core-platform",
    description:
      "Drive Apple's core platform and developer APIs. Roadmap strategy and cross-functional " +
      "leadership across hardware and software. Salary not listed in posting.",
  },
  {
    externalId: "seed-anthropic-agents-staff",
    title: "Staff Product Manager, Agents",
    company: "Anthropic",
    location: "San Francisco, CA",
    remote: true,
    postedHoursAgo: 50,
    url: "https://www.anthropic.com/careers/staff-pm-agents",
    description:
      "Define the product for agentic systems built on Claude. AI orchestration, agentic " +
      "workflows, RAG, and tool use. Base salary: $255,000 - $320,000.",
  },
  {
    externalId: "seed-nvidia-senior-ml",
    title: "Senior Product Manager, ML Platform",
    company: "NVIDIA",
    location: "Santa Clara, CA",
    remote: false,
    postedHoursAgo: 80,
    url: "https://nvidia.wd5.myworkdayjobs.com/senior-pm-ml-platform",
    description:
      "Own the roadmap for NVIDIA's ML platform and cloud infrastructure. Machine learning, " +
      "distributed systems, GPU cloud. Base range $215,000–$280,000.",
  },
  {
    externalId: "seed-salesforce-principal-ai",
    title: "Principal Product Manager - Agentforce",
    company: "Salesforce",
    location: "San Francisco, CA",
    remote: false,
    postedHoursAgo: 16,
    url: "https://salesforce.wd1.myworkdayjobs.com/principal-pm-agentforce",
    description:
      "Lead Salesforce's agentic AI product, Agentforce. AI orchestration, agentic systems, " +
      "and enterprise APIs. Base salary: $235,000 - $330,000.",
  },
  {
    externalId: "seed-intuit-staff-genai",
    title: "Staff Product Manager, GenAI",
    company: "Intuit",
    location: "Mountain View, CA",
    remote: false,
    postedHoursAgo: 100,
    url: "https://jobs.intuit.com/staff-pm-genai",
    description:
      "Build GenAI-powered financial experiences. Generative AI, LLMs, RAG, and data platform " +
      "work. Compensation disclosed upon request.",
  },
  {
    externalId: "seed-adobe-staff-platform",
    title: "Lead Product Manager, Creative Cloud Platform",
    company: "Adobe",
    location: "San Jose, CA",
    remote: false,
    postedHoursAgo: 200,
    url: "https://careers.adobe.com/lead-pm-cc-platform",
    description:
      "Own the platform powering Creative Cloud. Core platform, APIs, and distributed systems. " +
      "Base salary range: $210,000 - $260,000.",
  },
  {
    externalId: "seed-walmart-principal-platform",
    title: "Principal Product Manager, Commerce Platform",
    company: "Walmart Global Tech",
    location: "Sunnyvale, CA",
    remote: false,
    postedHoursAgo: 260,
    url: "https://careers.walmart.com/principal-pm-commerce-platform",
    description:
      "Lead the platform behind Walmart's commerce stack. Distributed systems, core platform, " +
      "data and analytics. Base: $245,000 to $315,000.",
  },
  {
    externalId: "seed-workday-staff-ml",
    title: "Staff Product Manager, ML Platform",
    company: "Workday",
    location: "Pleasanton, CA",
    remote: true,
    postedHoursAgo: 320,
    url: "https://workday.wd5.myworkdayjobs.com/staff-pm-ml-platform",
    description:
      "Drive Workday's ML platform roadmap. Machine learning, ML platforms, APIs, and " +
      "cross-functional leadership. Base salary $220,000 - $270,000.",
  },
  {
    externalId: "seed-atlassian-principal-ai",
    title: "Principal Product Manager, AI",
    company: "Atlassian",
    location: "San Francisco, CA",
    remote: true,
    postedHoursAgo: 500,
    url: "https://www.atlassian.com/company/careers/principal-pm-ai",
    description:
      "Lead AI product strategy across Atlassian. GenAI, agentic systems, RAG, and roadmap " +
      "strategy. Salary not disclosed in this posting.",
  },
];

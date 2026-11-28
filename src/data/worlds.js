// Selected work: each big planet is one system I've worked on at Secure.com,
// told as a short case study (problem → what I built → one highlight).
// Public-safe wording only: no customer names, internal hosts or invented numbers.

export const WORLDS = [
  {
    id: 'lakehouse',
    num: '01',
    name: 'The Lakehouse',
    accent: '#f4b860',
    period: '2025 – 2026',
    problem: 'Security data arrives from four clouds, in four different shapes.',
    built:
      'Airflow and Spark pipelines that land the raw data, normalize it to one security schema (OCSF) and serve dashboard-ready tables through Trino. Plus a streaming VPC flow-logs pipeline on NiFi, Kafka and Flink.',
    highlight: { big: '4 → 1', small: 'clouds into one schema' },
    planetNote: 'Its bands are the medallion layers: bronze, silver, gold.',
    flow: {
      title: 'Raw data to dashboard',
      nodes: [
        { label: 'Sources', sub: 'AWS · Azure · GCP · Cloudflare', detail: 'Per-tenant extraction from each cloud, with credentials kept per tenant in HashiCorp Vault.' },
        { label: 'Bronze', sub: 'raw, as landed', detail: 'Data lands as-is in Iceberg tables, so every later step can be replayed.' },
        { label: 'Silver', sub: 'normalized to OCSF', detail: 'Spark SQL maps each vendor format to the OCSF security schema.' },
        { label: 'Gold', sub: 'business tables', detail: 'Cleaned, joined tables the product reads, with schema evolution as sources change.' },
        { label: 'Serve', sub: 'Trino · views', detail: 'Pre-aggregated materialized views serve the dashboard APIs.' },
      ],
    },
    tags: ['Airflow', 'Spark', 'Iceberg', 'Trino', 'Kafka', 'NiFi', 'Flink'],
  },
  {
    id: 'risk',
    num: '02',
    name: 'The Risk Engine',
    accent: '#fb7185',
    period: '2026',
    problem: 'Scanners report the same weakness many times over. Nobody can act on that list.',
    built:
      'Pipelines that classify findings with an LLM on Amazon Bedrock and merge them into deduplicated risks, and the NestJS APIs to assign, accept and track them. History comes straight from Iceberg snapshots.',
    highlight: { big: '7', small: 'endpoints with time travel' },
    planetNote: 'The shell around it is the risk layer: findings in, owned risks out.',
    flow: {
      title: 'Findings to owned risks',
      nodes: [
        { label: 'Findings', sub: 'vulns · misconfig · appsec', detail: 'Vulnerability, misconfiguration and application security findings come in from the lakehouse.' },
        { label: 'Classify', sub: 'LLM on Bedrock', detail: 'An LLM classifies each finding against a taxonomy, with per-run cost limits, caching, and evaluation by macro-F1.' },
        { label: 'Consolidate', sub: 'dedupe · score', detail: 'PySpark jobs merge duplicates into one risk and score it.' },
        { label: 'Own', sub: 'NestJS APIs', detail: 'APIs to assign owners, accept a risk until a date, open a Jira or Asana ticket, or export a PDF.' },
        { label: 'Time travel', sub: 'Iceberg snapshots', detail: 'Any view can be asked "as of" a past date, read from table snapshots instead of a separate history store.' },
      ],
    },
    tags: ['NestJS', 'TypeScript', 'PySpark', 'Iceberg', 'Amazon Bedrock', 'MongoDB', 'OpenTelemetry'],
  },
  {
    id: 'integrations',
    num: '03',
    name: 'The Relay',
    accent: '#22d3ee',
    period: '2026',
    problem: 'Security teams work in Jira, Asana and ServiceDesk Plus, not in our app.',
    built:
      'Two-way sync between security cases and their tickets over webhooks and Kafka, designed so an update never echoes back in a loop. Plus Windmill workflows that patch Macs through Jamf Pro, dry run first.',
    highlight: { big: '⇄', small: 'two-way sync, loop-free' },
    planetNote: 'Its satellites are the outside tools it stays linked to.',
    flow: {
      title: 'Two-way ticket sync',
      bidirectional: true,
      nodes: [
        { label: 'Case', sub: 'on the platform', detail: 'A case changes on the platform: status, owner or comment.' },
        { label: 'Kafka', sub: 'source tagged', detail: 'Every event carries where it came from, so a change never bounces back and forth.' },
        { label: 'Webhooks', sub: 'API gateway', detail: 'Changes made in the ticketing tools come back in through webhooks.' },
        { label: 'Tickets', sub: 'Jira · Asana · SDP', detail: 'Closing is idempotent on both sides, so double-closes are harmless.' },
      ],
    },
    tags: ['Kafka', 'Webhooks', 'NestJS', 'Windmill', 'Jamf Pro'],
  },
  {
    id: 'soc',
    num: '04',
    name: 'The AI SOC',
    accent: '#a78bfa',
    period: 'Now',
    problem: 'Analysts get more alerts than anyone can read.',
    built:
      'Contributing to a pipeline where an LLM reads every alert first: enriched with GeoIP, checked against MITRE ATT&CK, then streamed live into the case. I also built MCP tools that let AI agents query the security data.',
    highlight: { big: 'LLM', small: 'first read on every alert' },
    planetNote: 'The sweep around it is the radar: alerts blink, triage catches them.',
    flow: {
      title: 'Alert to live case',
      nodes: [
        { label: 'Alert', sub: 'e.g. Cloudflare SSRF', detail: 'New alert sources go in end to end, each with its own parser and prompt.' },
        { label: 'Enrich', sub: 'GeoIP', detail: 'IP addresses are enriched through MaxMind, with a cache that expires.' },
        { label: 'Triage', sub: 'LLM on Bedrock', detail: 'The model writes the triage, the ticket text and a correlation summary.' },
        { label: 'Validate', sub: 'MITRE ATT&CK', detail: 'Only real ATT&CK technique IDs survive; anything the model made up is dropped.' },
        { label: 'Live case', sub: 'Server-Sent Events', detail: 'The case updates live in the browser as the pipeline works.' },
      ],
    },
    tags: ['Python', 'Kafka', 'Amazon Bedrock', 'MCP', 'SSE', 'Claude Code'],
  },
];

// Every stop on the flight path, in page order.
export const STOPS = [
  { id: 'hero', label: 'Launch' },
  { id: 'about', label: 'About' },
  ...WORLDS.map((w) => ({ id: w.id, label: w.name, world: true, accent: w.accent })),
  { id: 'logbook', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'contact', label: 'Contact' },
];

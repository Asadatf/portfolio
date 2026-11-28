// The four worlds: each planet is one part of the platform I work on at
// Secure.com. Wording follows the public-safe work log — no customer names,
// internal hosts or invented numbers.

const ALL_WORLDS = [
  {
    id: 'lakehouse',
    num: '01',
    name: 'The Lakehouse',
    accent: '#f4b860',
    period: 'Aug 2025 – Feb 2026',
    role: 'Associate Engineer',
    tagline: 'Where raw security data from four clouds gets layered into tables people can query.',
    planetNote: 'Its bands are the medallion layers: bronze, silver, gold.',
    flows: [
      {
        title: 'Raw data to dashboard',
        nodes: [
          { label: 'Sources', sub: 'AWS · Azure · GCP · Cloudflare · Wazuh', detail: 'Per-tenant extraction from each cloud, with credentials handled per tenant through HashiCorp Vault.' },
          { label: 'Ingest', sub: 'Airflow · NiFi → Kafka', detail: 'Airflow DAGs pull batch sources. VPC flow logs stream in through an Apache NiFi flow publishing to Kafka, with a Flink streaming job.' },
          { label: 'Bronze', sub: 'raw, as landed', detail: 'Data lands as-is in Iceberg tables, so every later step can be replayed.' },
          { label: 'Silver', sub: 'normalized to OCSF', detail: 'Spark SQL transformations map each vendor format to the OCSF security schema, including DNS and VPC flow logs.' },
          { label: 'Gold', sub: 'business tables', detail: 'Cleaned, joined tables ready for the product, with schema evolution as sources change.' },
          { label: 'Serve', sub: 'Trino · materialized views', detail: 'Pre-aggregated materialized views serve the dashboard APIs; Trino is used to query and verify the tables.' },
        ],
      },
    ],
    log: [
      { when: 'Late 2025', what: 'VPC flow logs pipeline', items: [
        'NiFi flow publishing to Kafka, a Flink streaming job, and a Spark job converting flow logs to OCSF in Iceberg silver tables.',
        'Deployed the raw-to-silver Airflow DAG to staging and verified the tables through Trino.',
      ] },
      { when: 'Nov 2025 – Jan 2026', what: 'Cloud ingestion pipelines', items: [
        'Cloudflare pipeline as Airflow DAGs across bronze, silver and gold, including a DNS-to-OCSF transformation.',
        'Azure DAGs with dynamic tenant extraction; GCP extraction and gold-layer scripts; an AWS Inspector silver-layer DAG.',
        'Fixed a tenant data isolation issue in Azure extraction by partitioning on subscription ID.',
        'Request validation, graceful error handling, pipeline status messages over Kafka, and flexible S3 auth modes.',
      ] },
      { when: 'Feb 2026', what: 'Host configuration findings', items: [
        'Brought Wazuh configuration assessment results into the misconfiguration pipeline, bronze to gold.',
        'Chunked, memory-safe extraction, schema evolution and compliance mapping; updated the dashboard views.',
      ] },
    ],
    moons: ['Apache Airflow', 'Spark', 'Iceberg', 'Trino', 'Hive Metastore', 'Kafka', 'NiFi', 'Flink', 'Vault'],
    learned: ['Medallion architecture', 'Schema normalization (OCSF)', 'Multi-tenant isolation', 'Streaming ingestion', 'Materialized serving layer'],
  },
  {
    id: 'risk',
    num: '02',
    name: 'The Risk Engine',
    accent: '#fb7185',
    period: 'Mar 2026 – Sep 2026',
    role: 'Associate Engineer II',
    tagline: 'Turning scattered findings into a deduplicated list of risks that someone owns.',
    planetNote: 'The shell around it is the risk layer: findings go in, owned risks come out.',
    flows: [
      {
        title: 'Findings to owned risks',
        nodes: [
          { label: 'Findings', sub: 'vulns · misconfig · appsec', detail: 'Vulnerability, misconfiguration and application security findings arrive from the lakehouse.' },
          { label: 'Classify', sub: 'LLM on Bedrock', detail: 'An LLM job on Amazon Bedrock (Claude) classifies findings against a taxonomy, with per-run cost limits and response caching.' },
          { label: 'Consolidate', sub: 'dedupe · score', detail: 'PySpark jobs in Airflow consolidate, score and enrich findings into deduplicated risks.' },
          { label: 'Iceberg', sub: 'snapshots kept 90 days', detail: 'Risks live in Iceberg tables; snapshots are retained for 90 days so history can be read back.' },
          { label: 'APIs', sub: 'NestJS', detail: 'Dashboard, trend, ownership, contributors and export APIs, plus accept-risk with expiry and ticket creation.' },
          { label: 'Time travel', sub: '7 endpoints', detail: 'Point-in-time queries on 7 endpoints read Iceberg snapshots, replacing a separately maintained MongoDB history collection.' },
        ],
      },
    ],
    log: [
      { when: 'Mar – Apr 2026', what: 'Risk APIs and compliance', items: [
        'Promoted to Associate Engineer II.',
        'Risk owner assignment across data layer and API, plus risk summary and trend APIs.',
        'Faster APIs: parallel MongoDB queries, index-friendly matches instead of regex filters, new indexes.',
        'Compliance module APIs (frameworks, policies, evidence expiry, audit schema) with 130 unit tests.',
        'Diagnosed and fixed a Kafka consumer rebalancing problem in a clustered deployment.',
      ] },
      { when: 'May – Jun 2026', what: 'Risk tracking', items: [
        'Risk tracking release: enriched responses, exposure flags, activity events, human-readable work IDs.',
        'Accept-risk workflow with expiry, synced to the lakehouse through Kafka; ticket creation for Jira and Asana; per-risk PDF export.',
        'Fixed Spark out-of-memory failures so the main risk ETL runs within 3 GB executors; added per-tenant failure tracking.',
      ] },
      { when: 'Jun – Jul 2026', what: 'Consolidation and time travel', items: [
        'Worked on the pipeline that classifies, consolidates, scores and enriches findings into risks.',
        'LLM jobs that generate risk titles, impact text and summaries.',
        'Point-in-time queries on 7 endpoints using Iceberg snapshots; usage-billing meters; application security as a new source.',
        'Consolidated risk features released to production on 30 July 2026.',
      ] },
      { when: 'Aug – Sep 2026', what: 'Hardening and observability', items: [
        'Classifier evaluation with macro-F1 and per-class accuracy; automated promotion of unmapped rules into the taxonomy.',
        'Split a findings module out of the risk module (twelve API routes) with matching React pages.',
        'Reusable schema migration utility; risk tables provisioned automatically on tenant onboarding.',
        'OpenTelemetry tracing across HTTP and Kafka, JSON logs with trace IDs, PostHog analytics, a daily metrics DAG.',
      ] },
    ],
    moons: ['NestJS', 'TypeScript', 'PostgreSQL', 'MongoDB', 'Spark', 'Iceberg', 'Amazon Bedrock', 'OpenTelemetry', 'PostHog', 'React'],
    learned: ['Time travel on table snapshots', 'Idempotency and deduplication', 'Query optimization', 'LLM evaluation (macro-F1)', 'Distributed tracing'],
  },
  {
    id: 'soc',
    num: '04',
    name: 'The AI SOC',
    accent: '#a78bfa',
    period: 'Oct 2026 – Nov 2026',
    role: 'Associate Engineer II',
    tagline: 'A security alert pipeline where an LLM does the first read, and a person gets a clean case.',
    planetNote: 'The sweep around it is the radar: alerts blink, triage catches them.',
    flows: [
      {
        title: 'Alert to live case',
        nodes: [
          { label: 'Alert', sub: 'Cloudflare SSRF · firewall', detail: 'New alert sources were added end to end, each with its own parsing and triage prompt.' },
          { label: 'Parse', sub: 'Python · Kafka', detail: 'Alerts move between pipeline stages over Kafka topics.' },
          { label: 'Enrich', sub: 'GeoIP · cache', detail: 'IP addresses are enriched through MaxMind GeoIP, with a cache that expires.' },
          { label: 'Triage', sub: 'LLM on Bedrock', detail: 'An LLM on Amazon Bedrock reads the alert and writes the triage, the ticket content and a correlation summary.' },
          { label: 'Validate', sub: 'MITRE ATT&CK', detail: 'Model output keeps only valid MITRE ATT&CK technique IDs; anything else is dropped.' },
          { label: 'Live case', sub: 'Server-Sent Events', detail: 'A live case view: pipeline events, a snapshot and detail API, and a Server-Sent Events stream to the browser.' },
        ],
      },
      {
        title: 'Tools for the agents',
        nodes: [
          { label: 'Question', sub: 'from an AI agent', detail: 'AI agents investigating a case ask questions of the security data.' },
          { label: 'MCP tools', sub: 'investigation', detail: 'Model Context Protocol tools expose the investigation queries an agent can call.' },
          { label: 'Data catalog', sub: 'reference SQL', detail: 'A data catalog with corrected reference SQL queries helps the agent write the right query.' },
          { label: 'Answer', sub: 'back to the case', detail: 'Results flow back into the investigation.' },
        ],
      },
    ],
    log: [
      { when: 'Oct – Nov 2026', what: 'AI-driven SOC pipeline', items: [
        'Contributed to an LLM-based alert triage pipeline (Python, Kafka, Amazon Bedrock), including promoting it to its production branch and clearing static-analysis blockers.',
        'Cloudflare SSRF and firewall detections end to end: parsing, triage prompt, ticket content, correlation summary.',
        'GeoIP enrichment through MaxMind; validation that triage output keeps only valid MITRE ATT&CK IDs.',
        'Live case view over Server-Sent Events; 27 query-only SOC telemetry endpoints; per-tenant Microsoft Teams notification rules.',
        'MCP investigation tools and a corrected data catalog for AI agents.',
        'Claude Code skills and subagents that debug each stage of the alert pipeline.',
      ] },
    ],
    moons: ['Python', 'Kafka', 'Amazon Bedrock', 'MCP', 'MaxMind', 'MITRE ATT&CK', 'SSE', 'Claude Code'],
    learned: ['SIEM pipeline stages', 'Output validation', 'Threat enrichment with caching', 'Tools for agents (text-to-SQL)', 'Real-time updates'],
  },
  {
    id: 'integrations',
    num: '03',
    name: 'The Relay',
    accent: '#22d3ee',
    period: 'Sep 2026 – Oct 2026',
    role: 'Associate Engineer II',
    tagline: 'Keeping other teams’ tools in step with the platform, and patching Macs without anyone clicking.',
    planetNote: 'Its satellites are the outside tools it stays linked to.',
    flows: [
      {
        title: 'Two-way ticket sync',
        bidirectional: true,
        nodes: [
          { label: 'Security case', sub: 'on the platform', detail: 'A case changes on the platform: status, owner, comment.' },
          { label: 'Kafka', sub: 'change source tagged', detail: 'Every event carries its change source, so an update never bounces back and forth in a loop.' },
          { label: 'API gateway', sub: 'webhooks', detail: 'Inbound webhooks from the ticketing tools arrive through the API gateway.' },
          { label: 'Tickets', sub: 'Jira · Asana · ServiceDesk Plus', detail: 'ServiceDesk Plus first, then Jira and Asana. Closing is idempotent on both sides.' },
        ],
      },
      {
        title: 'Hands-off Mac patching',
        nodes: [
          { label: 'Trigger', sub: 'Windmill', detail: 'A Windmill workflow starts the patch run, on demand or on a schedule.' },
          { label: 'Pre-checks', sub: 'device state', detail: 'Checks run before anything changes on the device.' },
          { label: 'Dry run', sub: 'see first', detail: 'A dry-run mode shows what would happen without changing anything.' },
          { label: 'Jamf Pro', sub: 'update plan', detail: 'macOS and application updates go out through the Jamf Pro API.' },
          { label: 'Read-back', sub: 'run tracking', detail: 'Status is read back, and run tracking records progress from the workflow’s own events instead of polling.' },
        ],
      },
    ],
    log: [
      { when: 'Sep – Oct 2026', what: 'Ticketing sync and automation', items: [
        'Two-way sync between security cases and tickets for ServiceDesk Plus, then Jira and Asana, using webhooks and Kafka.',
        'Windmill workflows that patch macOS and applications through the Jamf Pro API, with dry runs, pre-checks and status read-back (built and tested against a trial environment).',
        'Remediation run tracking from the workflow’s own events instead of polling.',
        'Recurring SOC playbooks: prefilled inputs, run history, playbook rules and auto-run with a cancel window.',
        'A case health report for the SOC pipeline.',
      ] },
    ],
    moons: ['Windmill', 'Jamf Pro', 'Jira', 'Asana', 'ServiceDesk Plus', 'Webhooks', 'Kafka', 'Teams'],
    learned: ['Two-way sync without loops', 'Webhooks', 'Event-based status tracking', 'Dry runs and recurring runs', 'Device patch management'],
  },
];

export const WORLDS = ALL_WORLDS.sort((a, b) => a.num.localeCompare(b.num));

// Every stop on the flight path, in page order. Worlds are the big planets;
// the rest are smaller bodies along the route.
export const STOPS = [
  { id: 'hero', label: 'Launch', short: 'Launch' },
  { id: 'about', label: 'Home planet', short: 'Home' },
  ...WORLDS.map((w) => ({ id: w.id, label: w.name, short: w.name.replace('The ', ''), world: true, accent: w.accent })),
  { id: 'logbook', label: 'Logbook', short: 'Logbook' },
  { id: 'toolkit', label: 'Toolkit', short: 'Toolkit' },
  { id: 'projects', label: 'Projects', short: 'Projects' },
  { id: 'education', label: 'Education', short: 'Education' },
  { id: 'contact', label: 'Contact', short: 'Contact' },
];

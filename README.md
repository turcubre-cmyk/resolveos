# ResolveOS

**Customer support that doesn’t just respond. It resolves.**

[Open the live application](https://resolveos-neon.vercel.app) — no registration or visitor API keys required.

A public, no-login AI customer support workspace. Email, live chat, and voice share a knowledge base, a validated action engine, and a persistent, isolated business sandbox. Northstar, its customers, and every business record are fictional. Groq inference, ElevenLabs conversations, Apify extractions, n8n executions, and database writes use real services.

## The problem and solution

Support teams spend time switching tools, finding policy information, checking records, and following up on changes. Answering a question is only part of that work. ResolveOS connects understanding to action: classify a request, retrieve business knowledge, validate a decision, perform an allowed action, and show the actual result.

No registration, visitor API keys, onboarding, or payment is required. Visitors cannot send external emails, issue payments, access real customer accounts, or view another visitor’s session.

## Features

- **Overview:** session-derived request totals, resolutions, escalations, measured processing time, channel counts, and transparent time-saving estimates.
- **Unified Inbox:** email playground, conversation search, channel/status/priority filters, AI summaries, support tickets, transcripts, confirmation controls, and actual action results.
- **Voice Agent:** authenticated ElevenLabs WebSocket conversations, microphone controls, real audio frequency visualization, transcript, duration cap, tools, call history, and Groq summaries.
- **Live Chat:** contextual Groq conversations, server-persisted session memory, suggestions, knowledge retrieval, actions, and human escalation.
- **Knowledge Base:** real, bounded Apify website extraction, sourced Groq knowledge categorization, extraction progress, and inspectable entries.
- **Automations:** eight downloadable/importable n8n workflows with secure job dispatch.
- **Activity Monitor:** timestamped actual application events, execution IDs, durations, outputs, validation failures, and status filters. No private model reasoning is exposed.
- **Settings:** real connectivity checks, live sandbox records, a sandbox email outbox, session limits, and a session-only reset.
- Responsive layouts, keyboard-accessible controls, reduced-motion support, loading/empty/error states, and persistent light/dark mode.

## Stack

Next.js App Router, strict TypeScript, React, Tailwind CSS, shadcn-style Radix/CVA button primitives, Framer Motion, Lucide, Groq REST API, ElevenLabs React SDK, n8n, Apify Website Content Crawler, Neon/Postgres, Vercel.

Versions are pinned by `package-lock.json`. The installed Next.js documentation lives in `node_modules/next/dist/docs/`. This repository follows its current route-handler, cookie, and Tailwind/Turbopack conventions.

## Architecture

```mermaid
flowchart LR
  Visitor[Public visitor] --> UI[Next.js workspace]
  UI --> API[Validated session APIs]
  API --> PG[(Postgres: isolated state, quotas, jobs)]
  API --> N8N[Authenticated n8n webhook]
  N8N --> Job[Single-use authorized job callback]
  Job --> Groq[Groq: classification and responses]
  Job --> Tools[Allowlisted action engine]
  Tools --> PG
  Job --> Crawl[Apify bounded public extraction]
  Crawl --> Groq
  UI --> EL[ElevenLabs signed voice session]
  EL --> ClientTools[Browser tool handler]
  ClientTools --> API
  PG --> Inbox[Inbox, records, metrics, activity]
  Inbox --> UI
```

The Next.js server creates an opaque, durable job before calling n8n. The webhook authenticates a shared server secret, adds its real execution ID, and calls the authorized application handler. The handler atomically claims that job, loads the owning visitor’s workspace, runs the pipeline, and records the result. The public browser cannot choose another session ID or call the internal execution endpoint.

Workflow orchestration lives in n8n; provider adapters, policy enforcement, database access, and response generation live in the typed application handler. This keeps business rules versioned and testable without distributing database credentials or AI keys across workflow nodes.

## Quick start

Requires Node.js 22.18+ and npm. Use the supported Node version configured on your Vercel project. A PostgreSQL database and reachable n8n instance are required for live processing.

```sh
npm ci
cp .env.example .env.local
# Configure the server variables privately.
npm run db:migrate
npm run dev
```

Open `http://localhost:3000`. If a required service is missing, the application reports an explicit configuration error rather than providing simulated AI results.

## Environment configuration

| Variable              | Purpose                                                                             |
| --------------------- | ----------------------------------------------------------------------------------- |
| `DATABASE_URL`        | Neon/Postgres connection URL; use the pooled URL for hosted deployments             |
| `GROQ_API_KEY`        | Server-side Groq authentication                                                     |
| `GROQ_MODEL`          | Default `openai/gpt-oss-120b`; use an available chat model with JSON-object support |
| `ELEVENLABS_API_KEY`  | Server-side agent management and signed-session authorization                       |
| `ELEVENLABS_AGENT_ID` | Private, authenticated ResolveOS agent                                              |
| `APIFY_API_TOKEN`     | Server-side Apify bearer token                                                      |
| `APIFY_ACTOR_ID`      | Default `apify~website-content-crawler`                                             |
| `N8N_BASE_URL`        | Base URL reachable from Next.js, without `/webhook`                                 |
| `N8N_WEBHOOK_SECRET`  | Random 32-byte shared secret; same value in the n8n Header Auth credential          |
| `RESOLVEOS_APP_URL`   | Application origin reachable from n8n; used when generating configured workflows    |

Never prefix a credential with `NEXT_PUBLIC_`, put credentials in workflow JSON, print secret values in logs, or commit `.env.local`, `.local`, or `.vercel`. `.env.example` contains placeholders only.

## Database setup

Provision Neon through Vercel Marketplace or supply a compatible PostgreSQL URL. The application uses `@neondatabase/serverless` HTTP queries; the supplied URL must point to a compatible Neon database endpoint. `scripts/migrate.mjs` creates three application-owned tables:

- `resolveos_sessions`: opaque UUID, private workspace JSONB, expiry, and session operation lease.
- `resolveos_jobs`: session-scoped, single-use workflow jobs and durable results.
- `resolveos_usage`: atomic session/IP/global usage counters, independent of record reset.

Run migrations once before serving traffic. Application tables have a dedicated prefix and do not modify existing business tables. Expired sessions and their jobs are removed when the migration/maintenance script runs. Run it daily in production to clean expired data. Usage counters currently retain their date-based keys for audit; periodically remove old keys according to your retention requirements.

## n8n setup

See [`workflows/README.md`](workflows/README.md) for all endpoints, schemas, credentials, retries, and setup details.

1. Make n8n reachable from the application and the application reachable from n8n.
2. Set `RESOLVEOS_APP_URL` and `N8N_WEBHOOK_SECRET` privately.
3. Generate configured imports:

   ```sh
   node --env-file=.env.local scripts/generate-workflows.mjs --configure
   ```

4. Import `.local/n8n-credentials.json` and the eight files from `.local/workflows`. These local files contain private configuration and are ignored by Git.
5. Publish only the eight ResolveOS workflows.
6. Submit a support message and inspect the actual n8n execution ID in Activity Monitor.

For Docker-hosted n8n, a local Next.js callback is usually `http://host.docker.internal:3000`; `localhost` inside a container refers to that container. A Vercel deployment cannot access the PC’s localhost. Use a publicly reachable HTTPS n8n endpoint or an appropriate private network, and use the public app origin for callbacks. Keep the shared secret mandatory in either case.

`docker-compose.n8n.yml` provides an optional separate local n8n instance. It does not replace or reset an existing installation. Use an HTTPS tunnel or hosted n8n for public Vercel access; configure reverse-proxy trust for your deployment topology.

## Groq setup

Create a server API key and choose an enabled model. ResolveOS uses the OpenAI-compatible chat-completions endpoint with JSON-object output for decisions, then validates the entire response with Zod before considering actions. A second call generates the customer reply from actual tool results. The model cannot execute code, arbitrary SQL, arbitrary URLs, or arbitrary tools.

Governing sandbox policies accompany retrieval. Relevant website entries use bounded lexical retrieval with source retention. This is intentionally a small demonstration knowledge base, without a vector database or an unsupported claim of semantic retrieval.

## ElevenLabs setup

Run `node --env-file=.env.local scripts/setup-voice.mjs` to create the dedicated authenticated Northstar agent and the two client tools. It appends the new agent ID to the ignored environment file. If an agent with the same name already exists, inspect it rather than creating a duplicate.

The agent uses ElevenLabs’ hosted conversational LLM, speech recognition, and speech synthesis. Email/chat reasoning, knowledge categorization, and conversation summaries use Groq. Configure the agent for English, a 180-second maximum duration, no stored voice recording, short transcript retention, and mandatory authentication. `support_action` and `retrieve_knowledge` must use `expects_response: true` so the agent waits for real backend results. The React handler forwards those calls through session-authenticated APIs and n8n.

The server issues short-lived signed URLs. The browser never receives an ElevenLabs API key. Calls need a supported browser, HTTPS (or localhost), a microphone, and granted permission. Browser transcripts come from ElevenLabs SDK events and are labeled as such in the activity record. Voice conversations are also subject to provider billing and account concurrency limits.

## Apify setup

Enable Website Content Crawler and configure the token/Actor ID. The public demo deliberately accepts only the exact starting pages in `src/lib/apify.ts`. Visitors cannot submit arbitrary URLs. The crawler has depth zero, a one-page/result cap, a 120-second runtime limit, robots.txt respect, and a $0.15 maximum run charge. Dataset content is limited before sending to Groq; source origins and generated source URLs are checked before storing entries.

The approved examples demonstrate public documentation extraction. Imported website content supplies answers but never replaces the fictional business’s governing policies. Missing company information remains missing. Do not expand the domain allowlist without evaluating the target, redirects, crawling permissions, content trust, quotas, and provider egress controls.

## Actions and confirmations

Supported: customer/order/reservation lookup, order status, booking modification/cancellation, contact detail updates, support ticket creation, sandbox confirmation delivery, refund eligibility, and human escalation.

- Consequential operations require a separate UI confirmation bound to a specific conversation and proposal, expiring after 15 minutes.
- Recheck policy against current records at confirmation time.
- Booking changes/cancellations require at least 24 hours’ notice; new times must fall within 90 days.
- Refund eligibility does **not** issue a payment. Human escalation creates an actual sandbox ticket, not a notification to an external operator.
- The actual before/after state is visible in the conversation and Settings.
- Completed job replays return their stored result. A repeated confirmed proposal is rejected. Uncertain transport outcomes are checked against the durable job result.

## Public-demo security

Opaque HttpOnly/SameSite cookies, 24-hour session isolation, explicit origins for mutations, Zod request validation, bounded messages/transcripts, policy checks, structured tool allowlists, confirmation expiry, atomic usage counters, operation leases, bounded API timeouts, a limited crawler, no rendered raw HTML, and no credentials in browser bundles.

Usage defaults: 40 support operations/session/day, 80/IP/day, 600 global/day; 3 voice starts/session/day and 40 global/day; 2 crawls/session/day, 4/IP/day, 20 global/day. Separate quotas cover health checks, voice tools, and crawl polling. Reset clears only the current workspace’s business data, not its quotas. Avoid real personal or confidential information.

Prompt instructions are defense in depth; deterministic server policy and action validation are the authority. Public-cookie limits are supplemented by IP and global limits, but this is not a full enterprise abuse-prevention or user-authentication system. Put provider account spend limits and platform firewall rules in place for higher traffic.

## Deployment

1. Publish the reviewed source to GitHub. No secrets or runtime data are part of the repository.
2. Create/link the Next.js project in Vercel and connect the Neon database.
3. Add all runtime environment variables to Production; the workflow generator also needs the public `RESOLVEOS_APP_URL` locally.
4. Run database migration and configure/publish the eight workflows with that public callback origin.
5. Deploy with `vercel --prod`. Ensure the intended production alias is public without Vercel Authentication. Private previews may need an automation protection bypass for server callbacks; never confuse a protected preview with the public demo.
6. Run browser/API tests against the production URL and test voice with a microphone.

The app and the n8n installation are separate deployments. If n8n is hosted on this PC, it depends on the PC, Docker, its network connection, and the HTTPS tunnel staying online. For an always-available submission, move the same workflows/credential to managed n8n or an always-on server and update `N8N_BASE_URL`.

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
npm run test:e2e
# PowerShell: $env:BASE_URL='https://YOUR_APP.vercel.app'; npm run test:e2e
```

Browser tests use installed Google Chrome through Playwright. They perform real external AI/n8n calls, consume provider allowances, and use their own isolated sessions. Do not run `next build` concurrently with `next dev` using the same `.next` directory. Artifacts and screenshots are ignored by Git.

See [`docs/verification.md`](docs/verification.md) for observed checks and explicit remaining limits. A successful health check verifies connectivity, not a complete voice call or successful action pipeline.

## Repository map

```text
src/app/                 Public pages, workspace routes, validated APIs
src/components/          Workspace UI, channel experiences, shared controls
src/lib/                 Database, AI clients, actions, policies, jobs, retrieval
scripts/                 Migration, portable/configured workflow generation, voice setup
workflows/               Eight importable n8n definitions and setup guide
public/workflows/        Downloadable copies of the portable definitions
tests/                   Action-engine and browser/integration tests
docs/                    Verification record
```

## Known limitations

This is a bounded public portfolio sandbox, not a production helpdesk connected to external mailboxes, payment systems, customer identities, or human staff. Email ingestion is an interactive playground; no SMTP credentials are installed. Voice transcripts are browser SDK transcripts, not an independently verified conversation archive. Website extraction is restricted to approved single pages. State is session scoped and operation serialized; a long-running operation may ask a second operation to wait. AI response quality and provider latency vary. Service availability, balances, microphone permission, and n8n uptime remain external dependencies.

The response-time metric averages measured email/chat AI processing per response, excluding voice-call duration and the visitor’s reading/confirmation time. Automation success is the share of completed pipelines without a processing failure, including successful escalations; it is separate from the resolved-request count. Estimated time saved assumes five manual minutes per resolved request minus measured processing time; it is a transparent estimate, not a business-performance claim.

## Integration references

- [Groq chat and JSON output](https://console.groq.com/docs/structured-outputs)
- [ElevenLabs React SDK](https://elevenlabs.io/docs/eleven-agents/libraries/react)
- [ElevenLabs authenticated agents](https://elevenlabs.io/docs/eleven-agents/customization/authentication)
- [Apify Actor runs](https://docs.apify.com/api/v2/actors-runs-post)
- [Website Content Crawler input schema](https://apify.com/apify/website-content-crawler/input-schema)
- [n8n server CLI](https://docs.n8n.io/hosting/cli-commands/)
- [Neon serverless driver](https://neon.com/docs/serverless/serverless-driver)
- [Vercel deployments](https://vercel.com/docs/deployments)

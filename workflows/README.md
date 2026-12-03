# ResolveOS n8n workflows

These are real importable n8n workflow definitions, not visual mockups. All use Webhook → HTTP Request → Respond to Webhook. n8n coordinates the pipeline; the TypeScript application handler owns validation, providers, policies, persistence, actions, and activity logging.

## Endpoints and purposes

| File              | Workflow name                           | Endpoint                             | Purpose / stored job payload                                                                                      |
| ----------------- | --------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `email.json`      | Email support processing                | `POST /webhook/resolveos-email`      | `{ conversationId }`: classify email, retrieve knowledge, perform allowed actions, generate reply                 |
| `chat.json`       | Live chat processing                    | `POST /webhook/resolveos-chat`       | `{ conversationId }`: process a contextual chat turn                                                              |
| `voice.json`      | Voice agent tool execution              | `POST /webhook/resolveos-voice`      | `{ conversationId, action? , knowledgeQuery? }`: return actual tool results or current knowledge                  |
| `knowledge.json`  | Website crawling & knowledge extraction | `POST /webhook/resolveos-knowledge`  | `{ operation: "start", url }` or `{ operation: "poll", crawlId }`: launch/poll Apify and categorize/store results |
| `lookup.json`     | Customer & business record lookup       | `POST /webhook/resolveos-lookup`     | `{ conversationId, action }`: scoped voice record lookups                                                         |
| `action.json`     | Sandbox action execution                | `POST /webhook/resolveos-action`     | `{ conversationId, proposalId, approve }`: process the visitor’s confirmation                                     |
| `escalation.json` | Human escalation & ticket creation      | `POST /webhook/resolveos-escalation` | `{ conversationId, reason }`: create one sandbox human-review ticket                                              |
| `summary.json`    | Conversation summary & activity logging | `POST /webhook/resolveos-summary`    | `{ conversationId }`: Groq summary from persisted transcript and actions                                          |

## Shared schema and credential

**Public server webhook input:** `{ "jobId": "UUID" }`. The payload is stored by Next.js before dispatch, never accepted as arbitrary business instructions from n8n. Every workflow requires a Header Auth credential named `ResolveOS server authorization`, with header name `x-resolveos-secret` and the same random value as `N8N_WEBHOOK_SECRET`.

**Internal callback:** `POST https://YOUR_APP/api/internal/execute`, authenticated with the same credential. Body: `{ "jobId": "UUID", "kind": "email|chat|voice|knowledge|lookup|action|escalation|summary", "executionId": "actual n8n execution ID" }`.

**Success output:** `{ "ok": true, "result": { ...operation result... }, "executionId": "string" }`.

**Operation failure:** `{ "ok": false, "error": "safe public error", "executionId": "string" }`. Authentication/invalid callback errors use HTTP 401/400/409; runtime/provider errors are returned explicitly. HTTP-node transport errors propagate an error object, which the app rejects rather than displaying a fake result.

Required runtime credentials: only Header Auth in n8n. Groq, ElevenLabs, Apify, and database credentials remain server-side on Next.js. The n8n public API key, if used to administer imports, is separate from the webhook secret and must never be embedded in the application.

## Setup

1. Set a reachable `RESOLVEOS_APP_URL` in the private local environment and generate a random `N8N_WEBHOOK_SECRET`.
2. Run `node --env-file=.env.local scripts/generate-workflows.mjs --configure`.
3. Import `.local/n8n-credentials.json` with `n8n import:credentials --input=...` and import `.local/workflows` with `n8n import:workflow --separate --input=...` (or use the editor).
4. Check every HTTP node points to the correct app origin and references the imported Header Auth credential.
5. Publish the eight ResolveOS workflows individually. On n8n versions requiring restart for CLI-published changes, restart the instance after publishing. Do not activate unrelated workflows.
6. Set `N8N_BASE_URL` and the same `N8N_WEBHOOK_SECRET` in the Next.js runtime, then deploy/restart Next.js.
7. Process a support request and inspect the workflow execution ID and persisted outcome.

Portable JSON files contain a visibly incomplete `https://YOUR_RESOLVEOS_APP.vercel.app` callback placeholder and credential reference, not a credential value. They must be configured before running. Downloadable copies in `public/workflows` match these definitions.

## Local Docker vs public HTTPS

`docker-compose.n8n.yml` starts an optional dedicated local n8n on port 5679 without changing any existing installation. With Next.js running on the Windows host, set `RESOLVEOS_APP_URL=http://host.docker.internal:3000` for callback nodes. For Next.js → local n8n on the host use `N8N_BASE_URL=http://localhost:5679`. If Next.js is in Docker, use the container service name on the shared network instead.

For Vercel, use a publicly reachable HTTPS n8n instance/tunnel and the public Vercel app origin for callbacks. Vercel cannot reach the PC’s localhost, and Docker’s localhost does not point to the host app. A protected Vercel preview can reject n8n callbacks before they reach the app; use the intended public production deployment or configure a scoped automation bypass privately.

## Error handling and retry behavior (all eight workflows)

- HTTP callback timeout: 85 seconds. Workflow timeout: 100 seconds. Next.js route limit: 120 seconds.
- One retry after 1 second for transport-level callback failures. There is no unbounded retry loop.
- Server jobs expire after two minutes if not claimed. A job’s workflow kind must match.
- Atomic `pending → running` claim blocks concurrent execution. A `done` job returns the stored result on replay. A running/failed/expired job does not repeat an action.
- Confirmations additionally require a pending proposal in the owning visitor’s session, within 15 minutes. A confirmed proposal cannot mutate again.
- On an uncertain n8n network outcome, the application checks the durable job result before reporting failure.
- Provider errors and invalid AI output create explicit error events. Already committed action results are persisted before follow-up text generation.
- Automatic provider retries are intentionally avoided for potentially consequential operations. A visitor can submit a new request after reviewing the recorded state.

Execution metadata contains opaque jobs, structured outcomes, and safe errors. Do not add credentials or private model reasoning to execution outputs. Apply retention policies to your n8n installation for public-demo execution records.

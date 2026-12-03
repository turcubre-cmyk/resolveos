# ResolveOS verification

Tested on December 3, 2026. This record distinguishes observed behavior from planned or unverified capability.

## Build and static checks

- Next.js production build: passed locally and on Vercel.
- Strict TypeScript compilation: passed.
- ESLint: passed with no errors or warnings after cleanup.
- Eight action-engine tests: passed. These cover confirmation enforcement, persisted before/after state, replay prevention, cancellation windows, booking date limits, isolation, sandbox-only confirmation delivery, refund eligibility without payments, human tickets, contact validation, and spoken-ID formatting.
- Staged-source scan for supplied secret formats: clean. Private environment, credentials, artifacts, and runtime state are excluded from Git.

## Public interface

- Anonymous requests to the production homepage and session API: HTTP 200 without a login redirect.
- Public Chrome browser test: landing CTA, all workspace routes, light/dark theme, mobile navigation, responsive overflow check, and absence of browser JavaScript errors passed.
- Desktop and mobile screenshots were generated and visually inspected.
- Request validation, cross-origin rejection, unauthorized internal callback rejection, unsafe URL rejection, and session reset passed through the public deployment.

## Real integrations

- Groq: authenticated model listing and actual classification/response generation succeeded.
- n8n: eight dedicated workflows imported and published; actual extraction and support executions returned provider execution IDs.
- Apify: real Website Content Crawler run extracted example.com. n8n retrieved the dataset, Groq categorized it, and a sourced entry was persisted. A subsequent real chat answered from that knowledge.
- ElevenLabs: a browser microphone transport test used a generated speech fixture, established a real authenticated voice conversation, received live transcript events, invoked the backend through n8n, and persisted the call transcript and Groq summary. No voice transport or provider call was mocked. A subsequent stricter lookup test verifies the exact returned reservation, rather than merely that a tool was called.
- Postgres: live session state, extracted knowledge, action results, job outcomes, and atomic quota counters were read/written successfully.
- Persistent quota test: a session at its request limit returned HTTP 429 before a provider call; resetting records did not bypass the limit.

## End-to-end resolution checks

Final production resolution checks are recorded below after the public n8n callback update completes. They include proposing and confirming a cancellation, verifying the changed database record, replay rejection, cross-session rejection, chat memory, human escalation, sourced extraction, and the stricter voice lookup.

## Boundaries

- The microphone test uses synthesized speech as its deterministic input. It exercises the real browser and ElevenLabs audio path, not a human tester’s physical microphone or every browser/device combination.
- Provider connectivity checks do not prove future availability, balance, or latency.
- The configured n8n deployment runs on the owner’s PC behind its existing HTTPS tunnel. Docker, the PC, the tunnel, and the network must remain online. It is not an independently hosted always-on n8n service.
- Email delivery, payments, human staffing, customer accounts, and the fictional Northstar business are intentionally sandbox-only.
- No load, penetration, multi-region failover, or independent security audit has been claimed.

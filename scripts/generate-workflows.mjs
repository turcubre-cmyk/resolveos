import fs from "node:fs";
import path from "node:path";
const kinds = [
  "email",
  "chat",
  "voice",
  "knowledge",
  "lookup",
  "action",
  "escalation",
  "summary",
];
const names = [
  "Email support processing",
  "Live chat processing",
  "Voice agent tool execution",
  "Website crawling & knowledge extraction",
  "Customer & business record lookup",
  "Sandbox action execution",
  "Human escalation & ticket creation",
  "Conversation summary & activity logging",
];
const configured = process.argv.includes("--configure");
const dir = configured ? ".local/workflows" : "workflows";
fs.mkdirSync(dir, { recursive: true });
for (let i = 0; i < kinds.length; i++) {
  const kind = kinds[i];
  const credential = {
    httpHeaderAuth: {
      id: "ResolveOSServerAuth",
      name: "ResolveOS server authorization",
    },
  };
  const callback = configured
    ? process.env.RESOLVEOS_APP_URL
    : "https://YOUR_RESOLVEOS_APP.vercel.app";
  if (!callback) throw new Error("RESOLVEOS_APP_URL is required");
  const workflow = {
    id: `ResolveOS${kind[0].toUpperCase() + kind.slice(1)}01`,
    name: `ResolveOS — ${names[i]}`,
    nodes: [
      {
        id: "receive",
        name: "Secure webhook",
        type: "n8n-nodes-base.webhook",
        typeVersion: 2.1,
        position: [0, 0],
        webhookId: `resolveos-${kind}`,
        parameters: {
          httpMethod: "POST",
          path: `resolveos-${kind}`,
          authentication: "headerAuth",
          responseMode: "responseNode",
          options: {},
        },
        credentials: credential,
      },
      {
        id: "execute",
        name: "Execute authorized job",
        type: "n8n-nodes-base.httpRequest",
        typeVersion: 4.2,
        position: [280, 0],
        parameters: {
          method: "POST",
          url: `${callback}/api/internal/execute`,
          authentication: "genericCredentialType",
          genericAuthType: "httpHeaderAuth",
          sendBody: true,
          specifyBody: "json",
          jsonBody: `={{ JSON.stringify({ jobId: $json.body.jobId, kind: '${kind}', executionId: String($execution.id) }) }}`,
          options: { timeout: 85000 },
        },
        credentials: credential,
        retryOnFail: true,
        maxTries: 2,
        waitBetweenTries: 1000,
        onError: "continueRegularOutput",
      },
      {
        id: "respond",
        name: "Return actual result",
        type: "n8n-nodes-base.respondToWebhook",
        typeVersion: 1.4,
        position: [560, 0],
        parameters: {
          respondWith: "json",
          responseBody: "={{ $json }}",
          options: {},
        },
      },
    ],
    connections: {
      "Secure webhook": {
        main: [[{ node: "Execute authorized job", type: "main", index: 0 }]],
      },
      "Execute authorized job": {
        main: [[{ node: "Return actual result", type: "main", index: 0 }]],
      },
    },
    settings: {
      executionOrder: "v1",
      saveDataErrorExecution: "all",
      saveDataSuccessExecution: "all",
      executionTimeout: 100,
    },
    active: false,
    pinData: {},
    versionId: "d004359b-f3f8-4af0-812f-1e4f48c159b1",
  };
  fs.writeFileSync(
    path.join(dir, `${kind}.json`),
    JSON.stringify(workflow, null, 2) + "\n",
  );
}
if (configured) {
  if (!process.env.N8N_WEBHOOK_SECRET)
    throw new Error("N8N_WEBHOOK_SECRET is required");
  fs.writeFileSync(
    ".local/n8n-credentials.json",
    JSON.stringify([
      {
        id: "ResolveOSServerAuth",
        name: "ResolveOS server authorization",
        type: "httpHeaderAuth",
        data: {
          name: "x-resolveos-secret",
          value: process.env.N8N_WEBHOOK_SECRET,
        },
      },
    ]),
  );
}
console.log(
  `Prepared ${kinds.length} ${configured ? "configured" : "portable"} ResolveOS workflows.`,
);

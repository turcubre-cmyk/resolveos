import fs from "node:fs";
const base = process.env.BASE_URL || "http://localhost:3000";
let cookie = "";
async function call(path, body, method = body ? "POST" : "GET") {
  const r = await fetch(base + path, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (r.headers.get("set-cookie"))
    cookie = r.headers.get("set-cookie").split(";")[0];
  const j = await r.json();
  return { status: r.status, data: j };
}
const session = await call("/api/session");
if (session.status !== 200) throw new Error("Session setup failed");
const health = await call("/api/health", {});
console.log("Connectivity:", JSON.stringify(health.data.integrations));
const start = await call("/api/knowledge", {
  operation: "start",
  url: "https://example.com",
});
console.log("Crawl start:", JSON.stringify(start));
if (start.status !== 200) process.exit(1);
const id = start.data.result.crawlId;
for (let i = 0; i < 20; i++) {
  await new Promise((r) => setTimeout(r, 6000));
  const poll = await call("/api/knowledge", { operation: "poll", crawlId: id });
  console.log("Crawl poll:", JSON.stringify(poll));
  if (poll.data.result?.status === "IMPORTED") break;
  if (
    poll.status !== 200 ||
    ["IMPORT_FAILED", "FAILED", "ABORTED", "TIMED-OUT"].includes(
      poll.data.result?.status,
    )
  )
    process.exit(1);
}
const snap = await call("/api/session");
console.log(
  "Extracted entries:",
  JSON.stringify(
    snap.data.workspace.knowledge.filter((k) => k.kind === "website"),
  ),
);
if (!snap.data.workspace.knowledge.some((k) => k.kind === "website"))
  throw new Error("No sourced website knowledge was imported");
const answer = await call("/api/support", {
  channel: "chat",
  message:
    "What is the purpose of the example.com domain according to the extracted website?",
});
console.log("Knowledge question:", answer.status);
const final = await call("/api/session");
console.log(
  "Knowledge reply:",
  final.data.workspace.conversations[0]?.messages.at(-1)?.content,
);
fs.mkdirSync(".local", { recursive: true });
fs.writeFileSync(
  ".local/integration-check.json",
  JSON.stringify(
    {
      health: health.data,
      crawl: snap.data.workspace.crawls,
      knowledge: snap.data.workspace.knowledge.filter(
        (k) => k.kind === "website",
      ),
      conversation: final.data.workspace.conversations[0],
    },
    null,
    2,
  ),
);

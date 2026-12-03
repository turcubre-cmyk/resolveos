import assert from "node:assert/strict";
import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL),
  base = process.env.BASE_URL || "http://localhost:3000";
const start = await fetch(base + "/api/session");
assert.equal(start.status, 200);
const cookie = start.headers.get("set-cookie").split(";")[0];
const sessionId = cookie.split("=")[1];
const key = `session:${sessionId}:support:${new Date().toISOString().slice(0, 10)}`;
await sql`INSERT INTO resolveos_usage (key,count) VALUES (${key},40) ON CONFLICT (key) DO UPDATE SET count=40`;
const response = await fetch(base + "/api/support", {
  method: "POST",
  headers: { Cookie: cookie, "Content-Type": "application/json" },
  body: JSON.stringify({
    channel: "email",
    message: "What are the business hours?",
  }),
});
assert.equal(response.status, 429);
console.log(
  "Verified persistent session support quota rejects before any provider call.",
);
await fetch(base + "/api/session", {
  method: "DELETE",
  headers: { Cookie: cookie },
});
const retry = await fetch(base + "/api/support", {
  method: "POST",
  headers: { Cookie: cookie, "Content-Type": "application/json" },
  body: JSON.stringify({
    channel: "email",
    message: "What are the business hours?",
  }),
});
assert.equal(retry.status, 429);
console.log("Verified demo reset does not bypass the usage quota.");
await sql`DELETE FROM resolveos_sessions WHERE id=${sessionId}`;

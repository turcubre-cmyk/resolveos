import "server-only";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import { AppError, fetchJson } from "./errors";

export type JobKind =
  | "email"
  | "chat"
  | "voice"
  | "knowledge"
  | "lookup"
  | "action"
  | "escalation"
  | "summary";
export function verifyInternal(req: Request) {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  const provided = req.headers.get("x-resolveos-secret") || "";
  if (
    !secret ||
    provided.length !== secret.length ||
    !timingSafeEqual(Buffer.from(provided), Buffer.from(secret))
  )
    throw new AppError(401, "Server authorization failed.");
}
export async function runWorkflow(
  sessionId: string,
  kind: JobKind,
  payload: unknown,
) {
  const base = process.env.N8N_BASE_URL;
  if (!base || !process.env.N8N_WEBHOOK_SECRET)
    throw new AppError(
      503,
      "n8n is not configured. Set N8N_BASE_URL and N8N_WEBHOOK_SECRET on the server.",
      "configuration",
    );
  const jobId = randomUUID();
  await sql()`INSERT INTO resolveos_jobs (id,session_id,kind,payload) VALUES (${jobId},${sessionId},${kind},${JSON.stringify(payload)}::jsonb)`;
  try {
    const result = (await fetchJson(
      `${base.replace(/\/$/, "")}/webhook/resolveos-${kind}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-resolveos-secret": process.env.N8N_WEBHOOK_SECRET,
        },
        body: JSON.stringify({ jobId }),
      },
      80000,
    )) as {
      ok?: boolean;
      error?: string;
      result?: unknown;
      executionId?: string;
    };
    if (!result.ok)
      throw new AppError(
        502,
        result.error || "The n8n workflow did not complete successfully.",
      );
    return result;
  } catch (error) {
    // A network timeout may happen after a committed action: inspect the durable job before reporting failure.
    const rows =
      await sql()`SELECT state,result FROM resolveos_jobs WHERE id=${jobId}`;
    if (rows[0]?.state === "done") return { ok: true, result: rows[0].result };
    if (rows[0]?.state === "pending")
      await sql()`UPDATE resolveos_jobs SET state='failed',error='n8n could not be reached' WHERE id=${jobId} AND state='pending'`;
    throw error;
  }
}

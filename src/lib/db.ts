import "server-only";
import { neon } from "@neondatabase/serverless";
import { randomUUID, createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { seedWorkspace } from "./seed";
import type { Workspace } from "./types";
import { AppError } from "./errors";

export const LIMITS = { requests: 40, voiceSeconds: 180, crawls: 2 };
export function sql() {
  if (!process.env.DATABASE_URL)
    throw new AppError(
      503,
      "Persistent storage is not configured. Set DATABASE_URL on the server.",
      "configuration",
    );
  return neon(process.env.DATABASE_URL);
}
export async function session(create = true) {
  const jar = await cookies();
  const value = jar.get("resolveos_session")?.value;
  const db = sql();
  if (value && /^[0-9a-f-]{36}$/.test(value)) {
    const rows =
      await db`SELECT id, expires_at FROM resolveos_sessions WHERE id=${value} AND expires_at>now()`;
    if (rows[0])
      return {
        id: rows[0].id as string,
        expiresAt: new Date(rows[0].expires_at).toISOString(),
      };
  }
  if (!create)
    throw new AppError(
      401,
      "Your demo session has expired. Reload to start a new one.",
    );
  const incoming = await headers();
  const ip =
    incoming.get("x-vercel-forwarded-for")?.split(",")[0] ||
    incoming.get("x-forwarded-for")?.split(",")[0] ||
    "local";
  const fingerprint = createHash("sha256")
    .update(ip + (process.env.N8N_WEBHOOK_SECRET || "local"))
    .digest("hex")
    .slice(0, 32);
  const sessionBucket = `new_sessions:${fingerprint}:${new Date().toISOString().slice(0, 10)}`;
  const counts =
    await db`INSERT INTO resolveos_usage (key,count) VALUES (${sessionBucket},1) ON CONFLICT (key) DO UPDATE SET count=resolveos_usage.count+1 RETURNING count`;
  if (Number(counts[0].count) > 100)
    throw new AppError(
      429,
      "Too many new demo sessions from this connection. Please return tomorrow.",
      "usage_limit",
    );
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + 86400000).toISOString();
  await db`INSERT INTO resolveos_sessions (id,data,expires_at) VALUES (${id},${JSON.stringify(seedWorkspace())}::jsonb,${expiresAt})`;
  jar.set("resolveos_session", id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 86400,
  });
  return { id, expiresAt };
}
export async function readWorkspace(id: string): Promise<Workspace> {
  const rows =
    await sql()`SELECT data FROM resolveos_sessions WHERE id=${id} AND expires_at>now()`;
  if (!rows[0])
    throw new AppError(
      401,
      "Your demo session has expired. Reload to start again.",
    );
  return rows[0].data as Workspace;
}
export async function saveWorkspace(id: string, data: Workspace) {
  data.events = data.events.slice(-400);
  await sql()`UPDATE resolveos_sessions SET data=${JSON.stringify(data)}::jsonb WHERE id=${id} AND expires_at>now()`;
}
export async function withWorkspace<T>(
  id: string,
  fn: (w: Workspace) => Promise<T>,
): Promise<T> {
  const lock = randomUUID();
  const rows =
    await sql()`UPDATE resolveos_sessions SET lock_id=${lock},busy_until=now()+interval '100 seconds' WHERE id=${id} AND expires_at>now() AND (busy_until IS NULL OR busy_until<now()) RETURNING id`;
  if (!rows.length)
    throw new AppError(
      409,
      "Another operation is still running in this session. Please wait a moment.",
      "session_busy",
    );
  try {
    const w = await readWorkspace(id);
    const result = await fn(w);
    await saveWorkspace(id, w);
    return result;
  } finally {
    await sql()`UPDATE resolveos_sessions SET busy_until=NULL,lock_id=NULL WHERE id=${id} AND lock_id=${lock}`;
  }
}
export function assertOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (origin) {
    let supplied: URL;
    try {
      supplied = new URL(origin);
    } catch {
      throw new AppError(403, "Invalid request origin.");
    }
    // Next.js can normalize req.url to its listening address (for example 0.0.0.0).
    // Compare the browser origin with the public Host and proxy protocol instead.
    const host = req.headers.get("host") || new URL(req.url).host;
    const protocol = (
      req.headers.get("x-forwarded-proto") ||
      new URL(req.url).protocol.replace(":", "")
    )
      .split(",")[0]
      .trim();
    if (supplied.host !== host || supplied.protocol !== protocol + ":")
      throw new AppError(403, "This request did not originate from ResolveOS.");
  }
  const length = Number(req.headers.get("content-length") || 0);
  if (length > 24000) throw new AppError(413, "Request is too large.");
}
export async function consume(id: string, req: Request, kind = "support") {
  const ip =
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0] ||
    req.headers.get("x-forwarded-for")?.split(",")[0] ||
    "local";
  const fingerprint = createHash("sha256")
    .update(ip + (process.env.N8N_WEBHOOK_SECRET || "local"))
    .digest("hex")
    .slice(0, 32);
  const day = new Date().toISOString().slice(0, 10);
  const buckets = [
    {
      key: `global:${kind}:${day}`,
      limit: kind === "crawl" ? 20 : kind === "voice" ? 40 : 600,
    },
    {
      key: `ip:${fingerprint}:${kind}:${day}`,
      limit: kind === "crawl" ? 4 : kind === "voice" ? 6 : 80,
    },
    {
      key: `session:${id}:${kind}:${day}`,
      limit:
        kind === "crawl"
          ? LIMITS.crawls
          : kind === "voice"
            ? 3
            : LIMITS.requests,
    },
  ];
  for (const b of buckets) {
    const r =
      await sql()`INSERT INTO resolveos_usage (key,count) VALUES (${b.key},1) ON CONFLICT (key) DO UPDATE SET count=resolveos_usage.count+1 RETURNING count`;
    if (Number(r[0].count) > b.limit)
      throw new AppError(
        429,
        "The demo usage allowance has been reached. Please try again tomorrow.",
        "usage_limit",
      );
  }
}

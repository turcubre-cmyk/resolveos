import { NextResponse } from "next/server";
import { assertOrigin, session, consume, sql } from "@/lib/db";
import { publicError } from "@/lib/errors";
export const maxDuration = 30;
export async function POST(req: Request) {
  try {
    assertOrigin(req);
    const s = await session(false);
    await consume(s.id, req, "health");
    const checks = [
      {
        name: "Groq",
        url: "https://api.groq.com/openai/v1/models",
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        configured: !!process.env.GROQ_API_KEY,
      },
      {
        name: "ElevenLabs",
        url: `https://api.elevenlabs.io/v1/convai/agents/${process.env.ELEVENLABS_AGENT_ID}`,
        headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY || "" },
        configured: !!(
          process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_AGENT_ID
        ),
      },
      {
        name: "Apify",
        url: "https://api.apify.com/v2/users/me",
        headers: { Authorization: `Bearer ${process.env.APIFY_API_TOKEN}` },
        configured: !!process.env.APIFY_API_TOKEN,
      },
      {
        name: "n8n",
        url: `${process.env.N8N_BASE_URL?.replace(/\/$/, "")}/healthz`,
        headers: {},
        configured: !!process.env.N8N_BASE_URL,
      },
    ];
    const integrations = await Promise.all(
      checks.map(async (c) => {
        if (!c.configured)
          return {
            name: c.name,
            status: "not configured",
            detail: "Server environment configuration is missing.",
          };
        try {
          const r = await fetch(c.url, {
            headers: c.headers as HeadersInit,
            signal: AbortSignal.timeout(10000),
            cache: "no-store",
          });
          return {
            name: c.name,
            status: r.ok ? "connected" : "error",
            detail: r.ok
              ? c.name === "n8n"
                ? "HTTPS health endpoint responded. Workflow execution is checked separately."
                : "Provider API responded successfully."
              : `Provider returned HTTP ${r.status}.`,
          };
        } catch {
          return {
            name: c.name,
            status: "error",
            detail: "Connection failed or timed out.",
          };
        }
      }),
    );
    try {
      await sql()`SELECT 1`;
      integrations.push({
        name: "Postgres",
        status: "connected",
        detail: "Persistent database responded successfully.",
      });
    } catch {
      integrations.push({
        name: "Postgres",
        status: "error",
        detail: "Database query failed.",
      });
    }
    return NextResponse.json({ integrations });
  } catch (e) {
    const x = publicError(e);
    return NextResponse.json(x.body, { status: x.status });
  }
}

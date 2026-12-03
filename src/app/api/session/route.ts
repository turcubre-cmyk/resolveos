import { NextResponse } from "next/server";
import {
  session,
  readWorkspace,
  LIMITS,
  assertOrigin,
  withWorkspace,
} from "@/lib/db";
import { seedWorkspace } from "@/lib/seed";
import { publicError } from "@/lib/errors";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const s = await session();
    return NextResponse.json(
      {
        workspace: await readWorkspace(s.id),
        sessionExpiresAt: s.expiresAt,
        limits: LIMITS,
        integrations: [
          {
            name: "Groq",
            configured: !!process.env.GROQ_API_KEY,
            description: "Reasoning, classification & responses",
          },
          {
            name: "n8n",
            configured: !!(
              process.env.N8N_BASE_URL && process.env.N8N_WEBHOOK_SECRET
            ),
            description: "Secure workflow orchestration",
          },
          {
            name: "ElevenLabs",
            configured: !!(
              process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_AGENT_ID
            ),
            description: "Real-time voice conversations",
          },
          {
            name: "Apify",
            configured: !!process.env.APIFY_API_TOKEN,
            description: "Public website extraction",
          },
          {
            name: "Postgres",
            configured: !!process.env.DATABASE_URL,
            description: "Isolated, persistent sandbox storage",
          },
        ],
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    const x = publicError(e);
    return NextResponse.json(x.body, { status: x.status });
  }
}
export async function DELETE(req: Request) {
  try {
    assertOrigin(req);
    const s = await session(false);
    await withWorkspace(s.id, async (w) => {
      Object.assign(w, seedWorkspace());
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const x = publicError(e);
    return NextResponse.json(x.body, { status: x.status });
  }
}

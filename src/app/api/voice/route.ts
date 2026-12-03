import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import {
  assertOrigin,
  session,
  consume,
  withWorkspace,
  readWorkspace,
  LIMITS,
} from "@/lib/db";
import { AppError, fetchJson, publicError } from "@/lib/errors";
import { newConversation, event } from "@/lib/engine";
import { actionSchema } from "@/lib/groq";
import { runWorkflow } from "@/lib/orchestrator";
export const maxDuration = 120;
const schema = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("start") }).strict(),
  z
    .object({
      operation: z.literal("tool"),
      conversationId: z.uuid(),
      action: actionSchema.optional(),
      knowledgeQuery: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      operation: z.literal("end"),
      conversationId: z.uuid(),
      providerConversationId: z.string().max(120),
      transcript: z
        .array(
          z
            .object({
              role: z.enum(["user", "assistant"]),
              content: z.string().max(5000),
            })
            .strict(),
        )
        .max(100),
    })
    .strict(),
]);
export async function POST(req: Request) {
  try {
    assertOrigin(req);
    const b = schema.parse(await req.json());
    const s = await session(false);
    if (b.operation === "start") {
      if (!process.env.ELEVENLABS_API_KEY || !process.env.ELEVENLABS_AGENT_ID)
        throw new AppError(
          503,
          "ElevenLabs voice is not configured. Set ELEVENLABS_API_KEY and ELEVENLABS_AGENT_ID on the server.",
          "configuration",
        );
      await consume(s.id, req, "voice");
      const raw = await fetchJson(
        `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(process.env.ELEVENLABS_AGENT_ID)}`,
        { headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY } },
        15000,
      );
      const { signed_url } = z
        .object({ signed_url: z.string().url() })
        .parse(raw);
      const c = await withWorkspace(s.id, async (w) => {
        const c = newConversation("voice", "Voice support conversation");
        c.messages = [];
        c.status = "open";
        w.conversations.unshift(c);
        await event(s.id, w, c.id, "Voice authorization issued", {
          maxDurationSeconds: LIMITS.voiceSeconds,
        });
        return c;
      });
      return NextResponse.json({
        signedUrl: signed_url,
        conversationId: c.id,
        maxDurationSeconds: LIMITS.voiceSeconds,
      });
    }
    await consume(s.id, req, "voice_tool");
    if (b.operation === "tool") {
      if (!b.action && !b.knowledgeQuery)
        throw new AppError(
          400,
          "A tool action or knowledge query is required.",
        );
      const w = await readWorkspace(s.id);
      const c = w.conversations.find(
        (c) => c.id === b.conversationId && c.channel === "voice",
      );
      if (!c || Date.now() - Date.parse(c.createdAt) > 185000)
        throw new AppError(403, "This voice session has ended.");
      return NextResponse.json(
        await runWorkflow(
          s.id,
          b.action &&
            [
              "lookup_customer",
              "lookup_order",
              "lookup_reservation",
              "check_order_status",
            ].includes(b.action.name)
            ? "lookup"
            : "voice",
          b,
        ),
      );
    }
    await withWorkspace(s.id, async (w) => {
      const c = w.conversations.find(
        (c) => c.id === b.conversationId && c.channel === "voice",
      );
      if (!c) throw new AppError(404, "Voice conversation not found.");
      if (c.providerConversationId)
        throw new AppError(409, "This voice transcript was already saved.");
      c.providerConversationId = b.providerConversationId;
      c.messages = b.transcript.map((m) => ({
        ...m,
        id: randomUUID(),
        at: new Date().toISOString(),
      }));
      c.durationMs = Math.min(
        Date.now() - Date.parse(c.createdAt),
        LIMITS.voiceSeconds * 1000,
      );
      c.updatedAt = new Date().toISOString();
      await event(s.id, w, c.id, "Voice conversation ended", {
        providerConversationId: b.providerConversationId,
        messages: b.transcript.length,
        transcriptSource: "ElevenLabs browser SDK",
      });
    });
    return NextResponse.json(
      await runWorkflow(s.id, "summary", { conversationId: b.conversationId }),
    );
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json(
        { error: "Invalid voice request." },
        { status: 400 },
      );
    const x = publicError(e);
    return NextResponse.json(x.body, { status: x.status });
  }
}

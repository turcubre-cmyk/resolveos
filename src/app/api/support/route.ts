import { NextResponse } from "next/server";
import { z } from "zod";
import { session, consume, assertOrigin, withWorkspace } from "@/lib/db";
import { AppError, publicError } from "@/lib/errors";
import { newConversation, event } from "@/lib/engine";
import { runWorkflow } from "@/lib/orchestrator";
import { randomUUID } from "node:crypto";
export const maxDuration = 120;
const schema = z
  .object({
    channel: z.enum(["email", "chat"]),
    message: z.string().trim().min(2).max(3000),
    conversationId: z.uuid().optional(),
  })
  .strict();
export async function POST(req: Request) {
  try {
    assertOrigin(req);
    const input = schema.parse(await req.json());
    const s = await session(false);
    await consume(s.id, req);
    const cId = await withWorkspace(s.id, async (w) => {
      if (w.conversations.length >= 80)
        throw new AppError(
          429,
          "This sandbox has reached its conversation limit. Reset the demo to clear records.",
        );
      if (input.conversationId) {
        const c = w.conversations.find(
          (c) => c.id === input.conversationId && c.channel === input.channel,
        );
        if (!c)
          throw new AppError(404, "Conversation not found in this session.");
        if (c.messages.length >= 60)
          throw new AppError(429, "Start a new conversation to continue.");
        c.messages.push({
          id: randomUUID(),
          role: "user",
          content: input.message,
          at: new Date().toISOString(),
        });
        c.status = "processing";
        await event(s.id, w, c.id, "Request received", {
          channel: input.channel,
          characters: input.message.length,
        });
        return c.id;
      }
      const c = newConversation(input.channel, input.message);
      const matched = w.customers.find((x) =>
        input.message.toLowerCase().includes(x.name.toLowerCase()),
      );
      if (matched) c.customer = matched.name;
      w.conversations.unshift(c);
      await event(s.id, w, c.id, "Request received", {
        channel: input.channel,
        characters: input.message.length,
      });
      return c.id;
    });
    try {
      const r = await runWorkflow(s.id, input.channel, { conversationId: cId });
      return NextResponse.json({ ...r, conversationId: cId });
    } catch (e) {
      await withWorkspace(s.id, async (w) => {
        const c = w.conversations.find((c) => c.id === cId);
        if (c && c.status === "processing") {
          c.status = "failed";
          await event(
            s.id,
            w,
            c.id,
            "Orchestration failed",
            {
              error:
                e instanceof AppError
                  ? e.message
                  : "n8n execution could not finish.",
            },
            "error",
          );
        }
      }).catch(() => {});
      throw e;
    }
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json(
        { error: "Enter a valid message of 2–3,000 characters." },
        { status: 400 },
      );
    const x = publicError(e);
    return NextResponse.json(x.body, { status: x.status });
  }
}

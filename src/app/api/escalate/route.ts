import { NextResponse } from "next/server";
import { z } from "zod";
import { assertOrigin, consume, session } from "@/lib/db";
import { publicError } from "@/lib/errors";
import { runWorkflow } from "@/lib/orchestrator";
export const maxDuration = 120;
export async function POST(req: Request) {
  try {
    assertOrigin(req);
    const b = z
      .object({ conversationId: z.uuid(), reason: z.string().min(2).max(500) })
      .strict()
      .parse(await req.json());
    const s = await session(false);
    await consume(s.id, req);
    return NextResponse.json(await runWorkflow(s.id, "escalation", b));
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json(
        { error: "Select a conversation to escalate." },
        { status: 400 },
      );
    const x = publicError(e);
    return NextResponse.json(x.body, { status: x.status });
  }
}

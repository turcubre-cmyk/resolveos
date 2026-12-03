import { NextResponse } from "next/server";
import { z } from "zod";
import { assertOrigin, session, consume } from "@/lib/db";
import { publicError } from "@/lib/errors";
import { runWorkflow } from "@/lib/orchestrator";
export const maxDuration = 120;
export async function POST(req: Request) {
  try {
    assertOrigin(req);
    const body = z
      .object({
        conversationId: z.uuid(),
        proposalId: z.uuid(),
        approve: z.boolean(),
      })
      .strict()
      .parse(await req.json());
    const s = await session(false);
    await consume(s.id, req);
    return NextResponse.json(await runWorkflow(s.id, "action", body));
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json(
        { error: "Invalid action confirmation." },
        { status: 400 },
      );
    const x = publicError(e);
    return NextResponse.json(x.body, { status: x.status });
  }
}

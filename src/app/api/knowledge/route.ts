import { NextResponse } from "next/server";
import { z } from "zod";
import { assertOrigin, session, consume } from "@/lib/db";
import { publicError } from "@/lib/errors";
import { validateCrawlUrl } from "@/lib/apify";
import { runWorkflow } from "@/lib/orchestrator";
export const maxDuration = 120;
export async function POST(req: Request) {
  try {
    assertOrigin(req);
    const b = z
      .discriminatedUnion("operation", [
        z
          .object({ operation: z.literal("start"), url: z.string().max(500) })
          .strict(),
        z.object({ operation: z.literal("poll"), crawlId: z.uuid() }).strict(),
      ])
      .parse(await req.json());
    const s = await session(false);
    if (b.operation === "start") {
      validateCrawlUrl(b.url);
      await consume(s.id, req, "crawl");
    } else await consume(s.id, req, "crawl_poll");
    return NextResponse.json(await runWorkflow(s.id, "knowledge", b));
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json(
        { error: "Invalid extraction request." },
        { status: 400 },
      );
    const x = publicError(e);
    return NextResponse.json(x.body, { status: x.status });
  }
}

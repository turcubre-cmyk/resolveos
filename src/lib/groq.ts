import "server-only";
import { z } from "zod";
import { AppError, fetchJson } from "./errors";

export const actionSchema = z
  .object({
    name: z.enum([
      "lookup_customer",
      "lookup_order",
      "lookup_reservation",
      "check_order_status",
      "update_booking",
      "cancel_booking",
      "update_customer_details",
      "create_support_ticket",
      "resend_confirmation",
      "check_refund_eligibility",
      "escalate_to_human",
    ]),
    recordId: z.string().max(80),
    value: z.string().max(500),
  })
  .strict();
export const decisionSchema = z
  .object({
    intent: z.string().max(100),
    priority: z.enum(["low", "normal", "high", "urgent"]),
    complexity: z.enum(["simple", "moderate", "complex"]),
    summary: z.string().max(500),
    needsHuman: z.boolean(),
    needsMoreInfo: z.boolean(),
    actions: z.array(actionSchema).max(3),
  })
  .strict();
export async function groq(
  messages: { role: string; content: string }[],
  json = false,
): Promise<string> {
  if (!process.env.GROQ_API_KEY)
    throw new AppError(
      503,
      "Groq is not configured. Add GROQ_API_KEY to the server environment.",
      "configuration",
    );
  const raw = await fetchJson(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages,
        temperature: 0.2,
        max_completion_tokens: 1800,
        ...(json ? { response_format: { type: "json_object" } } : {}),
      }),
    },
    25000,
  );
  const result = z
    .object({
      choices: z.array(
        z.object({ message: z.object({ content: z.string().nullable() }) }),
      ),
    })
    .parse(raw);
  const content = result.choices[0]?.message.content;
  if (!content)
    throw new AppError(502, "Groq returned an empty response. Please retry.");
  return content;
}

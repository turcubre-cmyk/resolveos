import { test, expect, chromium } from "@playwright/test";
import path from "node:path";
test("real ElevenLabs microphone transport, transcript, tools and summary", async () => {
  test.skip(
    process.env.RUN_VOICE_TEST !== "1",
    "Opt-in real service test; requires generated speech fixture and provider allowance.",
  );
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${path.resolve(".local/voice-test.wav")}`,
    ],
  });
  const context = await browser.newContext({
    permissions: ["microphone"],
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  await page.goto(
    (process.env.BASE_URL || "http://localhost:3000") + "/workspace/voice",
  );
  await page.getByRole("button", { name: "Start voice conversation" }).click();
  await expect(
    page.getByRole("button", { name: "End conversation" }),
  ).toBeVisible({ timeout: 45000 });
  await expect(page.locator(".voice-line.assistant")).not.toHaveCount(0, {
    timeout: 60000,
  });
  await expect
    .poll(
      async () => {
        const r = await page.request.get("/api/session");
        const j = await r.json();
        return (
          j.workspace.conversations
            .find((c: { channel: string }) => c.channel === "voice")
            ?.actions.filter(
              (a: { after?: { id?: string } }) => a.after?.id === "RES-2041",
            ).length || 0
        );
      },
      { timeout: 90000, intervals: [3000] },
    )
    .toBeGreaterThan(0);
  await page.screenshot({
    path: "artifacts/voice-connected.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "End conversation" }).click();
  await expect(
    page.getByRole("heading", { name: "Conversation summary", exact: true }),
  ).toBeVisible({ timeout: 60000 });
  const j = await (await page.request.get("/api/session")).json();
  const c = j.workspace.conversations.find(
    (c: { channel: string }) => c.channel === "voice",
  );
  expect(c.providerConversationId).toBeTruthy();
  expect(c.summary).toBeTruthy();
  expect(c.messages.length).toBeGreaterThan(1);
  expect(c.actions.length).toBeGreaterThan(0);
  await context.close();
  await browser.close();
});

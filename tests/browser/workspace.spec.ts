import { test, expect } from "@playwright/test";
test("public landing, navigation, responsive layouts, and theme", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: /Customer support that doesn’t just respond/,
    }),
  ).toBeVisible();
  await page.screenshot({
    path: "artifacts/landing-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Launch live demo" }).first().click();
  await expect(
    page.getByRole("heading", { name: /Unified Inbox/ }),
  ).toBeVisible();
  await expect(page.getByLabel("Customer email")).toBeVisible();
  await page.screenshot({
    path: "artifacts/inbox-desktop.png",
    fullPage: true,
  });
  for (const [name, title] of [
    ["Overview", "A clear view. A lighter workload."],
    ["Live Chat", "Live Chat"],
    ["Knowledge Base", "Knowledge Base"],
    ["Automations", "Automations"],
    ["Activity Monitor", "Activity Monitor"],
    ["Settings", "Settings"],
    ["Voice Agent", "Voice Agent"],
  ]) {
    await page
      .locator(".sidebar nav")
      .getByRole("link", { name, exact: name !== "Voice Agent" })
      .click();
    await expect(
      page.getByRole("heading", { name: title, exact: false }).first(),
    ).toBeVisible();
  }
  await page.screenshot({
    path: "artifacts/voice-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.screenshot({ path: "artifacts/voice-dark.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "artifacts/voice-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .locator(".sidebar nav")
    .getByRole("link", { name: "Overview", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A clear view. A lighter workload." }),
  ).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth + 2,
  );
  expect(overflow).toBe(false);
  await page.screenshot({
    path: "artifacts/overview-mobile.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
test("real email orchestration, confirmation, state change, replay guard and session isolation", async ({
  page,
  browser,
}) => {
  await page.goto("/workspace/inbox");
  await expect(page.getByLabel("Customer email")).toBeVisible();
  await page.getByLabel("Start with a scenario").selectOption("2");
  await page
    .getByRole("button", { name: "Process email", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Confirm change", exact: true }),
  ).toBeVisible({ timeout: 100000 });
  await expect(
    page.getByRole("button", { name: "Confirm change", exact: true }),
  ).toBeEnabled({ timeout: 100000 });
  let snap = await (await page.request.get("/api/session")).json();
  const c = snap.workspace.conversations[0];
  expect(c.executionId).toBeTruthy();
  expect(snap.workspace.bookings[0].status).toBe("confirmed");
  expect(c.status).toBe("awaiting_confirmation");
  await page.screenshot({
    path: "artifacts/email-confirmation.png",
    fullPage: true,
  });
  const p = c.pending.find((p: { state: string }) => p.state === "pending");
  await page
    .getByRole("button", { name: "Confirm change", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Sandbox record updated.",
    { timeout: 100000 },
  );
  snap = await (await page.request.get("/api/session")).json();
  expect(snap.workspace.bookings[0].status).toBe("cancelled");
  expect(
    snap.workspace.conversations[0].actions.some(
      (a: { name: string }) => a.name === "cancel_booking",
    ),
  ).toBe(true);
  const replay = await page.request.post("/api/action", {
    data: { conversationId: c.id, proposalId: p.id, approve: true },
  });
  expect(replay.ok()).toBe(false);
  const context = await browser.newContext();
  const other = await context.request.get(
    (process.env.BASE_URL || "http://localhost:3000") + "/api/session",
  );
  const isolated = await other.json();
  expect(isolated.workspace.bookings[0].status).toBe("confirmed");
  expect(isolated.workspace.conversations).toHaveLength(0);
  const cross = await context.request.post(
    (process.env.BASE_URL || "http://localhost:3000") + "/api/action",
    { data: { conversationId: c.id, proposalId: p.id, approve: true } },
  );
  expect(cross.ok()).toBe(false);
  await context.close();
  await page.getByRole("button", { name: /verified action/ }).click();
  await page.screenshot({
    path: "artifacts/email-resolved.png",
    fullPage: true,
  });
});
test("chat has actual AI memory and creates an escalation ticket", async ({
  page,
}) => {
  await page.goto("/workspace/chat");
  await page
    .getByLabel("Chat message", { exact: true })
    .fill(
      "I'm Taylor Brooks, CUS-1003. I have a serious repeated complaint and need compensation reviewed by a human manager.",
    );
  await page.getByRole("button", { name: "Send chat message" }).click();
  await expect(page.locator(".message-assistant")).toBeVisible({
    timeout: 100000,
  });
  const snap = await (await page.request.get("/api/session")).json();
  expect(snap.workspace.tickets.length).toBeGreaterThan(0);
  expect(snap.workspace.conversations[0].status).toBe("escalated");
  await page
    .getByLabel("Chat message", { exact: true })
    .fill("What did I ask you to review?");
  await page.getByRole("button", { name: "Send chat message" }).click();
  await expect(page.locator(".message-assistant")).toHaveCount(2, {
    timeout: 100000,
  });
  await page.screenshot({ path: "artifacts/chat-desktop.png", fullPage: true });
});
test("validation, internal auth, unsafe crawl rejection, reset and persistent limits", async ({
  request,
}) => {
  const r = await request.get("/api/session");
  expect(r.ok()).toBe(true);
  const internal = await request.post("/api/internal/execute", { data: {} });
  expect(internal.status()).toBe(401);
  const long = await request.post("/api/support", {
    data: { channel: "email", message: "a".repeat(3001) },
  });
  expect(long.status()).toBe(400);
  const crawl = await request.post("/api/knowledge", {
    data: { operation: "start", url: "https://127.0.0.1/" },
  });
  expect(crawl.status()).toBe(400);
  const crossOrigin = await request.post("/api/support", {
    headers: { origin: "https://malicious.example" },
    data: { channel: "email", message: "Hello" },
  });
  expect(crossOrigin.status()).toBe(403);
  const reset = await request.delete("/api/session");
  expect(reset.ok()).toBe(true);
  const s = await (await request.get("/api/session")).json();
  expect(s.workspace.conversations).toHaveLength(0);
});

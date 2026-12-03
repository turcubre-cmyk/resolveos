import { test } from "node:test";
import assert from "node:assert/strict";
import { seedWorkspace } from "../src/lib/seed";
import { executeAction, validateAction } from "../src/lib/actions";
import type { Conversation } from "../src/lib/types";
function conversation(): Conversation {
  return {
    id: "test",
    channel: "email",
    subject: "Test request",
    customer: "Alex",
    status: "open",
    priority: "normal",
    intent: "",
    complexity: "",
    summary: "",
    messages: [],
    actions: [],
    pending: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    durationMs: 0,
  };
}
test("cancellation requires explicit confirmation, persists actual before/after, and cannot repeat", () => {
  const w = seedWorkspace(),
    c = conversation(),
    a = { name: "cancel_booking" as const, recordId: "RES-2041", value: "" };
  assert.throws(() => executeAction(w, c, a), /confirmation/);
  assert.equal(w.bookings[0].status, "confirmed");
  const r = executeAction(w, c, a, true);
  assert.equal(w.bookings[0].status, "cancelled");
  assert.equal((r.before as { status: string }).status, "confirmed");
  assert.equal((r.after as { status: string }).status, "cancelled");
  assert.throws(() => executeAction(w, c, a, true), /already cancelled/);
});
test("booking changes enforce date bounds and cancellation policy", () => {
  const w = seedWorkspace();
  assert.throws(
    () =>
      validateAction(w, {
        name: "update_booking",
        recordId: "RES-2041",
        value: "2020-01-01T10:00",
      }),
    /date/,
  );
  w.bookings[0].date = new Date(Date.now() + 3600000).toISOString();
  assert.throws(
    () =>
      executeAction(
        w,
        conversation(),
        { name: "cancel_booking", recordId: "RES-2041", value: "" },
        true,
      ),
    /24 hours/,
  );
});
test("separate workspaces isolate record mutations", () => {
  const a = seedWorkspace(),
    b = seedWorkspace();
  executeAction(
    a,
    conversation(),
    { name: "cancel_booking", recordId: "RES-2041", value: "" },
    true,
  );
  assert.equal(a.bookings[0].status, "cancelled");
  assert.equal(b.bookings[0].status, "confirmed");
});
test("resend confirmation creates a sandbox delivery, never external mail", () => {
  const w = seedWorkspace(),
    c = conversation();
  const r = executeAction(w, c, {
    name: "resend_confirmation",
    recordId: "RES-2041",
    value: "",
  });
  assert.equal(w.deliveries.length, 1);
  assert.match(w.deliveries[0].content, /No external email was sent/);
  assert.equal(r.outcome, "Confirmation delivered to sandbox outbox");
  assert.throws(
    () =>
      executeAction(w, c, {
        name: "resend_confirmation",
        recordId: "RES-DOESNOTEXIST",
        value: "",
      }),
    /No matching/,
  );
});
test("refund checks never issue payments", () => {
  const w = seedWorkspace(),
    c = conversation();
  const r = executeAction(w, c, {
    name: "check_refund_eligibility",
    recordId: "ORD-1043",
    value: "",
  });
  assert.equal((r.after as { eligible: boolean }).eligible, true);
  assert.equal((r.after as { paymentIssued: boolean }).paymentIssued, false);
  const t = executeAction(w, c, {
    name: "check_refund_eligibility",
    recordId: "ORD-1042",
    value: "",
  });
  assert.equal((t.after as { eligible: boolean }).eligible, false);
});
test("human escalation persists a single ticket for the conversation", () => {
  const w = seedWorkspace(),
    c = conversation();
  executeAction(w, c, {
    name: "escalate_to_human",
    recordId: "",
    value: "Complex complaint",
  });
  executeAction(w, c, {
    name: "create_support_ticket",
    recordId: "",
    value: "Same complaint",
  });
  assert.equal(c.status, "escalated");
  assert.equal(w.tickets.length, 1);
});
test("customer updates accept contact details only and require confirmation", () => {
  const w = seedWorkspace(),
    c = conversation();
  assert.throws(
    () =>
      executeAction(
        w,
        c,
        {
          name: "update_customer_details",
          recordId: "CUS-1001",
          value: "arbitrary SQL",
        },
        true,
      ),
    /valid email/,
  );
  executeAction(
    w,
    c,
    {
      name: "update_customer_details",
      recordId: "CUS-1001",
      value: "new@example.test",
    },
    true,
  );
  assert.equal(w.customers[0].email, "new@example.test");
});
test("spoken reference formatting is normalized without guessing identifiers", () => {
  const w = seedWorkspace(),
    c = conversation();
  const result = executeAction(w, c, {
    name: "lookup_reservation",
    recordId: "res2041",
    value: "",
  });
  assert.equal((result.after as { id: string }).id, "RES-2041");
  assert.equal(
    executeAction(w, c, {
      name: "lookup_reservation",
      recordId: "RES-9999",
      value: "",
    }).after,
    null,
  );
});

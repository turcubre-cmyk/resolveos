import { randomUUID } from "node:crypto";
import type {
  Workspace,
  Conversation,
  ActionInput,
  ActionResult,
} from "./types";
import { AppError } from "./errors";
import { z } from "zod";

export const consequential = new Set([
  "cancel_booking",
  "update_booking",
  "update_customer_details",
]);
export function canonicalRecordId(value: string) {
  const compact = value
    .trim()
    .toUpperCase()
    .replace(/[\s\u2010-\u2015-]/g, "");
  const match = /^(RES|ORD|CUS)(\d{4})$/.exec(compact);
  return match ? `${match[1]}-${match[2]}` : value.trim();
}
export function validateAction(w: Workspace, a: ActionInput) {
  a = { ...a, recordId: canonicalRecordId(a.recordId) };
  const booking = w.bookings.find((x) => x.id === a.recordId);
  if (a.name === "cancel_booking" || a.name === "update_booking") {
    if (!booking)
      throw new AppError(404, "Reservation not found in your sandbox.");
    if (booking.status === "cancelled")
      throw new AppError(409, "This reservation is already cancelled.");
    if (new Date(booking.date).getTime() - Date.now() < 86400000)
      throw new AppError(409, "Bookings within 24 hours require human review.");
    if (a.name === "update_booking") {
      if (
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?Z)?$/.test(a.value)
      )
        throw new AppError(400, "A complete new date and time is required.");
      const time = Date.parse(a.value.endsWith("Z") ? a.value : a.value + "Z");
      if (
        !Number.isFinite(time) ||
        time < Date.now() + 86400000 ||
        time > Date.now() + 90 * 86400000
      )
        throw new AppError(
          400,
          "Choose a date at least 24 hours away and within 90 days.",
        );
    }
  }
  if (a.name === "update_customer_details") {
    if (!w.customers.some((c) => c.id === a.recordId))
      throw new AppError(404, "Customer not found.");
    if (
      !z.email().safeParse(a.value).success &&
      !/^\+?[\d\s()-]{7,25}$/.test(a.value)
    )
      throw new AppError(
        400,
        "Only a valid email address or phone number can be updated.",
      );
  }
}
export function actionDescription(a: ActionInput) {
  a = { ...a, recordId: canonicalRecordId(a.recordId) };
  if (a.name === "cancel_booking") return `Cancel reservation ${a.recordId}`;
  if (a.name === "update_booking")
    return `Move ${a.recordId} to ${a.value} UTC`;
  if (a.name === "update_customer_details")
    return `Update ${a.recordId} contact to ${a.value}`;
  return a.name.replaceAll("_", " ");
}
export function executeAction(
  w: Workspace,
  c: Conversation,
  a: ActionInput,
  confirmed = false,
): ActionResult {
  a = { ...a, recordId: canonicalRecordId(a.recordId) };
  validateAction(w, a);
  if (consequential.has(a.name) && !confirmed)
    throw new AppError(
      403,
      "Explicit confirmation is required for this action.",
    );
  const r: ActionResult = { name: a.name, recordId: a.recordId, outcome: "" };
  const customer = w.customers.find(
    (x) =>
      x.id === a.recordId || x.name.toLowerCase() === a.recordId.toLowerCase(),
  );
  const order = w.orders.find((x) => x.id === a.recordId);
  const booking = w.bookings.find((x) => x.id === a.recordId);
  switch (a.name) {
    case "lookup_customer":
      r.after = customer || null;
      r.outcome = customer ? "Customer located" : "Customer not found";
      break;
    case "lookup_order":
    case "check_order_status":
      r.after = order || null;
      r.outcome = order ? "Order located" : "Order not found";
      break;
    case "lookup_reservation":
      r.after = booking || null;
      r.outcome = booking ? "Reservation located" : "Reservation not found";
      break;
    case "cancel_booking":
      r.before = { ...booking! };
      booking!.status = "cancelled";
      r.after = { ...booking! };
      r.outcome = "Reservation cancelled";
      break;
    case "update_booking":
      r.before = { ...booking! };
      booking!.date = a.value.endsWith("Z") ? a.value : a.value + "Z";
      r.after = { ...booking! };
      r.outcome = "Booking date updated";
      break;
    case "update_customer_details": {
      const target = w.customers.find((x) => x.id === a.recordId)!;
      r.before = { ...target };
      if (z.email().safeParse(a.value).success) target.email = a.value;
      else target.phone = a.value;
      r.after = { ...target };
      r.outcome = "Contact details updated";
      break;
    }
    case "resend_confirmation": {
      if (!booking && !order)
        throw new AppError(404, "No matching booking or order exists.");
      const delivery = {
        id: randomUUID(),
        recordId: a.recordId,
        content: `Sandbox confirmation for ${a.recordId}: ${booking ? `${booking.service}, ${booking.date}, ${booking.status}` : order!.status}. No external email was sent.`,
        createdAt: new Date().toISOString(),
      };
      w.deliveries.push(delivery);
      r.after = delivery;
      r.outcome = "Confirmation delivered to sandbox outbox";
      break;
    }
    case "check_refund_eligibility": {
      if (!order) throw new AppError(404, "Order not found.");
      const eligible = Boolean(
        order.deliveredAt &&
        Date.now() - Date.parse(order.deliveredAt) <= 30 * 86400000,
      );
      r.after = {
        eligible,
        orderId: order.id,
        reason: eligible
          ? "Delivered within 30 days; human approval required to issue a refund."
          : "Order is not delivered or outside the 30-day window.",
        paymentIssued: false,
      };
      r.outcome = eligible
        ? "Eligible for refund review"
        : "Not currently eligible for a refund";
      break;
    }
    case "create_support_ticket":
    case "escalate_to_human": {
      let ticket = w.tickets.find((t) => t.conversationId === c.id);
      if (!ticket) {
        ticket = {
          id: `TKT-${randomUUID().slice(0, 8).toUpperCase()}`,
          conversationId: c.id,
          subject: a.value || c.subject,
          status: "Awaiting human review",
          createdAt: new Date().toISOString(),
        };
        w.tickets.push(ticket);
      }
      c.status = "escalated";
      r.after = ticket;
      r.outcome = "Ticket created in the sandbox human queue";
      break;
    }
  }
  c.actions.push(r);
  return r;
}

import type { Workspace } from "./types";

export function seedWorkspace(): Workspace {
  const now = new Date().toISOString();
  const date =
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10) + "T10:00";
  return {
    customers: [
      {
        id: "CUS-1001",
        name: "Alex Morgan",
        email: "alex@example.test",
        phone: "+1 202 555 0142",
      },
      {
        id: "CUS-1002",
        name: "Jordan Lee",
        email: "jordan@example.test",
        phone: "+1 202 555 0186",
      },
      {
        id: "CUS-1003",
        name: "Taylor Brooks",
        email: "taylor@example.test",
        phone: "+1 202 555 0127",
      },
    ],
    bookings: [
      {
        id: "RES-2041",
        customerId: "CUS-1001",
        service: "Consultation",
        date,
        status: "confirmed",
        amount: 120,
      },
      {
        id: "RES-2042",
        customerId: "CUS-1002",
        service: "Workspace reservation",
        date,
        status: "confirmed",
        amount: 85,
      },
    ],
    orders: [
      {
        id: "ORD-1042",
        customerId: "CUS-1001",
        item: "Studio essentials kit",
        status: "In transit · expected within 2 business days",
        total: 149,
        deliveredAt: null,
      },
      {
        id: "ORD-1043",
        customerId: "CUS-1002",
        item: "Workshop materials",
        status: "Delivered",
        total: 75,
        deliveredAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
    ],
    knowledge: [
      {
        id: "KB-01",
        title: "About Northstar",
        category: "Business",
        content:
          "Northstar is a fictional multi-service business offering products, consultations, workshops, and workspace reservations. All customers and records are sandbox examples. Support hours are Monday–Friday, 9 AM–6 PM UTC. Contact support@example.test inside this demo only.",
        source: "Sandbox business handbook",
        kind: "sandbox",
        createdAt: now,
      },
      {
        id: "KB-02",
        title: "Cancellations & booking changes",
        category: "Policy",
        content:
          "Confirmed bookings can be cancelled or moved at no charge at least 24 hours before the booking begins. Inside 24 hours, or for already cancelled bookings, escalate for human review. New booking dates must be in the future and within the next 90 days. Always request explicit confirmation before modifying or cancelling a booking.",
        source: "Sandbox cancellation policy",
        kind: "sandbox",
        createdAt: now,
      },
      {
        id: "KB-03",
        title: "Returns & refunds",
        category: "Policy",
        content:
          "Delivered physical orders are eligible for a refund review within 30 days of delivery. In-transit orders are not eligible yet. The agent can check eligibility and create a review ticket; it cannot issue a payment or guarantee a refund.",
        source: "Sandbox refund policy",
        kind: "sandbox",
        createdAt: now,
      },
      {
        id: "KB-04",
        title: "Confirmations & customer details",
        category: "Operations",
        content:
          "A confirmation may be resent to the sandbox outbox for an existing booking or order. Nothing is emailed externally. Customer email or phone changes need explicit confirmation. No payment, banking, password, or sensitive account changes are supported. Complex complaints and legal or safety concerns must be escalated.",
        source: "Sandbox operations handbook",
        kind: "sandbox",
        createdAt: now,
      },
    ],
    conversations: [],
    events: [],
    tickets: [],
    deliveries: [],
    crawls: [],
  };
}

export const scenarios = [
  {
    label: "Where is my order?",
    category: "Order status",
    message:
      "Hi, I'm Alex Morgan. Could you check the status of order ORD-1042? It hasn't arrived yet.",
  },
  {
    label: "Missing confirmation",
    category: "Confirmation",
    message:
      "I'm Alex Morgan and I never received my confirmation for RES-2041. Could you resend it?",
  },
  {
    label: "Cancel a reservation",
    category: "Cancellation",
    message:
      "Hi, I'm Alex Morgan. I'd like to cancel reservation RES-2041. Can you help?",
  },
  {
    label: "Move my booking",
    category: "Booking change",
    message:
      "I'm Jordan Lee. Can we move RES-2042 to " +
      new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10) +
      " at 14:00 UTC?",
  },
  {
    label: "Refund eligibility",
    category: "Refund request",
    message:
      "I'm Jordan Lee. I received order ORD-1043 a few days ago. Can I request a refund?",
  },
  {
    label: "Update my details",
    category: "Customer details",
    message:
      "I'm Alex Morgan, CUS-1001. Please change my email to alex.new@example.test.",
  },
  {
    label: "Business hours",
    category: "General question",
    message: "What are your support hours and cancellation rules?",
  },
  {
    label: "A complex complaint",
    category: "Human escalation",
    message:
      "This is Taylor Brooks, CUS-1003. I've had repeated problems and need to discuss compensation with a human manager.",
  },
];

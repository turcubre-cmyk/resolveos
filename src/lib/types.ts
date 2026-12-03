export type Channel = "email" | "chat" | "voice";
export type Status =
  | "processing"
  | "resolved"
  | "escalated"
  | "awaiting_confirmation"
  | "open"
  | "failed";
export type ActionName =
  | "lookup_customer"
  | "lookup_order"
  | "lookup_reservation"
  | "check_order_status"
  | "update_booking"
  | "cancel_booking"
  | "update_customer_details"
  | "create_support_ticket"
  | "resend_confirmation"
  | "check_refund_eligibility"
  | "escalate_to_human";
export interface ActionInput {
  name: ActionName;
  recordId: string;
  value: string;
}
export interface ActionResult {
  name: string;
  recordId: string;
  outcome: string;
  before?: unknown;
  after?: unknown;
}
export interface PendingAction {
  id: string;
  input: ActionInput;
  description: string;
  createdAt: string;
  state: "pending" | "confirmed" | "declined" | "expired";
}
export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  at: string;
}
export interface Conversation {
  id: string;
  channel: Channel;
  subject: string;
  customer: string;
  status: Status;
  priority: "low" | "normal" | "high" | "urgent";
  intent: string;
  complexity: string;
  summary: string;
  messages: Message[];
  actions: ActionResult[];
  pending: PendingAction[];
  createdAt: string;
  updatedAt: string;
  durationMs: number;
  responseTimesMs?: number[];
  executionId?: string;
  providerConversationId?: string;
}
export interface ActivityEvent {
  id: string;
  conversationId?: string;
  automation: string;
  name: string;
  status: "success" | "error" | "running" | "waiting";
  at: string;
  durationMs?: number;
  details: Record<string, unknown>;
}
export interface Knowledge {
  id: string;
  title: string;
  category: string;
  content: string;
  source: string;
  kind: "sandbox" | "website";
  createdAt: string;
}
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
}
export interface Booking {
  id: string;
  customerId: string;
  service: string;
  date: string;
  status: "confirmed" | "cancelled";
  amount: number;
}
export interface Order {
  id: string;
  customerId: string;
  item: string;
  status: string;
  total: number;
  deliveredAt: string | null;
}
export interface Ticket {
  id: string;
  conversationId: string;
  subject: string;
  status: string;
  createdAt: string;
}
export interface Delivery {
  id: string;
  recordId: string;
  content: string;
  createdAt: string;
}
export interface Crawl {
  id: string;
  url: string;
  runId: string;
  datasetId: string;
  status: string;
  pages: { url: string; title: string }[];
  createdAt: string;
  error?: string;
}
export interface Workspace {
  customers: Customer[];
  bookings: Booking[];
  orders: Order[];
  conversations: Conversation[];
  events: ActivityEvent[];
  knowledge: Knowledge[];
  tickets: Ticket[];
  deliveries: Delivery[];
  crawls: Crawl[];
}
export interface Integration {
  name: string;
  configured: boolean;
  description: string;
}
export interface AppSnapshot {
  workspace: Workspace;
  integrations: Integration[];
  sessionExpiresAt: string;
  limits: { requests: number; voiceSeconds: number; crawls: number };
}

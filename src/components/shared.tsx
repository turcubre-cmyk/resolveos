"use client";
import { useState } from "react";
import {
  Check,
  AlertTriangle,
  Clock,
  Loader2,
  Mail,
  MessageSquare,
  Mic,
  Inbox,
  CheckCheck,
  ChevronDown,
  Activity,
  ShieldCheck,
} from "lucide-react";
import type { ActivityEvent, Conversation } from "@/lib/types";
import { time, duration } from "@/lib/utils";
import { Button } from "./ui/button";
export const channelIcons = { email: Mail, chat: MessageSquare, voice: Mic };
export function Badge({ status }: { status: string }) {
  return (
    <span className={`badge ${status.replaceAll("_", "-").toLowerCase()}`}>
      {status === "resolved" ? (
        <Check size={12} />
      ) : status === "processing" ? (
        <Loader2 size={12} className="spin" />
      ) : status === "escalated" ? (
        <AlertTriangle size={12} />
      ) : status === "awaiting_confirmation" ? (
        <Clock size={12} />
      ) : null}
      {status.replaceAll("_", " ")}
    </span>
  );
}
export function Empty({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: typeof Inbox;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={24} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Timeline({
  events,
  compact = false,
}: {
  events: ActivityEvent[];
  compact?: boolean;
}) {
  return (
    <div className={`timeline ${compact ? "compact" : ""}`}>
      {events.length === 0 ? (
        <Empty
          icon={Activity}
          title="Ready when you are"
          description="Actual execution events will appear here as your request is processed."
        />
      ) : (
        [...events].reverse().map((e) => (
          <details key={e.id} className={`event event-${e.status}`}>
            <summary>
              <span className="event-symbol">
                {e.status === "error" ? (
                  <AlertTriangle size={13} />
                ) : e.status === "waiting" ? (
                  <Clock size={13} />
                ) : e.status === "running" ? (
                  <Loader2 size={13} className="spin" />
                ) : (
                  <Check size={13} />
                )}
              </span>
              <span className="event-title">
                {e.name}
                <small>
                  {time(e.at)}
                  {e.durationMs !== undefined
                    ? ` · ${duration(e.durationMs)}`
                    : ""}
                </small>
              </span>
              <ChevronDown size={13} />
            </summary>
            <div className="event-detail">
              <span className="eyebrow">{e.automation}</span>
              <pre>{JSON.stringify(e.details, null, 2)}</pre>
            </div>
          </details>
        ))
      )}
    </div>
  );
}
export function Confirmations({
  conversation,
  onConfirm,
  busy,
}: {
  conversation: Conversation;
  onConfirm: (
    conversationId: string,
    proposalId: string,
    approve: boolean,
  ) => void;
  busy: boolean;
}) {
  return (
    <>
      {conversation.pending
        .filter((p) => p.state === "pending")
        .map((p) => (
          <div className="confirmation" key={p.id}>
            <div className="flex gap-3">
              <ShieldCheck size={20} />
              <div>
                <strong>Confirm a sandbox change</strong>
                <p>{p.description}</p>
                <small>
                  This changes your isolated demo record. Nothing has changed
                  yet.
                </small>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button
                disabled={busy}
                size="sm"
                onClick={() => onConfirm(conversation.id, p.id, true)}
              >
                Confirm change
              </Button>
              <Button
                disabled={busy}
                size="sm"
                variant="secondary"
                onClick={() => onConfirm(conversation.id, p.id, false)}
              >
                Keep unchanged
              </Button>
            </div>
          </div>
        ))}
    </>
  );
}
export function RecordChanges({
  conversation,
}: {
  conversation: Conversation;
}) {
  const [open, setOpen] = useState(false);
  const actions = conversation.actions.filter((a) => a.after !== undefined);
  if (!actions.length) return null;
  return (
    <div className="record-changes">
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
        <CheckCheck size={16} /> {actions.length} verified action
        {actions.length === 1 ? "" : "s"}
        <ChevronDown size={14} />
      </button>
      {open ? (
        <div>
          {actions.map((a, i) => (
            <div className="change" key={i}>
              <strong>{a.outcome}</strong>
              <p>{a.recordId}</p>
              {a.before !== undefined ? (
                <>
                  <small>Before</small>
                  <pre>{JSON.stringify(a.before, null, 2)}</pre>
                </>
              ) : null}
              <small>Actual result</small>
              <pre>{JSON.stringify(a.after, null, 2)}</pre>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

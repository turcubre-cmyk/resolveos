"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  User,
  Download,
  LifeBuoy,
  Loader2,
  MessagesSquare,
  X,
} from "lucide-react";
import { useWorkspace } from "./workspace-context";
import { Button } from "./ui/button";
import {
  Badge,
  Empty,
  Timeline,
  Confirmations,
  RecordChanges,
  channelIcons,
} from "./shared";
import { scenarios } from "@/lib/seed";
import type { Conversation } from "@/lib/types";
import { time } from "@/lib/utils";

export function Transcript({ conversation }: { conversation: Conversation }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [conversation.messages.length]);
  return (
    <div className="transcript">
      {conversation.messages.map((m) => (
        <div key={m.id} className={`message message-${m.role}`}>
          <span className="message-avatar">
            {m.role === "assistant" ? (
              <Sparkles size={15} />
            ) : m.role === "system" ? (
              <ShieldCheck size={15} />
            ) : (
              <User size={15} />
            )}
          </span>
          <div>
            <div className="message-meta">
              <strong>
                {m.role === "assistant"
                  ? "ResolveOS"
                  : m.role === "system"
                    ? "System update"
                    : conversation.customer}
              </strong>
              <time>{time(m.at)}</time>
              {m.role === "assistant" ? <span>AI</span> : null}
            </div>
            <div className="message-body">{m.content}</div>
          </div>
        </div>
      ))}
      {conversation.status === "processing" ? (
        <div className="processing-state" role="status">
          <Loader2 className="spin" size={17} />
          <span>
            ResolveOS is working on your request
            <small>Follow the actual execution in the timeline.</small>
          </span>
          <i />
          <i />
          <i />
        </div>
      ) : null}
      <div ref={end} />
    </div>
  );
}
function exportTranscript(c: Conversation) {
  const text = [
    `ResolveOS · ${c.subject}`,
    `Channel: ${c.channel} | Status: ${c.status}`,
    `Summary: ${c.summary}`,
    ...c.messages.map((m) => `${m.role.toUpperCase()} (${m.at})\n${m.content}`),
    `\nVERIFIED ACTIONS\n${JSON.stringify(c.actions, null, 2)}`,
  ].join("\n\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = `resolveos-${c.id.slice(0, 8)}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
}
export function Inbox() {
  const { snapshot, busy, request, notify } = useWorkspace();
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState("all");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [compose, setCompose] = useState(true);
  const [message, setMessage] = useState(scenarios[0].message);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const w = snapshot!.workspace;
  const all = w.conversations;
  const filtered = all.filter(
    (c) =>
      (channel === "all" || c.channel === channel) &&
      (status === "all" || c.status === status) &&
      (priority === "all" || c.priority === priority) &&
      [c.subject, c.customer, c.summary, ...c.messages.map((m) => m.content)]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const current =
    all.find((c) => c.id === selected) || (compose ? undefined : all[0]);
  async function submit(newThread: boolean) {
    const text = newThread ? message : reply;
    if (!text.trim()) return;
    setError("");
    if (newThread) {
      setCompose(false);
      setSelected(null);
    }
    try {
      const result = await request<{ conversationId: string }>("/api/support", {
        channel: current && !newThread ? current.channel : "email",
        message: text,
        ...(current && !newThread ? { conversationId: current.id } : {}),
      });
      setSelected(result.conversationId);
      setReply("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not process the email.");
    }
  }
  async function confirm(id: string, pid: string, approve: boolean) {
    setError("");
    try {
      await request("/api/action", {
        conversationId: id,
        proposalId: pid,
        approve,
      });
      notify(approve ? "Sandbox record updated." : "Proposed change declined.");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">EVERY CONVERSATION, ONE PLACE</span>
          <h1>
            Unified Inbox <span className="title-count">{all.length}</span>
          </h1>
          <p>From the first message to the final resolution.</p>
        </div>
        <Button
          onClick={() => {
            setCompose(true);
            setError("");
          }}
        >
          <Plus size={16} />
          New email
        </Button>
      </div>
      <div className="inbox-toolbar">
        <div className="search-input">
          <Search size={16} />
          <input
            aria-label="Search conversations"
            placeholder="Search conversations…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter by channel"
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
        >
          <option value="all">All channels</option>
          <option value="email">Email</option>
          <option value="chat">Chat</option>
          <option value="voice">Voice</option>
        </select>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="resolved">Resolved</option>
          <option value="escalated">Escalated / tickets</option>
          <option value="awaiting_confirmation">Awaiting confirmation</option>
          <option value="failed">Failed</option>
          <option value="open">Open</option>
        </select>
        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option value="all">All priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
      </div>
      <div className="inbox-layout">
        <div className="conversation-list">
          <div className="list-heading">
            <span>CONVERSATIONS</span>
            <span>{filtered.length}</span>
          </div>
          {filtered.length ? (
            filtered.map((c) => {
              const Icon = channelIcons[c.channel];
              return (
                <button
                  key={c.id}
                  className={`conversation-item ${!compose && current?.id === c.id ? "selected" : ""}`}
                  onClick={() => {
                    setSelected(c.id);
                    setCompose(false);
                    setError("");
                  }}
                >
                  <div className="conversation-item-top">
                    <span className="customer-initial">
                      {c.customer.slice(0, 1)}
                    </span>
                    <strong>{c.customer}</strong>
                    <time>{time(c.updatedAt)}</time>
                  </div>
                  <span className="conversation-subject">{c.subject}</span>
                  <p>
                    {c.summary ||
                      c.messages.at(-1)?.content ||
                      "Voice conversation"}
                  </p>
                  <div className="conversation-item-bottom">
                    <span>
                      <Icon size={13} />
                      {c.channel}
                    </span>
                    <Badge status={c.status} />
                  </div>
                </button>
              );
            })
          ) : (
            <Empty
              title={
                search || channel !== "all" || status !== "all"
                  ? "No matching conversations"
                  : "A clean slate"
              }
              description="Your email, chat, voice conversations, and support tickets appear here."
            />
          )}
        </div>
        <div className="conversation-panel">
          {compose ? (
            <>
              <div className="panel-heading">
                <div className="flex items-center gap-2">
                  <Mail size={18} />
                  <strong>Email playground</strong>
                </div>
                <span className="badge neutral">Sandbox delivery</span>
              </div>
              <div className="email-compose">
                <span className="eyebrow">
                  GIVE YOUR AGENT SOMETHING TO SOLVE
                </span>
                <h2>
                  A message in.
                  <br />A resolution out.
                </h2>
                <p>
                  Try a scenario or write your own customer email. ResolveOS
                  will use real AI to decide what to do next.
                </p>
                <label htmlFor="scenario">Start with a scenario</label>
                <select
                  id="scenario"
                  onChange={(e) =>
                    setMessage(scenarios[Number(e.target.value)].message)
                  }
                  defaultValue="0"
                >
                  {scenarios.map((s, i) => (
                    <option value={i} key={s.label}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <div className="email-envelope">
                  <div>
                    <span>From</span>
                    <strong>Customer in your sandbox</strong>
                  </div>
                  <div>
                    <span>To</span>
                    <strong>support@northstar.example.test</strong>
                  </div>
                  <textarea
                    aria-label="Customer email"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={3000}
                    rows={7}
                  />
                </div>
                <div className="composer-actions">
                  <small>{message.length} / 3,000</small>
                  <Button
                    disabled={busy || message.trim().length < 2}
                    onClick={() => void submit(true)}
                  >
                    {busy ? (
                      <Loader2 size={16} className="spin" />
                    ) : (
                      <Sparkles size={16} />
                    )}
                    Process email
                  </Button>
                </div>
                <div className="inline-safety">
                  <ShieldCheck size={15} />
                  <span>Real Groq processing. No emails leave this demo.</span>
                </div>
              </div>
            </>
          ) : current ? (
            <>
              <div className="panel-heading">
                <div>
                  <strong>
                    {current.channel === "voice"
                      ? "Voice conversation"
                      : current.customer}
                  </strong>
                  <small>{current.intent}</small>
                </div>
                <div className="flex items-center gap-2">
                  <Badge status={current.status} />
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => exportTranscript(current)}
                    aria-label="Download transcript"
                  >
                    <Download size={16} />
                  </Button>
                </div>
              </div>
              {current.summary ? (
                <div className="ai-summary">
                  <Sparkles size={15} />
                  <p>
                    <strong>AI summary</strong>
                    {current.summary}
                  </p>
                </div>
              ) : null}
              <Transcript conversation={current} />
              <div className="conversation-bottom">
                <Confirmations
                  conversation={current}
                  onConfirm={(...a) => void confirm(...a)}
                  busy={busy}
                />
                <RecordChanges conversation={current} />
                {current.channel !== "voice" ? (
                  <form
                    className="reply-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submit(false);
                    }}
                  >
                    <textarea
                      aria-label="Follow-up message"
                      placeholder="Write a customer follow-up…"
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      maxLength={3000}
                      rows={2}
                    />
                    <Button
                      disabled={busy || reply.trim().length < 2}
                      size="icon"
                      aria-label="Process follow-up"
                    >
                      {busy ? (
                        <Loader2 className="spin" size={16} />
                      ) : (
                        <Send size={16} />
                      )}
                    </Button>
                  </form>
                ) : null}
                <button
                  disabled={busy || current.status === "escalated"}
                  className="text-button"
                  onClick={() =>
                    void request("/api/escalate", {
                      conversationId: current.id,
                      reason: "Customer requested a human operator.",
                    }).catch((e) => setError(e.message))
                  }
                >
                  <LifeBuoy size={14} />
                  {current.status === "escalated"
                    ? "In sandbox human queue"
                    : "Escalate to a human"}
                </button>
              </div>
            </>
          ) : (
            <Empty
              title="Select a conversation"
              description="Open a conversation or create a customer email to get started."
            />
          )}
          {error ? (
            <div className="error-banner" role="alert">
              {error}
              <button onClick={() => setError("")} aria-label="Dismiss error">
                <X size={15} />
              </button>
            </div>
          ) : null}
        </div>
        <aside className="inbox-inspector">
          <div className="panel-heading">
            <strong>
              {compose ? "A safe place to try things" : "Execution timeline"}
            </strong>
          </div>
          {compose ? (
            <div className="inspector-intro">
              <span className="inspector-icon">
                <ShieldCheck size={25} />
              </span>
              <h3>
                Fictional data.
                <br />
                Real decisions.
              </h3>
              <p>
                Northstar is your preconfigured demo business, with products,
                services, and reservations.
              </p>
              <div className="mini-record">
                <small>CUSTOMER</small>
                <strong>Alex Morgan</strong>
                <span>CUS-1001</span>
              </div>
              <div className="mini-record">
                <small>ORDER</small>
                <strong>Studio essentials kit</strong>
                <span>ORD-1042 · In transit</span>
              </div>
              <div className="mini-record">
                <small>RESERVATION</small>
                <strong>Consultation</strong>
                <span>RES-2041 · Confirmed</span>
              </div>
              <Link className="text-button" href="/workspace/settings">
                All sandbox records <ChevronRight size={14} />
              </Link>
              <p className="inspector-note">
                Changes require your confirmation. Each visitor gets their own
                records.
              </p>
            </div>
          ) : (
            <Timeline
              compact
              events={w.events.filter((e) => e.conversationId === current?.id)}
            />
          )}
        </aside>
      </div>
    </>
  );
}
export function LiveChat() {
  const { snapshot, busy, request, notify } = useWorkspace();
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [fresh, setFresh] = useState(true);
  const chats = snapshot!.workspace.conversations.filter(
    (c) => c.channel === "chat",
  );
  const c =
    chats.find((c) => c.id === selected) || (!fresh ? chats[0] : undefined);
  async function send(text = draft) {
    if (!text.trim()) return;
    setError("");
    setFresh(false);
    try {
      const result = await request<{ conversationId: string }>("/api/support", {
        channel: "chat",
        message: text,
        ...(c ? { conversationId: c.id } : {}),
      });
      setSelected(result.conversationId);
      setDraft("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">A CONVERSATION THAT GETS THINGS DONE</span>
          <h1>Live Chat</h1>
          <p>Ask a question. Get an answer. Take the next step.</p>
        </div>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            setFresh(true);
            setSelected(null);
            setDraft("");
          }}
        >
          <Plus size={16} />
          New conversation
        </Button>
      </div>
      <div className="chat-layout">
        <section className="chat-window panel">
          <div className="panel-heading">
            <div className="flex items-center gap-3">
              <span className="agent-icon">
                <Sparkles size={18} />
              </span>
              <div>
                <strong>Northstar support</strong>
                <small>ResolveOS · Powered by Groq</small>
              </div>
            </div>
            <span className="badge neutral">AI agent</span>
          </div>
          {c ? (
            <>
              <Transcript conversation={c} />
              <div className="chat-actions">
                <Confirmations
                  conversation={c}
                  busy={busy}
                  onConfirm={(id, pid, approve) =>
                    void request("/api/action", {
                      conversationId: id,
                      proposalId: pid,
                      approve,
                    })
                      .then(() => notify("Confirmation processed."))
                      .catch((e) => setError(e.message))
                  }
                />
                <RecordChanges conversation={c} />
              </div>
            </>
          ) : (
            <div className="chat-welcome">
              <span className="welcome-agent">
                <Sparkles size={32} />
              </span>
              <span className="eyebrow">HELLO, LET’S GET THIS SORTED</span>
              <h2>How can I help you today?</h2>
              <p>
                Try a real support conversation using the fictional Northstar
                business. I can check records and help you make changes.
              </p>
              <div className="starter-grid">
                {scenarios
                  .filter((_, i) => [0, 2, 4, 6].includes(i))
                  .map((s) => (
                    <button
                      key={s.label}
                      disabled={busy}
                      onClick={() => void send(s.message)}
                    >
                      <MessagesSquare size={16} />
                      {s.label}
                      <ChevronRight size={15} />
                    </button>
                  ))}
              </div>
            </div>
          )}
          {error ? (
            <div className="error-banner" role="alert">
              {error}
            </div>
          ) : null}
          <div className="chat-composer">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
            >
              <textarea
                aria-label="Chat message"
                placeholder="Ask about an order, change a booking, or try anything…"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                maxLength={3000}
                rows={2}
              />
              <Button
                size="icon"
                aria-label="Send chat message"
                disabled={busy || draft.trim().length < 2}
              >
                {busy ? (
                  <Loader2 className="spin" size={18} />
                ) : (
                  <Send size={18} />
                )}
              </Button>
            </form>
            <small>
              <ShieldCheck size={12} />
              Sandbox data · Real AI · Changes require confirmation
            </small>
          </div>
        </section>
        <aside className="chat-sidebar">
          <div className="panel">
            <div className="panel-heading">
              <strong>Agent activity</strong>
              {c ? <Badge status={c.status} /> : null}
            </div>
            <Timeline
              events={snapshot!.workspace.events.filter(
                (e) => e.conversationId === c?.id,
              )}
              compact
            />
          </div>
          <div className="panel history-panel">
            <div className="panel-heading">
              <strong>Recent chats</strong>
              <span>{chats.length}</span>
            </div>
            {chats.length ? (
              chats.slice(0, 5).map((x) => (
                <button
                  key={x.id}
                  onClick={() => {
                    setSelected(x.id);
                    setFresh(false);
                  }}
                  className="history-item"
                >
                  <span>{x.subject}</span>
                  <ChevronRight size={14} />
                </button>
              ))
            ) : (
              <p className="muted p-5">Your conversations will appear here.</p>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

"use client";
import { useState } from "react";
import {
  Activity,
  Workflow,
  Mail,
  MessageSquare,
  Mic,
  Globe,
  Database,
  ShieldCheck,
  LifeBuoy,
  FileText,
  Download,
  ChevronRight,
  RefreshCw,
  Search,
  Check,
  AlertTriangle,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { useWorkspace } from "./workspace-context";
import { Button } from "./ui/button";
import { Empty, Timeline, Badge } from "./shared";
const workflows = [
  {
    id: "email",
    name: "Email support processing",
    description:
      "Classify, retrieve, validate actions, and compose a contextual reply.",
    icon: Mail,
  },
  {
    id: "chat",
    name: "Live chat processing",
    description:
      "Context-aware support with session memory and structured actions.",
    icon: MessageSquare,
  },
  {
    id: "voice",
    name: "Voice agent tool execution",
    description:
      "Execute validated client-tool requests from ElevenLabs conversations.",
    icon: Mic,
  },
  {
    id: "knowledge",
    name: "Website crawling & knowledge extraction",
    description:
      "Launch Apify, retrieve content, and create sourced knowledge with Groq.",
    icon: Globe,
  },
  {
    id: "lookup",
    name: "Customer & business record lookup",
    description:
      "Read only the current visitor’s sandbox customer, order, and reservation records.",
    icon: Database,
  },
  {
    id: "action",
    name: "Sandbox action execution",
    description:
      "Commit a specific, confirmed record change once and log the actual result.",
    icon: ShieldCheck,
  },
  {
    id: "escalation",
    name: "Human escalation & ticket creation",
    description:
      "Create a persistent support ticket in the sandbox review queue.",
    icon: LifeBuoy,
  },
  {
    id: "summary",
    name: "Conversation summary & activity logging",
    description:
      "Summarize voice conversations and record their verified actions.",
    icon: FileText,
  },
];
export function Automations() {
  const { snapshot } = useWorkspace();
  const [expanded, setExpanded] = useState("email");
  const w = snapshot!.workspace;
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">THE ENGINE BEHIND THE OUTCOME</span>
          <h1>
            Automations <span className="title-count">8</span>
          </h1>
          <p>Real n8n workflows. Secure jobs. Observable results.</p>
        </div>
        <span className="badge neutral">
          <Workflow size={14} />
          n8n orchestration
        </span>
      </div>
      <div className="automation-principles">
        <div>
          <ShieldCheck size={19} />
          <strong>Authenticated server to server</strong>
          <p>Public visitors never access unrestricted webhooks.</p>
        </div>
        <div>
          <Database size={19} />
          <strong>Single-use, durable jobs</strong>
          <p>Confirmed changes cannot be replayed.</p>
        </div>
        <div>
          <Activity size={19} />
          <strong>An actual execution trail</strong>
          <p>Each event comes from the work being performed.</p>
        </div>
      </div>
      <section className="panel workflow-list">
        <div className="workflow-list-heading">
          <span>WORKFLOW</span>
          <span>TRIGGER</span>
          <span>DEFINITION</span>
        </div>
        {workflows.map((f) => (
          <div
            className={`workflow-row ${expanded === f.id ? "expanded" : ""}`}
            key={f.id}
          >
            <div className="workflow-summary">
              <button
                onClick={() => setExpanded(expanded === f.id ? "" : f.id)}
                aria-expanded={expanded === f.id}
              >
                <span className={`workflow-icon ${f.id}`}>
                  <f.icon size={19} />
                </span>
                <div>
                  <strong>{f.name}</strong>
                  <small>{f.description}</small>
                </div>
                <ChevronRight size={15} />
              </button>
              <span className="webhook-tag">Secure webhook</span>
              <a
                download
                href={`/workflows/${f.id}.json`}
                className="workflow-download"
                aria-label={`Download ${f.name} workflow`}
              >
                <Download size={15} />
                <span>JSON</span>
              </a>
            </div>
            {expanded === f.id ? (
              <div className="workflow-expanded">
                <div className="workflow-diagram">
                  <div>
                    <ShieldCheck size={21} />
                    <strong>Secure webhook</strong>
                    <small>Header authentication</small>
                  </div>
                  <i />
                  <div>
                    <Workflow size={21} />
                    <strong>Authorized job</strong>
                    <small>Validated application handler</small>
                  </div>
                  <i />
                  <div>
                    <Check size={21} />
                    <strong>Actual result</strong>
                    <small>Persisted state + activity</small>
                  </div>
                </div>
                <div className="workflow-doc">
                  <div>
                    <span>ENDPOINT</span>
                    <code>POST /webhook/resolveos-{f.id}</code>
                  </div>
                  <div>
                    <span>INPUT</span>
                    <code>{'{ "jobId": "single-use UUID" }'}</code>
                  </div>
                  <div>
                    <span>OUTPUT</span>
                    <code>{'{ "ok", "result", "executionId" }'}</code>
                  </div>
                </div>
                <p>
                  Requires ResolveOS server authorization. Timeout: 85 seconds
                  per callback. One transport retry; completed jobs return their
                  stored result. Expired or running jobs cannot execute twice.
                  Provider failures return an explicit error. See the
                  repository’s workflow setup guide before importing.
                </p>
              </div>
            ) : null}
          </div>
        ))}
      </section>
      <div className="notice">
        <Workflow size={20} />
        <p>
          Workflow definitions describe the real server pipeline. The diagrams
          are architecture references; successful executions appear only after a
          request runs. Your session has recorded{" "}
          <strong>
            {w.events.filter((e) => e.name === "n8n execution started").length}{" "}
            support orchestration events
          </strong>
          .
        </p>
      </div>
    </>
  );
}
export function ActivityMonitor() {
  const { snapshot, refresh, busy } = useWorkspace();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState("all");
  const w = snapshot!.workspace;
  const events = w.events.filter(
    (e) =>
      (status === "all" || e.status === status) &&
      (selected === "all" || e.conversationId === selected) &&
      [e.name, e.automation, JSON.stringify(e.details)]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">NOTHING BEHIND THE CURTAIN</span>
          <h1>Activity Monitor</h1>
          <p>Follow the work, from the first request to the actual result.</p>
        </div>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => void refresh()}
        >
          <RefreshCw size={15} />
          Refresh
        </Button>
      </div>
      <div className="activity-stats">
        <div>
          <Activity size={18} />
          <span>
            <strong>{w.events.length}</strong>Recorded events
          </span>
        </div>
        <div>
          <Check size={18} />
          <span>
            <strong>
              {w.events.filter((e) => e.status === "success").length}
            </strong>
            Successful steps
          </span>
        </div>
        <div>
          <AlertTriangle size={18} />
          <span>
            <strong>
              {w.events.filter((e) => e.status === "error").length}
            </strong>
            Errors / blocked actions
          </span>
        </div>
      </div>
      <div className="inbox-toolbar">
        <div className="search-input">
          <Search size={16} />
          <input
            aria-label="Search events"
            placeholder="Search events, actions, execution IDs…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Event status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All event statuses</option>
          <option value="success">Successful</option>
          <option value="error">Errors</option>
          <option value="waiting">Awaiting input</option>
        </select>
        <select
          aria-label="Conversation filter"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="all">All conversations</option>
          {w.conversations.map((c) => (
            <option key={c.id} value={c.id}>
              {c.channel}: {c.subject.slice(0, 40)}
            </option>
          ))}
        </select>
      </div>
      <section className="panel monitor-panel">
        <div className="panel-heading">
          <strong>Execution timeline</strong>
          <span>{events.length} events · Latest first</span>
        </div>
        {events.length ? (
          <Timeline events={events} />
        ) : (
          <Empty
            icon={Activity}
            title="Your audit trail starts here"
            description="Run an email, chat, voice tool, or website extraction to see actual timestamped events. No decorative executions."
          />
        )}
      </section>
    </>
  );
}
export function Settings() {
  const { snapshot, busy, request, notify } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  const [tab, setTab] = useState("bookings");
  const [health, setHealth] = useState<
    { name: string; status: string; detail: string }[] | null
  >(null);
  const [error, setError] = useState("");
  const w = snapshot!.workspace;
  const records =
    tab === "bookings"
      ? w.bookings
      : tab === "orders"
        ? w.orders
        : tab === "customers"
          ? w.customers
          : tab === "tickets"
            ? w.tickets
            : w.deliveries;
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR WORKSPACE, UNDER CONTROL</span>
          <h1>Settings</h1>
          <p>Inspect your connections, sandbox data, and demo boundaries.</p>
        </div>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() =>
            void request<{
              integrations: { name: string; status: string; detail: string }[];
            }>("/api/health", {})
              .then((d) => setHealth(d.integrations))
              .catch((e) => setError(e.message))
          }
        >
          {busy ? (
            <Loader2 size={15} className="spin" />
          ) : (
            <RefreshCw size={15} />
          )}
          Check connections
        </Button>
      </div>
      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}
      <div className="settings-grid">
        <section className="panel">
          <div className="panel-heading">
            <strong>Integrations</strong>
            <span>Server-managed credentials</span>
          </div>
          <div className="integration-list">
            {snapshot!.integrations.map((i) => {
              const checked = health?.find((h) => h.name === i.name);
              return (
                <div className="integration-row" key={i.name}>
                  <span
                    className={`integration-monogram ${i.name.toLowerCase()}`}
                  >
                    {i.name === "ElevenLabs" ? "Ⅱ" : i.name.slice(0, 1)}
                  </span>
                  <div>
                    <strong>{i.name}</strong>
                    <small>{checked?.detail || i.description}</small>
                  </div>
                  <span
                    className={`badge ${checked ? (checked.status === "connected" ? "resolved" : "failed") : i.configured ? "neutral" : "failed"}`}
                  >
                    {checked?.status ||
                      (i.configured ? "Configured" : "Not configured")}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="settings-note">
            <ShieldCheck size={14} />
            <p>
              Keys stay on the server. “Configured” means a key is present;
              “Check connections” performs real connectivity checks.
            </p>
          </div>
        </section>
        <section className="panel usage-panel">
          <div className="panel-heading">
            <strong>Public demo boundaries</strong>
            <ShieldCheck size={17} />
          </div>
          <dl>
            <div>
              <dt>Support requests</dt>
              <dd>{snapshot!.limits.requests} per session / day</dd>
            </div>
            <div>
              <dt>Voice duration</dt>
              <dd>{snapshot!.limits.voiceSeconds / 60} minutes per call</dd>
            </div>
            <div>
              <dt>Voice starts</dt>
              <dd>3 per session / day</dd>
            </div>
            <div>
              <dt>Website extraction</dt>
              <dd>{snapshot!.limits.crawls} runs · 1 page each / day</dd>
            </div>
            <div>
              <dt>Session lifetime</dt>
              <dd>24 hours</dd>
            </div>
            <div>
              <dt>External emails / payments</dt>
              <dd>Disabled by design</dd>
            </div>
          </dl>
          <small>
            Daily per-IP and global service limits also apply. Resetting records
            does not reset usage allowances.
          </small>
        </section>
      </div>
      <section className="panel records-panel">
        <div className="panel-heading">
          <div>
            <strong>Sandbox business records</strong>
            <small>
              Fictional Northstar data. Changes shown here are actual persisted
              state.
            </small>
          </div>
          <span className="badge neutral">
            <Database size={13} />
            Session isolated
          </span>
        </div>
        <div className="tabs records-tabs">
          {["bookings", "orders", "customers", "tickets", "outbox"].map((t) => (
            <button
              key={t}
              className={tab === t ? "active" : ""}
              onClick={() => setTab(t)}
            >
              {t === "outbox" ? "Sandbox outbox" : t}
            </button>
          ))}
        </div>
        <div className="records-table">
          {records.length ? (
            <table>
              <thead>
                <tr>
                  {Object.keys(records[0]).map((k) => (
                    <th key={k}>{k.replace(/([A-Z])/g, " $1")}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.map((r, i) => (
                  <tr key={i}>
                    {Object.entries(r).map(([k, v]) => (
                      <td key={k}>
                        {k === "status" ? (
                          <Badge status={String(v)} />
                        ) : (
                          String(v ?? "—")
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty
              icon={tab === "outbox" ? Mail : LifeBuoy}
              title={
                tab === "outbox"
                  ? "No sandbox deliveries yet"
                  : "No tickets yet"
              }
              description={
                tab === "outbox"
                  ? "Ask the agent to resend a confirmation. It is stored here; no email is sent."
                  : "Escalated conversations create support tickets here."
              }
            />
          )}
        </div>
      </section>
      <section className="panel reset-panel">
        <div>
          <span className="reset-icon">
            <RotateCcw size={21} />
          </span>
          <div>
            <h3>A fresh start, just for you.</h3>
            <p>
              Restore the sample records and clear your conversations, knowledge
              imports, and activity.
            </p>
          </div>
        </div>
        {confirm ? (
          <div className="reset-confirm">
            <strong>Reset this visitor session?</strong>
            <p>
              This clears your demo records. Your usage limits and other
              visitors are unaffected.
            </p>
            <div className="flex gap-2">
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() =>
                  void request("/api/session", undefined, "DELETE")
                    .then(() => {
                      setConfirm(false);
                      notify("Your demo workspace has been reset.");
                    })
                    .catch((e) => setError(e.message))
                }
              >
                Reset my demo
              </Button>
              <Button variant="secondary" onClick={() => setConfirm(false)}>
                Keep my data
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => setConfirm(true)}
          >
            Reset demo
          </Button>
        )}
      </section>
      <p className="settings-bottom">
        This is a public portfolio application. Enter fictional information
        only. Human escalation is a sandbox review queue; no operator is
        notified.
      </p>
    </>
  );
}

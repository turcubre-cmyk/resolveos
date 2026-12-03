"use client";
import Link from "next/link";
import {
  ArrowUpRight,
  AudioLines,
  Mail,
  MessageSquare,
  Inbox,
  CheckCheck,
  Clock,
  Zap,
  Activity,
  ShieldCheck,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { useWorkspace } from "./workspace-context";
import { Button } from "./ui/button";
import { Empty, Badge, Timeline, channelIcons } from "./shared";
import { duration, time } from "@/lib/utils";
export function Overview() {
  const { snapshot } = useWorkspace();
  const w = snapshot!.workspace;
  const all = w.conversations;
  const resolved = all.filter((c) => c.status === "resolved").length;
  const escalated = all.filter((c) => c.status === "escalated").length;
  const replyTimes = all
    .filter((c) => c.channel !== "voice")
    .flatMap((c) => c.responseTimesMs || []);
  const completed = all.filter(
    (c) =>
      c.status !== "processing" &&
      (c.channel !== "voice" || c.providerConversationId),
  );
  const avg = replyTimes.length
    ? replyTimes.reduce((n, ms) => n + ms, 0) / replyTimes.length
    : 0;
  const rate = completed.length
    ? Math.round(
        (completed.filter((c) => c.status !== "failed").length /
          completed.length) *
          100,
      )
    : 0;
  const saved = Math.max(
    0,
    Math.round(
      resolved * 5 -
        all
          .filter((c) => c.status === "resolved")
          .reduce((n, c) => n + c.durationMs / 60000, 0),
    ),
  );
  const metrics = [
    {
      label: "Support requests",
      value: all.length,
      sub: "Across every channel",
      icon: Inbox,
    },
    {
      label: "Autonomously resolved",
      value: resolved,
      sub: `${escalated} escalated for human review`,
      icon: CheckCheck,
    },
    {
      label: "Average response time",
      value: avg ? duration(Math.round(avg)) : "—",
      sub: "Email & chat AI processing",
      icon: Clock,
    },
    {
      label: "Estimated time saved",
      value: `${saved} min`,
      sub: "Based on 5 min per resolved request",
      icon: Zap,
    },
  ];
  const hourCounts = Array.from(
    { length: 24 },
    (_, i) =>
      all.filter((c) => new Date(c.createdAt).getUTCHours() === i).length,
  );
  const max = Math.max(1, ...hourCounts);
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR SUPPORT, WORKING TOGETHER</span>
          <h1>A clear view. A lighter workload.</h1>
          <p>Every channel. Every action. Every resolution, right here.</p>
        </div>
        <span className="date-range">
          <Clock size={14} /> This demo session
        </span>
      </div>
      <div className="overview-intro">
        <div>
          <span className="badge accent">
            <Sparkles size={12} /> Your live workspace
          </span>
          <h2>
            Meet the support team
            <br />
            that follows through.
          </h2>
          <p>
            Send an email, talk to your voice agent, or start a chat.
            <br />
            Watch ResolveOS turn a customer request into a real result.
          </p>
          <Button asChild size="sm">
            <Link href="/workspace/inbox">
              Try your first request <ArrowUpRight size={15} />
            </Link>
          </Button>
        </div>
        <div className="intro-visual">
          <span className="intro-channel">
            <Mail size={20} />
          </span>
          <span className="intro-channel">
            <AudioLines size={22} />
          </span>
          <span className="intro-channel">
            <MessageSquare size={20} />
          </span>
          <div className="intro-lines" />
          <div className="intro-resolve">
            <ShieldCheck size={25} />
            <span>Understand. Decide. Resolve.</span>
          </div>
          <small>REAL AI · YOUR SANDBOX · YOUR CONTROL</small>
        </div>
      </div>
      <div className="metrics-grid">
        {metrics.map((m) => (
          <div className="metric" key={m.label}>
            <div>
              <span>{m.label}</span>
              <m.icon size={16} />
            </div>
            <strong>{m.value}</strong>
            <small>{m.sub}</small>
          </div>
        ))}
      </div>
      <div className="overview-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <strong>Support activity</strong>
              <small>Actual requests by hour · UTC</small>
            </div>
            <span className="chart-legend">
              <i />
              Requests
            </span>
          </div>
          <div className="activity-chart">
            <div className="chart-axis">
              <span>{max}</span>
              <span>{Math.round(max / 2)}</span>
              <span>0</span>
            </div>
            <div className="chart-bars">
              {hourCounts.map((n, i) => (
                <div
                  className="chart-column"
                  key={i}
                  title={`${String(i).padStart(2, "0")}:00 UTC — ${n} request${n === 1 ? "" : "s"}`}
                >
                  <div
                    style={{
                      height: n ? `${Math.max(3, (n / max) * 100)}%` : "2px",
                    }}
                    className={n ? "has-data" : ""}
                  />
                  {i % 6 === 0 ? (
                    <span>{String(i).padStart(2, "0")}:00</span>
                  ) : null}
                </div>
              ))}
            </div>
            {!all.length ? (
              <div className="chart-empty">
                <Activity size={20} />
                <span>Your first request starts the story.</span>
              </div>
            ) : null}
          </div>
          <div className="chart-footer">
            <div>
              <strong>{rate}%</strong>
              <span>Automation success</span>
            </div>
            <div>
              <strong>{escalated}</strong>
              <span>Human escalations</span>
            </div>
            <div>
              <strong>{w.tickets.length}</strong>
              <span>Support tickets</span>
            </div>
          </div>
        </section>
        <section className="panel channels-panel">
          <div className="panel-heading">
            <strong>Connected channels</strong>
            <span className="eyebrow">3 CHANNELS</span>
          </div>
          {[
            {
              id: "email",
              label: "Email support",
              sub: "From request to resolution",
              href: "inbox",
              icon: Mail,
            },
            {
              id: "voice",
              label: "Voice agent",
              sub: "A real conversation, in real time",
              href: "voice",
              icon: AudioLines,
            },
            {
              id: "chat",
              label: "Live chat",
              sub: "Answers with the power to act",
              href: "chat",
              icon: MessageSquare,
            },
          ].map((c) => (
            <Link
              className="channel-row"
              href={`/workspace/${c.href}`}
              key={c.id}
            >
              <span className={`channel-icon ${c.id}`}>
                <c.icon size={20} />
              </span>
              <div>
                <strong>{c.label}</strong>
                <small>{c.sub}</small>
              </div>
              <span className="channel-count">
                {all.filter((x) => x.channel === c.id).length}
              </span>
              <ArrowUpRight size={15} />
            </Link>
          ))}
          <div className="channel-note">
            <ShieldCheck size={15} />
            <span>One shared knowledge base. One action engine.</span>
          </div>
        </section>
      </div>
      <div className="overview-grid bottom-grid">
        <section className="panel recent-panel">
          <div className="panel-heading">
            <strong>Recent conversations</strong>
            <Link href="/workspace/inbox">
              View inbox <ChevronRight size={14} />
            </Link>
          </div>
          {all.length ? (
            <div className="recent-table">
              <div className="recent-table-head">
                <span>CUSTOMER / REQUEST</span>
                <span>CHANNEL</span>
                <span>STATUS</span>
              </div>
              {all.slice(0, 5).map((c) => {
                const Icon = channelIcons[c.channel];
                return (
                  <Link key={c.id} href="/workspace/inbox">
                    <div>
                      <strong>{c.customer}</strong>
                      <small>{c.subject}</small>
                    </div>
                    <span>
                      <Icon size={14} />
                      {c.channel}
                    </span>
                    <Badge status={c.status} />
                  </Link>
                );
              })}
            </div>
          ) : (
            <Empty
              icon={Inbox}
              title="Your inbox is ready for its first conversation"
              description="Start with a sample customer request. Your results appear here automatically."
              action={
                <Link className="text-button" href="/workspace/inbox">
                  Open email playground <ArrowUpRight size={14} />
                </Link>
              }
            />
          )}
        </section>
        <section className="panel overview-activity">
          <div className="panel-heading">
            <strong>Live activity</strong>
            <Link href="/workspace/activity">
              View all <ChevronRight size={14} />
            </Link>
          </div>
          <Timeline events={w.events.slice(-4)} compact />
        </section>
      </div>
      <div className="overview-footnote">
        <ShieldCheck size={16} />
        <p>
          These numbers reflect your interactions only. Estimated time saved
          assumes five minutes of manual handling per resolved request, minus
          measured AI processing time.
        </p>
        <span>Session expires {time(snapshot!.sessionExpiresAt)}</span>
      </div>
    </>
  );
}

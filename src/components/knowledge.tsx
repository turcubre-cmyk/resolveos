"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Globe,
  BookOpen,
  Search,
  Plus,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Check,
  MessagesSquare,
  RefreshCw,
  FileText,
} from "lucide-react";
import { Button } from "./ui/button";
import { useWorkspace } from "./workspace-context";
import { Badge } from "./shared";
const sites = [
  {
    name: "MDN Web Docs · Accessibility",
    url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility",
  },
  { name: "Example domain", url: "https://example.com" },
  {
    name: "Apify documentation",
    url: "https://docs.apify.com/platform/actors",
  },
];
export function KnowledgeBase() {
  const { snapshot, busy, request, notify } = useWorkspace();
  const [url, setUrl] = useState(sites[0].url);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [extract, setExtract] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const w = snapshot!.workspace;
  const running = w.crawls.find((c) =>
    ["READY", "RUNNING", "PROCESSING", "SUCCEEDED"].includes(c.status),
  );
  useEffect(() => {
    if (!running) return;
    const id = running.id;
    const timer = setInterval(() => {
      if (!busy)
        void request("/api/knowledge", {
          operation: "poll",
          crawlId: id,
        }).catch((e) => setError(e.message));
    }, 8000);
    return () => clearInterval(timer);
  }, [running, busy, request]);
  async function start() {
    setError("");
    try {
      await request("/api/knowledge", { operation: "start", url });
      notify(
        "Apify extraction started. Results will be imported when the run finishes.",
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const entries = w.knowledge.filter(
    (k) =>
      (tab === "all" || k.kind === tab) &&
      (k.title + " " + k.content + " " + k.category)
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">GOOD SUPPORT STARTS WITH GOOD CONTEXT</span>
          <h1>
            Knowledge Base{" "}
            <span className="title-count">{w.knowledge.length}</span>
          </h1>
          <p>A shared source of truth for every conversation.</p>
        </div>
        <Button onClick={() => setExtract(!extract)}>
          <Plus size={16} />
          Extract a website
        </Button>
      </div>
      <div className="knowledge-banner">
        <div className="knowledge-banner-icon">
          <BookOpen size={25} />
        </div>
        <div>
          <h3>Your agent knows where to look.</h3>
          <p>
            Sandbox policies guide the actions. Website extracts add sourced
            information. Nothing is invented when a detail is missing.
          </p>
        </div>
        <Button variant="secondary" size="sm" asChild>
          <Link href="/workspace/chat">
            <MessagesSquare size={15} />
            Ask your agent
          </Link>
        </Button>
      </div>
      {extract ? (
        <section className="panel extraction-panel">
          <div className="panel-heading">
            <div>
              <strong>Connect a public source</strong>
              <small>
                Real Apify extraction → n8n normalization → Groq categorization
              </small>
            </div>
            <Globe size={19} />
          </div>
          <div className="extraction-body">
            <label htmlFor="website">Approved demonstration website</label>
            <div className="extraction-controls">
              <select
                id="website"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              >
                {sites.map((s) => (
                  <option value={s.url} key={s.url}>
                    {s.name}
                  </option>
                ))}
              </select>
              <Button disabled={busy || !!running} onClick={() => void start()}>
                {busy || running ? (
                  <Loader2 size={16} className="spin" />
                ) : (
                  <Globe size={16} />
                )}
                Start extraction
              </Button>
            </div>
            <small className="source-url">{url}</small>
            <div className="inline-safety">
              <ShieldCheck size={15} />
              <span>
                One approved page per run. Two crawls per session per day.
                Website text is treated as untrusted data.
              </span>
            </div>
            {error ? (
              <div className="error-banner" role="alert">
                {error}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
      {w.crawls.length ? (
        <section className="panel crawl-runs">
          <div className="panel-heading">
            <strong>Extraction runs</strong>
            <span>Live provider status</span>
          </div>
          {w.crawls.map((c) => (
            <details key={c.id}>
              <summary>
                <span className="source-icon">
                  <Globe size={18} />
                </span>
                <div>
                  <strong>{new URL(c.url).hostname}</strong>
                  <small>Apify run {c.runId}</small>
                </div>
                <Badge status={c.status} />
                {["RUNNING", "READY", "SUCCEEDED"].includes(c.status) ? (
                  <button
                    aria-label="Refresh extraction"
                    disabled={busy}
                    onClick={(e) => {
                      e.preventDefault();
                      void request("/api/knowledge", {
                        operation: "poll",
                        crawlId: c.id,
                      }).catch((e) => setError(e.message));
                    }}
                  >
                    <RefreshCw size={15} />
                  </button>
                ) : null}
              </summary>
              <div className="crawl-details">
                {c.error ? <p className="error-text">{c.error}</p> : null}
                {c.pages.length ? (
                  c.pages.map((p) => (
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      key={p.url}
                    >
                      <FileText size={14} />
                      {p.title}
                      <ExternalLink size={13} />
                    </a>
                  ))
                ) : (
                  <p>
                    Waiting for readable pages from the provider. No knowledge
                    has been fabricated.
                  </p>
                )}
              </div>
            </details>
          ))}
        </section>
      ) : null}
      <div className="knowledge-toolbar">
        <div className="tabs" role="tablist" aria-label="Knowledge source">
          <button
            role="tab"
            aria-selected={tab === "all"}
            className={tab === "all" ? "active" : ""}
            onClick={() => setTab("all")}
          >
            All knowledge <span>{w.knowledge.length}</span>
          </button>
          <button
            role="tab"
            aria-selected={tab === "sandbox"}
            className={tab === "sandbox" ? "active" : ""}
            onClick={() => setTab("sandbox")}
          >
            Sandbox handbook
          </button>
          <button
            role="tab"
            aria-selected={tab === "website"}
            className={tab === "website" ? "active" : ""}
            onClick={() => setTab("website")}
          >
            Website sources
          </button>
        </div>
        <div className="search-input">
          <Search size={16} />
          <input
            aria-label="Search knowledge"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search knowledge…"
          />
        </div>
      </div>
      <div className="knowledge-grid">
        {entries.map((k) => (
          <article
            key={k.id}
            className={`knowledge-card ${expanded === k.id ? "expanded" : ""}`}
          >
            <div className="knowledge-card-top">
              <span className="knowledge-category">
                <BookOpen size={16} />
                {k.category}
              </span>
              <span className={`knowledge-kind ${k.kind}`}>
                {k.kind === "sandbox" ? "Sandbox" : "Extracted"}
              </span>
            </div>
            <button
              className="knowledge-title"
              onClick={() => setExpanded(expanded === k.id ? null : k.id)}
              aria-expanded={expanded === k.id}
            >
              <h3>{k.title}</h3>
            </button>
            <p className={expanded === k.id ? "" : "clamped"}>{k.content}</p>
            <div className="knowledge-source">
              {k.kind === "website" ? (
                <a href={k.source} target="_blank" rel="noreferrer">
                  <Globe size={13} />
                  {new URL(k.source).hostname}
                  <ExternalLink size={12} />
                </a>
              ) : (
                <span>
                  <ShieldCheck size={13} />
                  {k.source}
                </span>
              )}
              <button
                aria-label={
                  expanded === k.id ? "Collapse entry" : "Read full entry"
                }
                onClick={() => setExpanded(expanded === k.id ? null : k.id)}
              >
                {expanded === k.id ? "Less" : "Read"}
              </button>
            </div>
          </article>
        ))}
        {!entries.length ? (
          <div className="empty knowledge-empty">
            <Globe size={28} />
            <h3>No matching knowledge yet</h3>
            <p>Extract an approved website or change your search.</p>
          </div>
        ) : null}
      </div>
      <div className="knowledge-footer">
        <Check size={14} /> Available to email, voice, and live chat agents.
        Imported websites cannot override sandbox policies.
      </div>
    </>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Inbox,
  AudioLines,
  MessagesSquare,
  BookOpen,
  Workflow,
  Activity,
  Settings,
  ChevronsUpDown,
  Sun,
  Moon,
  PanelLeftClose,
  Menu,
  ShieldCheck,
  ArrowUpRight,
  Command,
  ChevronRight,
} from "lucide-react";
import { useWorkspace } from "./workspace-context";
import { Button } from "./ui/button";
export const navigation = [
  { id: "overview", name: "Overview", icon: LayoutDashboard },
  { id: "inbox", name: "Unified Inbox", icon: Inbox },
  { id: "voice", name: "Voice Agent", icon: AudioLines },
  { id: "chat", name: "Live Chat", icon: MessagesSquare },
  { id: "knowledge", name: "Knowledge Base", icon: BookOpen },
  { id: "automations", name: "Automations", icon: Workflow },
  { id: "activity", name: "Activity Monitor", icon: Activity },
  { id: "settings", name: "Settings", icon: Settings },
];
export function Logo({ word = true }: { word?: boolean }) {
  return (
    <span className="logo">
      <span className="logo-mark">
        <i />
        <i />
        <i />
        <i />
      </span>
      {word ? (
        <span>
          Resolve<span className="logo-os">OS</span>
        </span>
      ) : null}
    </span>
  );
}
export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  function toggle() {
    const next = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("resolveos-theme", next ? "dark" : "light");
    setDark(next);
  }
  return (
    <Button
      size="icon"
      variant="ghost"
      onClick={toggle}
      aria-label="Toggle color theme"
    >
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </Button>
  );
}
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { snapshot } = useWorkspace();
  const [mobile, setMobile] = useState(false);
  const current = navigation.find((n) => path.endsWith(n.id)) || navigation[0];
  const waiting =
    snapshot?.workspace.conversations.filter(
      (c) => c.status === "escalated" || c.status === "awaiting_confirmation",
    ).length || 0;
  return (
    <div className="app-shell">
      <a className="skip-link" href="#workspace-main">
        Skip to content
      </a>
      {mobile ? (
        <button
          className="sidebar-backdrop"
          onClick={() => setMobile(false)}
          aria-label="Close navigation"
        />
      ) : null}
      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <div className="sidebar-brand">
          <Link href="/" aria-label="ResolveOS home">
            <Logo />
          </Link>
          <button
            className="mobile-close"
            onClick={() => setMobile(false)}
            aria-label="Close navigation"
          >
            <PanelLeftClose size={18} />
          </button>
        </div>
        <div className="workspace-switch">
          <span className="workspace-avatar">N</span>
          <span>
            <strong>Northstar</strong>
            <small>Demo workspace</small>
          </span>
          <ChevronsUpDown size={14} />
        </div>
        <div className="sidebar-caption">WORKSPACE</div>
        <nav>
          {navigation.slice(0, 7).map((n) => (
            <Link
              className={current.id === n.id ? "active" : ""}
              href={`/workspace/${n.id}`}
              key={n.id}
              onClick={() => setMobile(false)}
            >
              <n.icon size={18} />
              <span>{n.name}</span>
              {n.id === "inbox" && waiting ? (
                <span className="nav-count">{waiting}</span>
              ) : n.id === "voice" ? (
                <span className="nav-new">LIVE</span>
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sandbox-notice">
            <ShieldCheck size={18} />
            <strong>Your own safe sandbox</strong>
            <p>
              Real AI. Fictional business data. Your changes stay in this
              session.
            </p>
            <Link href="/workspace/settings">
              View sandbox records <ArrowUpRight size={13} />
            </Link>
          </div>
          <nav>
            <Link
              className={current.id === "settings" ? "active" : ""}
              href="/workspace/settings"
            >
              <Settings size={18} />
              Settings
            </Link>
          </nav>
          <div className="user-block">
            <span className="visitor-avatar">V</span>
            <span>
              <strong>Guest visitor</strong>
              <small>No account needed</small>
            </span>
            <Command size={16} />
          </div>
        </div>
      </aside>
      <div className="app-body">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu"
              onClick={() => setMobile(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{current.name}</strong>
          </div>
          <div className="topbar-actions">
            <span className="session-pill">
              <span />
              Private demo session
            </span>
            <ThemeToggle />
            <Link
              className="help-link"
              href="/how-it-works"
              aria-label="How ResolveOS works"
            >
              ?
            </Link>
          </div>
        </header>
        <main
          id="workspace-main"
          className={`workspace-content section-${current.id}`}
        >
          {children}
        </main>
        <footer className="workspace-footer">
          <span>
            <ShieldCheck size={13} /> Isolated sandbox · No external emails or
            payments
          </span>
          <span>Built to resolve.</span>
        </footer>
      </div>
    </div>
  );
}

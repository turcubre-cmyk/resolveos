"use client";
import dynamic from "next/dynamic";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useWorkspace } from "./workspace-context";
import { Button } from "./ui/button";
import { Overview } from "./overview";
import { Inbox, LiveChat } from "./support";
import { KnowledgeBase } from "./knowledge";
import { Automations, ActivityMonitor, Settings } from "./operations";
const Voice = dynamic(() => import("./voice").then((m) => m.Voice), {
  ssr: false,
  loading: () => <Skeleton />,
});
function Skeleton() {
  return (
    <div
      className="workspace-skeleton"
      aria-label="Loading workspace"
      role="status"
    >
      <div className="skeleton-heading" />
      <div className="skeleton-line" />
      <div className="skeleton-grid">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} />
        ))}
      </div>
      <div className="skeleton-panel" />
      <span className="sr-only">Preparing your private workspace…</span>
    </div>
  );
}
export function WorkspaceSection({ section }: { section: string }) {
  const { snapshot, error, refresh } = useWorkspace();
  if (!snapshot)
    return error ? (
      <div className="workspace-error">
        <AlertTriangle size={32} />
        <h1>Your workspace couldn’t connect</h1>
        <p>{error}</p>
        <Button variant="secondary" onClick={() => void refresh()}>
          <RefreshCw size={16} />
          Try again
        </Button>
      </div>
    ) : (
      <Skeleton />
    );
  return (
    <>
      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}
      {section === "overview" ? (
        <Overview />
      ) : section === "inbox" ? (
        <Inbox />
      ) : section === "chat" ? (
        <LiveChat />
      ) : section === "voice" ? (
        <Voice />
      ) : section === "knowledge" ? (
        <KnowledgeBase />
      ) : section === "automations" ? (
        <Automations />
      ) : section === "activity" ? (
        <ActivityMonitor />
      ) : (
        <Settings />
      )}
    </>
  );
}

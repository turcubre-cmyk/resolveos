"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import type { AppSnapshot } from "@/lib/types";
interface Context {
  snapshot: AppSnapshot | null;
  error: string;
  busy: boolean;
  refresh: () => Promise<void>;
  request: <T>(path: string, body?: unknown, method?: string) => Promise<T>;
  notify: (message: string) => void;
}
const WorkspaceContext = createContext<Context | null>(null);
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pendingRequests = useRef(0);
  const mounted = useRef(true);
  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/session", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      if (mounted.current) {
        setSnapshot(d);
        setError("");
      }
    } catch (e) {
      if (mounted.current)
        setError(
          e instanceof Error
            ? e.message
            : "Could not connect to your workspace.",
        );
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    const initial = setTimeout(() => void refresh(), 0);
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 4000);
    return () => {
      mounted.current = false;
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  const request = useCallback(
    async <T,>(path: string, body?: unknown, method = "POST"): Promise<T> => {
      pendingRequests.current += 1;
      setBusy(true);
      // Voice tools can overlap and a call can end while a tool is finishing.
      // Serialize requests rather than dropping a tool result or transcript.
      const task = queue.current.then(async () => {
        try {
          const r = await fetch(path, {
            method,
            headers: { "Content-Type": "application/json" },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          });
          const d = await r.json();
          if (!r.ok)
            throw new Error(d.error || "The request could not finish.");
          return d as T;
        } finally {
          await refresh();
        }
      });
      queue.current = task.then(
        () => undefined,
        () => undefined,
      );
      return task.finally(() => {
        pendingRequests.current -= 1;
        if (pendingRequests.current === 0) setBusy(false);
      });
    },
    [refresh],
  );
  return (
    <WorkspaceContext.Provider
      value={{ snapshot, error, busy, refresh, request, notify: setToast }}
    >
      {children}
      {toast ? (
        <div className="toast" role="status">
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            ×
          </button>
        </div>
      ) : null}
    </WorkspaceContext.Provider>
  );
}
export function useWorkspace() {
  const c = useContext(WorkspaceContext);
  if (!c) throw new Error("Workspace provider missing");
  return c;
}

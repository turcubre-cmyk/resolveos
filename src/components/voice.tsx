"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import {
  Mic,
  Phone,
  PhoneOff,
  Volume2,
  ShieldCheck,
  AudioLines,
  Loader2,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { useWorkspace } from "./workspace-context";
import { Button } from "./ui/button";
import { Timeline, Confirmations, Empty, Badge } from "./shared";
import type { ActionName } from "@/lib/types";
type Line = { role: "user" | "assistant"; content: string };
export function Voice() {
  return (
    <ConversationProvider>
      <VoiceExperience />
    </ConversationProvider>
  );
}
function VoiceExperience() {
  const { snapshot, request, refresh, notify, busy } = useWorkspace();
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [lines, setLines] = useState<Line[]>([]);
  const [activeId, setActiveId] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [muted, setMuted] = useState(false);
  const idRef = useRef("");
  const providerRef = useRef("");
  const linesRef = useRef<Line[]>([]);
  const saved = useRef(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const startRef = useRef(0);
  const persist = useCallback(async () => {
    if (!idRef.current || saved.current || !providerRef.current) return;
    saved.current = true;
    try {
      await request("/api/voice", {
        operation: "end",
        conversationId: idRef.current,
        providerConversationId: providerRef.current,
        transcript: linesRef.current,
      });
      notify("Voice transcript and summary saved to your inbox.");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [request, notify]);
  const conversation = useConversation({
    micMuted: muted,
    onConnect: ({ conversationId }) => {
      providerRef.current = conversationId;
      startRef.current = Date.now();
      setStarting(false);
    },
    onMessage: (m) => {
      const line: Line = {
        role: m.source === "user" ? "user" : "assistant",
        content: m.message,
      };
      linesRef.current = [...linesRef.current, line];
      setLines([...linesRef.current]);
    },
    onDisconnect: () => {
      setStarting(false);
      void persist();
    },
    onError: (message) => {
      setError(
        message ||
          "The voice connection failed. Check microphone permissions and the integration configuration.",
      );
      setStarting(false);
    },
    clientTools: {
      support_action: async (p) => {
        try {
          const r = await request<{ result: unknown }>("/api/voice", {
            operation: "tool",
            conversationId: idRef.current,
            action: {
              name: String(p.name) as ActionName,
              recordId: String(p.record_id || ""),
              value: String(p.value || ""),
            },
          });
          return JSON.stringify(r.result);
        } catch (e) {
          return JSON.stringify({
            error: (e as Error).message,
            executed: false,
          });
        }
      },
      retrieve_knowledge: async () => {
        try {
          const r = await request<{ result: unknown }>("/api/voice", {
            operation: "tool",
            conversationId: idRef.current,
            knowledgeQuery: true,
          });
          return JSON.stringify(r.result);
        } catch (e) {
          return JSON.stringify({ error: (e as Error).message });
        }
      },
    },
  });
  const connected = conversation.status === "connected";
  const connecting = starting || conversation.status === "connecting";
  const endSession = conversation.endSession;
  useEffect(() => {
    if (!connected) return;
    const t = setInterval(() => {
      const n = Math.floor((Date.now() - startRef.current) / 1000);
      setSeconds(n);
      if (n >= 180) endSession();
    }, 500);
    return () => clearInterval(t);
  }, [connected, endSession]);
  const getInput = conversation.getInputByteFrequencyData;
  const getOutput = conversation.getOutputByteFrequencyData;
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, 600, 100);
      const data = connected
        ? conversation.isSpeaking
          ? getOutput()
          : getInput()
        : null;
      for (let i = 0; i < 60; i++) {
        const value = data?.[Math.floor((i * (data.length || 60)) / 60)] || 0;
        const h = connected ? Math.max(3, (value / 255) * 85) : 3;
        ctx.fillStyle = connected ? "#7ce4bc" : "#87989b";
        ctx.globalAlpha = connected ? 0.55 + value / 510 : 0.35;
        ctx.beginPath();
        ctx.roundRect(i * 10 + 2, 50 - h / 2, 4, h, 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }, [connected, conversation.isSpeaking, getInput, getOutput]);
  const history = snapshot!.workspace.conversations.filter(
    (c) => c.channel === "voice",
  );
  const current = history.find((c) => c.id === (selectedId || activeId));
  async function start() {
    setError("");
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      const r = await request<{ signedUrl: string; conversationId: string }>(
        "/api/voice",
        { operation: "start" },
      );
      idRef.current = r.conversationId;
      providerRef.current = "";
      linesRef.current = [];
      saved.current = false;
      setActiveId(r.conversationId);
      setSelectedId("");
      setLines([]);
      setSeconds(0);
      conversation.startSession({
        signedUrl: r.signedUrl,
        connectionType: "websocket",
        userId: r.conversationId,
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not start voice support.",
      );
      setStarting(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">A HUMAN FEEL. AN AUTONOMOUS ENGINE.</span>
          <h1>Voice Agent</h1>
          <p>Talk it through. Let your agent take it from there.</p>
        </div>
        <span className="badge neutral">
          <AudioLines size={13} />
          ElevenLabs Conversational AI
        </span>
      </div>
      <div className="voice-layout">
        <section className="voice-stage">
          <div className="voice-stage-top">
            <span className="voice-stage-label">NORTHSTAR SUPPORT</span>
            <span className={`voice-state ${connected ? "connected" : ""}`}>
              <i />
              {connected
                ? conversation.isSpeaking
                  ? "Speaking"
                  : "Listening"
                : connecting
                  ? "Connecting"
                  : "Ready to connect"}
            </span>
          </div>
          <div className={`voice-orb ${connected ? "is-connected" : ""}`}>
            <div className="orb-ring ring-one" />
            <div className="orb-ring ring-two" />
            <div className="orb-core">
              <AudioLines size={64} strokeWidth={1} />
            </div>
            <span className="orb-satellite">
              <Sparkles size={16} />
            </span>
          </div>
          <h2>
            {connected
              ? conversation.isSpeaking
                ? "Let’s get this resolved."
                : "I’m listening."
              : "Good support starts with hello."}
          </h2>
          <p>
            {connected
              ? "Your voice, your sandbox, your conversation."
              : "A real voice conversation, connected to your business knowledge and sandbox actions."}
          </p>
          <canvas
            ref={canvas}
            width={600}
            height={100}
            className="audio-wave"
            aria-label="Live audio frequency visualization"
          />
          <div className="voice-controls">
            {connected || connecting ? (
              <>
                <Button
                  variant="secondary"
                  size="icon"
                  disabled={!connected}
                  onClick={() => setMuted(!muted)}
                  aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                >
                  <Mic size={18} />
                  {muted ? <span className="muted-slash" /> : null}
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    conversation.endSession();
                    setStarting(false);
                  }}
                >
                  <PhoneOff size={17} />
                  End conversation
                </Button>
              </>
            ) : (
              <Button
                disabled={busy || connecting}
                onClick={() => void start()}
              >
                {connecting ? (
                  <Loader2 size={17} className="spin" />
                ) : (
                  <Phone size={17} />
                )}
                Start voice conversation
              </Button>
            )}
          </div>
          <div className="voice-time">
            <span>{`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}</span>
            <span>/ 3:00 maximum</span>
          </div>
          {error ? (
            <div className="voice-error" role="alert">
              {error}
            </div>
          ) : null}
          <div className="voice-safety">
            <ShieldCheck size={14} />
            <span>
              Microphone required · No audio recording · Sandbox actions only
            </span>
          </div>
          <div className="voice-try">
            <span>NOT SURE WHAT TO SAY?</span>
            <p>“Can you check my reservation? The reference is RES-2041.”</p>
          </div>
        </section>
        <aside className="voice-side">
          <section className="panel voice-transcript">
            <div className="panel-heading">
              <strong>Live transcript</strong>
              <Volume2 size={16} />
            </div>
            <div className="voice-lines">
              {(selectedId
                ? current?.messages.map((m) => ({
                    role: m.role,
                    content: m.content,
                  }))
                : lines
              )?.length ? (
                (selectedId ? current!.messages : lines).map((l, i) => (
                  <div key={i} className={`voice-line ${l.role}`}>
                    <span>{l.role === "assistant" ? "ResolveOS" : "You"}</span>
                    <p>{l.content}</p>
                  </div>
                ))
              ) : (
                <Empty
                  icon={Mic}
                  title="A conversation, captured"
                  description="Your live transcript will appear here once connected."
                />
              )}
            </div>
            {current ? (
              <Confirmations
                conversation={current}
                busy={busy}
                onConfirm={(id, pid, approve) =>
                  void request("/api/action", {
                    conversationId: id,
                    proposalId: pid,
                    approve,
                  })
                    .then(() => {
                      void refresh();
                      conversation.sendContextualUpdate(
                        "The visitor processed a UI confirmation. Call the relevant lookup tool again to verify actual record state before describing the result.",
                      );
                    })
                    .catch((e) => setError(e.message))
                }
              />
            ) : null}
          </section>
          <section className="panel voice-activity">
            <div className="panel-heading">
              <strong>Agent activity</strong>
              {current ? <Badge status={current.status} /> : null}
            </div>
            <Timeline
              events={snapshot!.workspace.events
                .filter((e) => e.conversationId === current?.id)
                .slice(-5)}
              compact
            />
          </section>
        </aside>
      </div>
      {current?.summary ? (
        <div className="panel call-summary">
          <Sparkles size={20} />
          <div>
            <h3>Conversation summary</h3>
            <p>{current.summary}</p>
          </div>
        </div>
      ) : null}
      <section className="panel voice-history">
        <div className="panel-heading">
          <strong>Conversation history</strong>
          <span>{history.length} calls</span>
        </div>
        {history.length ? (
          history.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setSelectedId(c.id);
              }}
              disabled={connected || connecting}
            >
              <span className="channel-icon voice">
                <Phone size={16} />
              </span>
              <div>
                <strong>
                  {new Date(c.createdAt).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </strong>
                <small>{c.summary || "Voice support conversation"}</small>
              </div>
              <Badge status={c.status} />
              <ChevronRight size={16} />
            </button>
          ))
        ) : (
          <p className="muted p-5">
            Your calls and summaries will be saved here and in the Unified
            Inbox.
          </p>
        )}
      </section>
    </>
  );
}

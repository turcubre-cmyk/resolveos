"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AudioLines,
  Mail,
  MessageSquare,
  ArrowUpRight,
  Check,
  ShieldCheck,
  Workflow,
  BookOpen,
  MousePointer2,
  Sparkles,
  Play,
  Network,
} from "lucide-react";
import { Logo, ThemeToggle } from "./shell";
import { Button } from "./ui/button";
export function Landing() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link href="/" aria-label="ResolveOS home">
          <Logo />
        </Link>
        <nav>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/workspace/knowledge">Knowledge</Link>
          <Link href="/workspace/automations">Workflows</Link>
        </nav>
        <div>
          <ThemeToggle />
          <Button asChild size="sm">
            <Link href="/workspace/overview">
              Open workspace <ArrowUpRight size={14} />
            </Link>
          </Button>
        </div>
      </header>
      <main>
        <section className="landing-hero">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="hero-copy"
          >
            <span className="overline">
              <span /> THE AUTONOMOUS SUPPORT OPERATING SYSTEM
            </span>
            <h1>
              Customer support that doesn’t just respond.
              <br />
              <em>It resolves.</em>
            </h1>
            <p>
              One autonomous support system for emails, voice calls, and
              customer conversations. Understand, decide, and resolve —
              automatically.
            </p>
            <div className="hero-buttons">
              <Button asChild>
                <Link href="/workspace/inbox">
                  <Play size={15} fill="currentColor" /> Launch live demo
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/how-it-works">
                  Explore how it works <ArrowUpRight size={15} />
                </Link>
              </Button>
            </div>
            <div className="hero-assurance">
              <span>
                <Check size={14} /> No signup
              </span>
              <span>
                <Check size={14} /> No API keys
              </span>
              <span>
                <Check size={14} /> Your own sandbox
              </span>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="product-scene"
          >
            <div className="scene-top">
              <Logo word={false} />
              <span>ONE REQUEST. A COMPLETE RESOLUTION.</span>
              <span className="scene-label">Architecture preview</span>
            </div>
            <div className="scene-grid">
              <div className="scene-channels">
                <div className="scene-channel">
                  <Mail size={18} />
                  <span>Email</span>
                </div>
                <div className="scene-channel featured">
                  <AudioLines size={18} />
                  <span>Voice</span>
                </div>
                <div className="scene-channel">
                  <MessageSquare size={18} />
                  <span>Chat</span>
                </div>
              </div>
              <div className="scene-connector">
                <i />
                <i />
                <i />
              </div>
              <div className="scene-engine">
                <div className="engine-logo">
                  <Logo word={false} />
                </div>
                <strong>
                  Understand.
                  <br />
                  Decide. Act.
                </strong>
                <span>Groq + n8n</span>
                <div className="engine-modules">
                  <BookOpen size={15} />
                  <span>Business knowledge</span>
                </div>
              </div>
              <div className="scene-connector single">
                <i />
              </div>
              <div className="scene-result">
                <div className="scene-check">
                  <ShieldCheck size={24} />
                </div>
                <strong>A real state change.</strong>
                <p>
                  Validated actions.
                  <br />
                  Your confirmation.
                  <br />A complete audit trail.
                </p>
                <Link href="/workspace/inbox">
                  Try a support request <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
            <div className="scene-bottom">
              <span>
                <Network size={13} /> Real integrations. No simulated
                executions.
              </span>
              <span>Sandbox data · Real AI</span>
            </div>
          </motion.div>
        </section>
        <section className="landing-proof">
          <span>THE TOOLS BEHIND THE RESOLUTION</span>
          <div>
            <strong>
              Groq<span>Inference</span>
            </strong>
            <strong>
              ElevenLabs<span>Voice</span>
            </strong>
            <strong>
              n8n<span>Orchestration</span>
            </strong>
            <strong>
              Apify<span>Knowledge</span>
            </strong>
            <strong>
              Postgres<span>Persistence</span>
            </strong>
          </div>
        </section>
        <section className="landing-value">
          <div>
            <span className="overline">BEYOND THE ANSWER</span>
            <h2>
              Helpful is good.
              <br />
              Handled is better.
            </h2>
            <p>
              A support system should do the work, keep you in control, and show
              its receipts.
            </p>
          </div>
          <article>
            <span className="value-icon">
              <BookOpen size={22} />
            </span>
            <h3>Grounded in your business</h3>
            <p>
              Retrieve real knowledge with sources. Use explicit policies
              instead of invented answers.
            </p>
          </article>
          <article>
            <span className="value-icon">
              <MousePointer2 size={22} />
            </span>
            <h3>Actions, with guardrails</h3>
            <p>
              Look up orders, change bookings, and create tickets. Confirm
              consequential changes before they happen.
            </p>
          </article>
          <article>
            <span className="value-icon">
              <Workflow size={22} />
            </span>
            <h3>Nothing behind the curtain</h3>
            <p>
              Inspect every workflow event and actual record change in one live
              activity timeline.
            </p>
          </article>
        </section>
        <section className="landing-end">
          <Sparkles size={24} />
          <div>
            <h2>Give it a real problem.</h2>
            <p>
              Pick a scenario, write your own request, or start a voice
              conversation.
            </p>
          </div>
          <Button asChild>
            <Link href="/workspace/inbox">
              Launch live demo <ArrowUpRight size={16} />
            </Link>
          </Button>
        </section>
      </main>
      <footer className="landing-footer">
        <Logo />
        <p>
          A portfolio application. Northstar is fictional. AI processing and
          integrations are real.
        </p>
        <Link href="/workspace/settings">Demo details</Link>
      </footer>
    </div>
  );
}

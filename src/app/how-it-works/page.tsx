import Link from "next/link";
import { Logo } from "@/components/shell";
import { Button } from "@/components/ui/button";
import {
  Mail,
  BrainCircuit,
  BookOpen,
  ShieldCheck,
  Workflow,
  CheckCheck,
} from "lucide-react";
export default function HowItWorks() {
  const steps = [
    {
      icon: Mail,
      title: "A customer reaches out",
      text: "Write a message, choose a scenario, or speak to the voice agent. Your private sandbox has fictional customers, orders, and reservations.",
    },
    {
      icon: BrainCircuit,
      title: "AI understands the request",
      text: "Groq classifies the request, assesses urgency, and selects structured actions. The system never exposes private reasoning.",
    },
    {
      icon: BookOpen,
      title: "Knowledge adds the context",
      text: "Retrieve governing sandbox policies and relevant website extracts. Every external knowledge entry keeps its original source URL.",
    },
    {
      icon: ShieldCheck,
      title: "Rules govern every action",
      text: "Server-side schemas and business policy checks validate each action. Cancellations, booking changes, and contact updates require a separate confirmation.",
    },
    {
      icon: Workflow,
      title: "n8n coordinates the work",
      text: "Authenticated workflows dispatch single-use jobs to the application. The resulting updates are persisted in Postgres and logged as actual execution events.",
    },
    {
      icon: CheckCheck,
      title: "The outcome is visible",
      text: "Read the reply, inspect the record changes, and follow the timeline. Unsupported or complex issues create a ticket in the sandbox human queue.",
    },
  ];
  return (
    <div className="how-page">
      <header>
        <Link href="/">
          <Logo />
        </Link>
        <Button asChild size="sm">
          <Link href="/workspace/inbox">Launch live demo</Link>
        </Button>
      </header>
      <main>
        <span className="overline">FROM REQUEST TO RESOLUTION</span>
        <h1>
          Support with the ability
          <br />
          to follow through.
        </h1>
        <p className="how-intro">
          A real application pipeline, with a clear boundary between fictional
          business records and live AI processing.
        </p>
        <div className="how-steps">
          {steps.map((s) => (
            <article key={s.title}>
              <span>
                <s.icon size={22} />
              </span>
              <div>
                <h2>{s.title}</h2>
                <p>{s.text}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="notice">
          <ShieldCheck size={20} />
          <p>
            No external emails are sent. No real payments are made. Demo
            sessions expire after 24 hours. Voice calls are capped at three
            minutes and crawls at one approved page per run. Do not enter real
            personal or confidential information.
          </p>
        </div>
        <Button asChild>
          <Link href="/workspace/overview">Explore your workspace</Link>
        </Button>
      </main>
    </div>
  );
}

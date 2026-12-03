import { notFound } from "next/navigation";
import { WorkspaceSection } from "@/components/workspace-section";
const sections = [
  "overview",
  "inbox",
  "voice",
  "chat",
  "knowledge",
  "automations",
  "activity",
  "settings",
];
export function generateStaticParams() {
  return sections.map((section) => ({ section }));
}
export default async function Section({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.includes(section)) notFound();
  return <WorkspaceSection section={section} />;
}

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
const project = JSON.parse(fs.readFileSync(".vercel/project.json", "utf8"));
if (project.projectName !== "resolveos")
  throw new Error("Refusing to configure a different project");
const cache = path.join(process.env.LOCALAPPDATA, "npm-cache", "_npx");
const candidates = fs
  .readdirSync(cache)
  .map((d) => path.join(cache, d, "node_modules/vercel/package.json"))
  .filter((f) => fs.existsSync(f))
  .map((f) => ({ f, p: JSON.parse(fs.readFileSync(f, "utf8")) }))
  .sort((a, b) => parseInt(b.p.version) - parseInt(a.p.version));
if (!candidates.length) throw new Error("Install Vercel CLI first");
const chosen = candidates[0];
const cli = path.join(
  path.dirname(chosen.f),
  typeof chosen.p.bin === "string" ? chosen.p.bin : chosen.p.bin.vercel,
);
const keys = [
  "GROQ_API_KEY",
  "GROQ_MODEL",
  "ELEVENLABS_API_KEY",
  "ELEVENLABS_AGENT_ID",
  "APIFY_API_TOKEN",
  "APIFY_ACTOR_ID",
  "N8N_BASE_URL",
  "N8N_WEBHOOK_SECRET",
];
for (const name of keys) {
  if (!process.env[name]) throw new Error(`${name} is missing`);
  const child = spawnSync(
    process.execPath,
    [
      cli,
      "env",
      "add",
      name,
      "--environment",
      "production",
      "--force",
      "--sensitive",
      "--yes",
      "--scope",
      "turcubre-cmyks-projects",
    ],
    {
      input: process.env[name],
      encoding: "utf8",
      env: process.env,
      timeout: 120000,
    },
  );
  if (child.status !== 0) {
    console.error(
      `Failed to configure ${name}.`,
      (child.stderr || child.stdout || "")
        .replaceAll(process.env[name], "[redacted]")
        .slice(-1000),
    );
    process.exit(1);
  }
  console.log(`Configured production variable: ${name}`);
}

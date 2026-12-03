import { spawnSync } from "node:child_process";
const c = spawnSync("git", ["credential", "fill"], {
  input: "protocol=https\nhost=github.com\n\n",
  encoding: "utf8",
  env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "Never" },
});
if (c.status !== 0)
  throw new Error(
    "GitHub credential unavailable; authenticate Git before publishing.",
  );
const credentials = Object.fromEntries(
  c.stdout
    .trim()
    .split("\n")
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);
if (!credentials.password) throw new Error("GitHub authentication unavailable");
const headers = {
  Authorization: `Bearer ${credentials.password}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "Content-Type": "application/json",
};
const profile = await fetch("https://api.github.com/user", { headers });
if (!profile.ok) throw new Error("GitHub identity check failed");
const user = await profile.json();
const fullName = user.login + "/resolveos";
const existing = await fetch("https://api.github.com/repos/" + fullName, {
  headers,
});
if (existing.ok) {
  console.log("Repository already exists:", fullName);
  process.exit(0);
}
if (existing.status !== 404)
  throw new Error("Repository availability check failed");
const created = await fetch("https://api.github.com/user/repos", {
  method: "POST",
  headers,
  body: JSON.stringify({
    name: "resolveos",
    description:
      "Autonomous customer support: real Groq, ElevenLabs, n8n, Apify and isolated persistent sandbox actions.",
    private: false,
    auto_init: false,
    homepage: process.env.PUBLIC_APP_URL || "",
  }),
});
if (!created.ok)
  throw new Error(`GitHub repository creation failed: HTTP ${created.status}`);
const repo = await created.json();
console.log("Created public repository:", repo.html_url);
const remote = spawnSync("git", ["remote", "add", "origin", repo.clone_url], {
  encoding: "utf8",
});
if (remote.status !== 0) throw new Error("Could not set Git remote");
const push = spawnSync("git", ["push", "-u", "origin", "HEAD:main"], {
  stdio: "inherit",
  env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "Never" },
});
if (push.status !== 0) process.exit(1);

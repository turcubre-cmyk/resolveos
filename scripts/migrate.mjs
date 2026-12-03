import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);
await sql`CREATE TABLE IF NOT EXISTS resolveos_sessions (id uuid PRIMARY KEY,data jsonb NOT NULL,expires_at timestamptz NOT NULL,busy_until timestamptz,lock_id uuid)`;
await sql`CREATE TABLE IF NOT EXISTS resolveos_usage (key text PRIMARY KEY,count integer NOT NULL DEFAULT 0)`;
await sql`CREATE TABLE IF NOT EXISTS resolveos_jobs (id uuid PRIMARY KEY,session_id uuid NOT NULL REFERENCES resolveos_sessions(id) ON DELETE CASCADE,kind text NOT NULL,payload jsonb NOT NULL,state text NOT NULL DEFAULT 'pending',result jsonb,error text,created_at timestamptz NOT NULL DEFAULT now())`;
await sql`CREATE INDEX IF NOT EXISTS resolveos_jobs_session_idx ON resolveos_jobs(session_id)`;
await sql`DELETE FROM resolveos_sessions WHERE expires_at<now()`;
console.log("ResolveOS schema ready. Expired demo sessions removed.");

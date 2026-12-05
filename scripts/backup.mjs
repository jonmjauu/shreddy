#!/usr/bin/env node
// One-off backup, for cron or before upgrades: `npm run backup` (the app must be running).
// Goes through the app's own endpoint so it works with every database.
import { createHmac } from "node:crypto";

const url = process.env.SHREDDY_URL ?? "http://localhost:3000";
const headers = {};
if (process.env.APP_PASSWORD) {
  // Same session cookie the login page sets (see src/lib/session.ts).
  const token = createHmac("sha256", process.env.APP_PASSWORD)
    .update("shreddy-session-v1")
    .digest("hex");
  headers.cookie = `shreddy_session=${token}`;
}
const res = await fetch(`${url}/api/backups`, { method: "POST", headers });
if (!res.ok) {
  console.error(`Backup failed: ${res.status} ${await res.text()}`);
  process.exit(1);
}
console.log(await res.json());

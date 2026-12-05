/**
 * Scheduled database backups. Each backup is a full JSON export (the same format as
 * Settings → Export), so it restores into any of the supported databases via Settings → Import.
 *
 *   BACKUP_DIR             folder for backup files (default ./data/backups)
 *   BACKUP_INTERVAL_HOURS  hours between automatic backups; 0 turns them off (default 24)
 *   BACKUP_KEEP            how many backups to keep (default 14)
 */
import fs from "node:fs/promises";
import path from "node:path";
import { getStore } from "@/lib/storage";
import { exportAll } from "@/lib/storage/transfer";

export const backupDir = () =>
  path.resolve(
    /*turbopackIgnore: true*/ process.env.BACKUP_DIR || "./data/backups",
  );
const keep = () => Math.max(1, Number(process.env.BACKUP_KEEP) || 14);
export const intervalHours = () => {
  const raw = process.env.BACKUP_INTERVAL_HOURS;
  const n = raw === undefined || raw === "" ? 24 : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 24;
};

const NAME = /^shreddy-backup-\d{8}-\d{6}\.json$/;
export const isBackupName = (name: string) => NAME.test(name);

export type BackupInfo = { name: string; bytes: number; createdAt: string };

export async function listBackups(): Promise<BackupInfo[]> {
  const dir = backupDir();
  const names = await fs.readdir(dir).catch(() => [] as string[]);
  const out: BackupInfo[] = [];
  for (const name of names.filter(isBackupName)) {
    const st = await fs.stat(path.join(dir, name));
    out.push({ name, bytes: st.size, createdAt: st.mtime.toISOString() });
  }
  return out.sort((a, b) => (a.name < b.name ? 1 : -1));
}

export async function createBackup(now = new Date()): Promise<BackupInfo> {
  const dir = backupDir();
  await fs.mkdir(dir, { recursive: true });
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace("T", "-")
    .slice(0, 15);
  const name = `shreddy-backup-${stamp}.json`;
  const file = path.join(dir, name);
  const body = JSON.stringify(await exportAll(getStore()));
  // Write then rename, so a crash never leaves a half-written backup.
  await fs.writeFile(`${file}.tmp`, body);
  await fs.rename(`${file}.tmp`, file);
  for (const old of (await listBackups()).slice(keep()))
    await fs.rm(path.join(dir, old.name), { force: true });
  return { name, bytes: Buffer.byteLength(body), createdAt: now.toISOString() };
}

/** Starts the timer once per server process. A backup runs if the newest is older than the interval. */
export function startBackupSchedule() {
  const hours = intervalHours();
  const g = globalThis as { __shreddyBackupTimer?: NodeJS.Timeout };
  if (hours === 0 || g.__shreddyBackupTimer) return;
  const tick = async () => {
    try {
      const newest = (await listBackups())[0];
      const age = newest ? Date.now() - Date.parse(newest.createdAt) : Infinity;
      if (age >= hours * 3_600_000) await createBackup();
    } catch (e) {
      console.error("[shreddy] backup failed:", e);
    }
  };
  // Check hourly (and shortly after start), so backups survive restarts on schedule.
  setTimeout(tick, 60_000).unref();
  g.__shreddyBackupTimer = setInterval(tick, 3_600_000);
  g.__shreddyBackupTimer.unref();
}

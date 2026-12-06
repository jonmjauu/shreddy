import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ImportForm } from "@/components/import-form";
import { Card, CardTitle } from "@/components/ui/card";
import { parseDatabaseUrl } from "@/lib/storage/connect";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { backupDir, intervalHours, listBackups } from "@/lib/backup";
import { backupNow, revokeDeviceToken } from "./actions";
import { getStore } from "@/lib/storage";

const LABELS = {
  sqlite: "SQLite (local file)",
  postgres: "PostgreSQL / Supabase",
  mysql: "MySQL / MariaDB",
};

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Where your data lives and how to move it."
      />
      <div className="space-y-4">
        <Suspense fallback={<Card className="h-32" />}>
          <StorageCard />
        </Suspense>
        <Card>
          <CardTitle>Backup and move</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            Export everything to a JSON file, then import it into another
            Shreddy install, for example when moving from SQLite to MySQL.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href="/api/export"
              className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand/90"
            >
              Export data
            </a>
            <ImportForm />
          </div>
        </Card>
        <Suspense fallback={<Card className="h-32" />}>
          <BackupsCard />
        </Suspense>
        <Suspense fallback={<Card className="h-24" />}>
          <DevicesCard />
        </Suspense>
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Import from devices</CardTitle>
            <p className="text-sm text-muted-foreground">
              Steps, sleep and weight from Apple Health, Google Fit or Garmin.
            </p>
          </div>
          <Link
            href="/settings/devices"
            className="text-sm font-medium text-brand"
          >
            Import
          </Link>
        </Card>
      </div>
    </>
  );
}

/** Reads DATABASE_URL at request time so the page reflects the running server's config. */
async function StorageCard() {
  await connection();
  const { dialect, url } = parseDatabaseUrl(process.env.DATABASE_URL);
  return (
    <Card>
      <CardTitle>Storage</CardTitle>
      <p className="mt-2 text-sm">{LABELS[dialect]}</p>
      {dialect === "sqlite" && (
        <p className="mt-1 font-mono text-xs text-muted-foreground">{url}</p>
      )}
      <p className="mt-2 text-sm text-muted-foreground">
        Change it with the <code>DATABASE_URL</code> setting. See the README.
      </p>
    </Card>
  );
}

async function BackupsCard() {
  await connection();
  const [backups, hours] = [await listBackups(), intervalHours()];
  return (
    <Card>
      <CardTitle>Scheduled backups</CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        {hours === 0
          ? "Automatic backups are off (BACKUP_INTERVAL_HOURS=0)."
          : `A full backup is saved every ${hours} hours`}{" "}
        to <code className="text-xs">{backupDir()}</code>. Restore one with
        Import above.
      </p>
      <form action={backupNow} className="mt-3">
        <Button type="submit" variant="outline">
          Back up now
        </Button>
      </form>
      {backups.length > 0 && (
        <ul className="mt-3 divide-y divide-border text-sm">
          {backups.slice(0, 10).map((b) => (
            <li key={b.name} className="flex justify-between py-2">
              <a href={`/api/backups/${b.name}`} className="text-brand">
                {new Date(b.createdAt).toLocaleString("en-GB")}
              </a>
              <span className="tabular-nums text-muted-foreground">
                {(b.bytes / 1024).toFixed(0)} KB
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

async function DevicesCard() {
  await connection();
  const tokens = (await getStore().list("deviceTokens")).sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1,
  );
  return (
    <Card>
      <CardTitle>Connected apps</CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        Phones signed in to this server with the Shreddy app. Remove one to sign
        it out.
      </p>
      {tokens.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">None yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border text-sm">
          {tokens.map((t) => (
            <li key={t.id} className="flex items-center justify-between py-2">
              <span>
                {t.name}
                <span className="ml-2 text-xs text-muted-foreground">
                  added {new Date(t.createdAt).toLocaleDateString("en-GB")}
                  {t.lastUsedAt
                    ? ` · last used ${new Date(t.lastUsedAt).toLocaleDateString("en-GB")}`
                    : ""}
                </span>
              </span>
              <form action={revokeDeviceToken}>
                <input type="hidden" name="id" value={t.id} />
                <button
                  type="submit"
                  className="text-xs text-muted-foreground hover:text-red-600"
                >
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

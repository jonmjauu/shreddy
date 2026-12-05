import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/coming-soon";
import { ImportForm } from "@/components/import-form";
import { Card, CardTitle } from "@/components/ui/card";
import { parseDatabaseUrl } from "@/lib/storage/connect";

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
              className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand/90"
            >
              Export data
            </a>
            <ImportForm />
          </div>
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

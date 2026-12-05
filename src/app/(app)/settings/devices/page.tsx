import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardTitle } from "@/components/ui/card";
import { addDays, todayISO } from "@/lib/dates";
import { DeviceImporter } from "./importer";

export default function DevicesPage() {
  return (
    <>
      <Link
        href="/settings"
        className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground"
      >
        <ArrowLeft className="size-4" /> Settings
      </Link>
      <PageHeader
        title="Import from devices"
        subtitle="Files are read on this device; only daily steps, sleep and weight are saved."
      />
      <div className="space-y-4">
        <Card>
          <Suspense fallback={<div className="h-24" />}>
            <Importer />
          </Suspense>
        </Card>
        <Card>
          <CardTitle>Where to get the files</CardTitle>
          <ul className="mt-2 space-y-2 text-sm">
            <li>
              <span className="font-medium">Apple Health:</span> Health app →
              your profile picture → Export All Health Data. Choose the{" "}
              <code>export.zip</code> (or the <code>export.xml</code> inside
              it).
            </li>
            <li>
              <span className="font-medium">Google Fit:</span> Google Takeout →
              Fit. Choose the Takeout ZIP or{" "}
              <code>Daily activity metrics.csv</code>.
            </li>
            <li>
              <span className="font-medium">Garmin:</span> Garmin account → Data
              Management → Export Your Data. Choose the ZIP, or the daily
              summary and sleep <code>.json</code> files inside it.
            </li>
            <li>
              <span className="font-medium">Anything else:</span> a CSV with a
              date column and any of steps, sleep (hours or minutes) and weight
              (kg or lb).
            </li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Importing again is safe: each day is updated, not duplicated. Water
            and mood you logged in Shreddy are kept.
          </p>
        </Card>
      </div>
    </>
  );
}

async function Importer() {
  await connection();
  return <DeviceImporter defaultSince={addDays(todayISO(), -90)} />;
}

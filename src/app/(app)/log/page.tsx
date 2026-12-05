import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { getExercises } from "@/lib/data/training";
import { QuickLog } from "./quick-log";

export default function QuickLogPage() {
  return (
    <>
      <PageHeader
        title="Quick log"
        subtitle="Works offline: entries are saved on this device and sync when you're back online."
      />
      <Suspense fallback={<div className="h-96" />}>
        <Log />
      </Suspense>
    </>
  );
}

async function Log() {
  await connection();
  const exercises = (await getExercises()).map((e) => ({
    id: e.id,
    name: e.name,
  }));
  return <QuickLog exercises={exercises} />;
}

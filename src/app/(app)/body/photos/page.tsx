import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardTitle } from "@/components/ui/card";
import { getStore } from "@/lib/storage";
import { formatDay, todayISO } from "@/lib/dates";
import type { ProgressPhoto } from "@/lib/storage/types";
import { deleteProgressPhoto } from "./actions";
import { PhotoUpload } from "./upload";

export default function PhotosPage() {
  return (
    <>
      <Link
        href="/body"
        className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground"
      >
        <ArrowLeft className="size-4" /> Body
      </Link>
      <PageHeader
        title="Progress photos"
        subtitle="Private: stored only in your own database and never sent to AI."
      />
      <Suspense fallback={<div className="h-96" />}>
        <Photos />
      </Suspense>
    </>
  );
}

function Caption({ p }: { p: ProgressPhoto }) {
  return (
    <p className="mt-1 text-xs text-muted-foreground">
      {formatDay(p.takenOn)}
      {p.pose ? ` · ${p.pose}` : ""}
      {p.weightKg ? ` · ${p.weightKg} kg` : ""}
      {p.waistCm ? ` · waist ${p.waistCm} cm` : ""}
      {p.note ? ` · ${p.note}` : ""}
    </p>
  );
}

async function Photos() {
  await connection();
  const photos = (await getStore().list("progressPhotos")).sort((a, b) =>
    a.takenOn === b.takenOn
      ? a.createdAt < b.createdAt
        ? 1
        : -1
      : a.takenOn < b.takenOn
        ? 1
        : -1,
  );
  // Before/after per pose: oldest vs newest.
  const compare = ["front", "side", "back"]
    .map((pose) => {
      const mine = photos.filter((p) => p.pose === pose);
      return mine.length >= 2
        ? { pose, before: mine.at(-1)!, after: mine[0] }
        : null;
    })
    .filter((x) => x !== null);

  return (
    <div className="space-y-4">
      <Card>
        <PhotoUpload today={todayISO()} />
      </Card>
      {compare.map(({ pose, before, after }) => (
        <Card key={pose}>
          <CardTitle>
            Before and after ({pose})
            {before.weightKg && after.weightKg && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {after.weightKg - before.weightKg > 0 ? "+" : ""}
                {(after.weightKg - before.weightKg).toFixed(1)} kg
              </span>
            )}
          </CardTitle>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[before, after].map((p) => (
              <div key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- private photo served from our own API, no optimisation wanted */}
                <img
                  src={`/api/photos/${p.id}`}
                  alt={`${p.pose} photo from ${p.takenOn}`}
                  className="aspect-[3/4] w-full rounded-md object-cover"
                />
                <Caption p={p} />
              </div>
            ))}
          </div>
        </Card>
      ))}
      <Card>
        <CardTitle>All photos</CardTitle>
        {photos.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No photos yet. Same pose, light and time of day each week makes
            changes easiest to see.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((p) => (
              <div key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- private photo served from our own API */}
                <img
                  src={`/api/photos/${p.id}`}
                  alt={`${p.pose ?? "progress"} photo from ${p.takenOn}`}
                  loading="lazy"
                  className="aspect-[3/4] w-full rounded-md object-cover"
                />
                <div className="flex items-start justify-between gap-2">
                  <Caption p={p} />
                  <form action={deleteProgressPhoto}>
                    <input type="hidden" name="id" value={p.id} />
                    <button
                      type="submit"
                      className="mt-1 text-xs text-muted-foreground hover:text-red-600"
                      aria-label="Delete photo"
                    >
                      ✕
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

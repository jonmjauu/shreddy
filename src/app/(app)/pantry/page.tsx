import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardTitle } from "@/components/ui/card";
import { expiryStatus, getPantry } from "@/lib/data/pantry";
import { formatDay, todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { removePantryItem } from "./actions";
import { PantryEditor } from "./pantry-editor";

export default function PantryPage() {
  return (
    <>
      <PageHeader
        title="Pantry"
        subtitle="Add what you have; Shreddy suggests what goes with it and meals that fit your day."
      />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          <PantryEditor />
        </div>
        <Suspense fallback={<Card className="h-48" />}>
          <PantryList />
        </Suspense>
      </div>
    </>
  );
}

const BADGE = {
  expired: { text: "Expired", cls: "bg-red-500/15 text-red-600" },
  today: {
    text: "Expires today",
    cls: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  },
  soon: {
    text: "Expires soon",
    cls: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  },
  ok: null,
  none: null,
} as const;

async function PantryList() {
  await connection();
  const today = todayISO();
  const items = await getPantry();
  return (
    <Card>
      <CardTitle>In your pantry</CardTitle>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Nothing yet. Try “300 g entrecôte”.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {items.map((i) => {
            const badge = BADGE[expiryStatus(i.expiresOn, today)];
            return (
              <li key={i.id} className="flex items-center gap-3 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate">
                    {i.name}
                    {i.grams ? (
                      <span className="text-muted-foreground">
                        {" "}
                        · {i.grams} g
                      </span>
                    ) : null}
                  </p>
                  {i.expiresOn && (
                    <p className="text-xs text-muted-foreground">
                      Best before {formatDay(i.expiresOn)}
                    </p>
                  )}
                </div>
                {badge && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      badge.cls,
                    )}
                  >
                    {badge.text}
                  </span>
                )}
                <form action={removePantryItem}>
                  <input type="hidden" name="id" value={i.id} />
                  <button
                    type="submit"
                    className="text-xs text-muted-foreground hover:text-red-600"
                    aria-label={`Remove ${i.name}`}
                  >
                    ✕
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

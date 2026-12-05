"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CloudOff, RefreshCw } from "lucide-react";
import { flush, pendingOps, subscribe } from "@/lib/offline/queue";

const snapshot = () => `${navigator.onLine ? 1 : 0}:${pendingOps().length}`;

/** Small banner: offline state and changes waiting to sync. Syncs on load, when back online and every 30 s. */
export function SyncStatus() {
  const router = useRouter();
  const state = useSyncExternalStore(subscribe, snapshot, () => "1:0");
  const [online, count] = [state.startsWith("1"), Number(state.split(":")[1])];

  useEffect(() => {
    const run = async () => {
      if (pendingOps().length && (await flush()) === "synced") router.refresh();
    };
    run();
    window.addEventListener("online", run);
    const timer = setInterval(run, 30_000);
    return () => {
      window.removeEventListener("online", run);
      clearInterval(timer);
    };
  }, [router]);

  if (online && count === 0) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-2 bg-amber-100 px-4 py-2 text-xs text-amber-900"
    >
      {online ? (
        <RefreshCw className="size-3.5" />
      ) : (
        <CloudOff className="size-3.5" />
      )}
      {online
        ? `Syncing ${count} change${count === 1 ? "" : "s"}…`
        : `Offline. ${count ? `${count} change${count === 1 ? "" : "s"} saved on this device; they sync when you're back online.` : "Quick log still works."}`}
    </div>
  );
}

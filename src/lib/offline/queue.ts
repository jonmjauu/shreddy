"use client";

/**
 * Device-side queue of offline changes (localStorage). Every change goes through the queue, so
 * logging works the same online and offline; flush() sends it to /api/sync when possible.
 */
import type { OfflineOp } from "./ops";

const KEY = "shreddy:queue";
const EVENT = "shreddy-queue";

type Distribute<T> = T extends unknown ? Omit<T, "id"> : never;
export type NewOp = Distribute<OfflineOp>;

export function pendingOps(): OfflineOp[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as OfflineOp[];
  } catch {
    return [];
  }
}

function save(ops: OfflineOp[]) {
  localStorage.setItem(KEY, JSON.stringify(ops));
  window.dispatchEvent(new Event(EVENT));
}

export function enqueue(op: NewOp): OfflineOp {
  const full = { ...op, id: crypto.randomUUID() } as OfflineOp;
  save([...pendingOps(), full]);
  return full;
}

let flushing: Promise<"synced" | "offline" | "error"> | null = null;

/** Sends queued changes. Resolves "synced" when the queue is empty afterwards. */
export function flush(): Promise<"synced" | "offline" | "error"> {
  flushing ??= (async () => {
    try {
      const ops = pendingOps();
      if (ops.length === 0) return "synced" as const;
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ops }),
      });
      if (!res.ok) return "error" as const;
      const { done = [], rejected = [] } = (await res.json()) as {
        done?: string[];
        rejected?: string[];
      };
      const gone = new Set([...done, ...rejected]);
      // Keep anything queued while this request was in flight.
      save(pendingOps().filter((o) => !gone.has(o.id)));
      return pendingOps().length === 0
        ? ("synced" as const)
        : ("error" as const);
    } catch {
      return "offline" as const;
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

export function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** Local calendar day on this device. */
export function localDay(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

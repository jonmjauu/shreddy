"use client";

import { useEffect, useState } from "react";

/** Counts down from `seconds` starting at `startedAt` (ms). Vibrates and beeps once at zero. */
export function RestTimer({
  startedAt,
  seconds,
}: {
  startedAt: number;
  seconds: number;
}) {
  const [extra, setExtra] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [dismissed, setDismissed] = useState(false);
  const left = Math.ceil((startedAt + (seconds + extra) * 1000 - now) / 1000);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (left !== 0) return;
    navigator.vibrate?.([200, 100, 200]);
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.frequency.value = 880;
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {
      // Audio may be blocked; vibration is enough.
    }
  }, [left]);

  if (dismissed) return null;
  const done = left <= 0;
  const mm = Math.floor(Math.max(0, left) / 60);
  const ss = String(Math.max(0, left) % 60).padStart(2, "0");

  return (
    <div
      role="timer"
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${done ? "bg-brand/15 text-brand" : "bg-muted"}`}
    >
      <span className="font-medium">
        {done ? "Rest done, next set!" : `Rest ${mm}:${ss}`}
      </span>
      {!done && (
        <button
          type="button"
          className="text-xs underline"
          onClick={() => setExtra((e) => e + 30)}
        >
          +30 s
        </button>
      )}
      <button
        type="button"
        className="ml-auto text-xs underline"
        onClick={() => setDismissed(true)}
      >
        {done ? "Dismiss" : "Skip"}
      </button>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Meal } from "@/lib/storage/types";
import { logEstimatedItems, type EstimatedItem } from "../actions";

/** Downscales a photo to max 768 px JPEG so uploads stay small and cheap to analyse. */
async function toDataUrl(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 768 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

export function PhotoEstimate({
  day,
  meal,
  enabled,
}: {
  day: string;
  meal: Meal;
  enabled: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState<EstimatedItem[] | null>(null);
  const [notes, setNotes] = useState("");
  const [hint, setHint] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!enabled) {
    return (
      <p className="text-sm text-muted-foreground">
        Add an <code>OPENROUTER_API_KEY</code> to estimate calories from a
        photo. See the README.
      </p>
    );
  }

  async function onFile(file: File) {
    setStatus("Analysing photo…");
    setItems(null);
    try {
      const image = await toDataUrl(file);
      setPreview(image);
      const res = await fetch("/api/photo-estimate", {
        method: "POST",
        body: JSON.stringify({ image, hint }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Estimate failed");
      setItems(body.items);
      setNotes(body.notes);
      setStatus(
        body.items.length ? null : "No food recognised. Try a clearer photo.",
      );
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Estimate failed");
    }
  }

  const update = (i: number, key: keyof EstimatedItem, v: string) =>
    setItems((prev) =>
      prev!.map((it, j) =>
        j === i
          ? {
              ...it,
              [key]: key === "name" ? v : Number(v.replace(",", ".")) || 0,
            }
          : it,
      ),
    );

  // Scale macros with grams so editing the portion keeps the estimate consistent.
  const rescale = (i: number, grams: string) =>
    setItems((prev) =>
      prev!.map((it, j) => {
        if (j !== i) return it;
        const g = Number(grams.replace(",", ".")) || 0;
        const f = it.grams > 0 ? g / it.grams : 1;
        return {
          ...it,
          grams: g,
          kcal: Math.round(it.kcal * f),
          proteinG: Math.round(it.proteinG * f),
          carbsG: Math.round(it.carbsG * f),
          fatG: Math.round(it.fatG * f),
        };
      }),
    );

  const total = items?.reduce((t, i) => t + i.kcal, 0) ?? 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-border px-4 text-sm font-medium hover:bg-muted">
          <Camera className="size-4" /> Take or choose photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
          />
        </label>
        <Input
          value={hint}
          onChange={(e) => setHint(e.target.value)}
          placeholder="Optional hint, e.g. 'cooked in butter'"
          className="max-w-xs"
        />
      </div>
      {status && <p className="text-sm text-muted-foreground">{status}</p>}
      {items && items.length > 0 && (
        <div className="space-y-2">
          <div className="flex gap-3">
            {preview && (
              // A local data URL preview; next/image adds nothing here.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt="Meal photo"
                className="size-20 rounded-md object-cover"
              />
            )}
            <p className="text-xs text-muted-foreground">
              {notes} Check the amounts before logging.
            </p>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="font-normal">Food</th>
                <th className="font-normal">g</th>
                <th className="font-normal">kcal</th>
                <th className="font-normal">P</th>
                <th className="font-normal">C</th>
                <th className="font-normal">F</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={i}>
                  <td className="py-1 pr-2">
                    <Input
                      value={it.name}
                      onChange={(e) => update(i, "name", e.target.value)}
                      className="h-8"
                    />
                  </td>
                  <td className="w-20 py-1 pr-2">
                    <Input
                      value={it.grams}
                      onChange={(e) => rescale(i, e.target.value)}
                      inputMode="decimal"
                      className="h-8"
                    />
                  </td>
                  {(["kcal", "proteinG", "carbsG", "fatG"] as const).map(
                    (k) => (
                      <td key={k} className="w-16 py-1 pr-2">
                        <Input
                          value={it[k]}
                          onChange={(e) => update(i, k, e.target.value)}
                          inputMode="decimal"
                          className="h-8"
                        />
                      </td>
                    ),
                  )}
                  <td>
                    <button
                      type="button"
                      className="text-xs text-muted-foreground hover:text-red-600"
                      onClick={() =>
                        setItems((p) => p!.filter((_, j) => j !== i))
                      }
                      aria-label="Remove"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button
            disabled={pending}
            onClick={() =>
              start(async () => {
                await logEstimatedItems({ day, meal, items });
                router.push(`/food?day=${day}`);
              })
            }
          >
            {pending ? "Logging…" : `Log ${items.length} items · ${total} kcal`}
          </Button>
        </div>
      )}
    </div>
  );
}

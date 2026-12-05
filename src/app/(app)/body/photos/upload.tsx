"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { addProgressPhoto } from "./actions";

/** Downscales to max 1080 px JPEG in the browser so the photo stays small in the database. */
async function resize(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1080 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

export function PhotoUpload({ today }: { today: string }) {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [pose, setPose] = useState("front");
  const [takenOn, setTakenOn] = useState(today);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const upload = (f: File) =>
    start(async () => {
      setStatus(null);
      try {
        const res = await addProgressPhoto({
          dataUrl: await resize(f),
          pose,
          takenOn,
          note,
        });
        if (res.error) setStatus(res.error);
        else {
          setNote("");
          setStatus("Saved ✓");
          router.refresh();
        }
      } catch {
        setStatus("Couldn't read that image.");
      }
      if (file.current) file.current.value = "";
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <Select
          value={pose}
          onChange={(e) => setPose(e.target.value)}
          className="w-28"
          aria-label="Pose"
        >
          <option value="front">Front</option>
          <option value="side">Side</option>
          <option value="back">Back</option>
        </Select>
        <Input
          type="date"
          value={takenOn}
          max={today}
          onChange={(e) => setTakenOn(e.target.value)}
          className="w-40"
          aria-label="Date taken"
        />
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (optional)"
          className="max-w-56"
        />
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        aria-label="Photo file"
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
      <Button
        type="button"
        disabled={pending}
        onClick={() => file.current?.click()}
      >
        <Camera className="size-4" />
        {pending ? "Saving…" : "Add photo"}
      </Button>
      {status && <p className="text-sm text-muted-foreground">{status}</p>}
    </div>
  );
}

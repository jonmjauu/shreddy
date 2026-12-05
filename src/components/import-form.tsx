"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export function ImportForm() {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function onFile(file: File) {
    setStatus("Importing…");
    const res = await fetch("/api/import", {
      method: "POST",
      body: await file.text(),
    });
    const body = await res.json();
    setStatus(
      res.ok
        ? `Imported ${body.imported} records.`
        : `Import failed: ${body.error}`,
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        ref={input}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => input.current?.click()}
      >
        Import from file
      </Button>
      {status && (
        <span className="text-sm text-muted-foreground">{status}</span>
      )}
    </div>
  );
}

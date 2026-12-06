"use client";

import { useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  AppleHealthParser,
  mergeSummaries,
  parseTextFile,
  type DaySummary,
} from "@/lib/import/parsers";
import { listZip, openZipEntry } from "@/lib/import/zip";
import { importDaySummaries } from "./actions";

const SOURCES = [
  { id: "apple-health", label: "Apple Health" },
  { id: "google-fit", label: "Google Fit" },
  { id: "garmin", label: "Garmin" },
  { id: "csv", label: "Other (CSV)" },
] as const;

/** Streams Apple's export.xml through the parser without loading it into memory. */
async function parseAppleStream(
  stream: ReadableStream<Uint8Array>,
  sinceDay: string,
  onProgress: (records: number) => void,
) {
  const parser = new AppleHealthParser(sinceDay);
  const reader = stream
    .pipeThrough(
      new TextDecoderStream() as unknown as ReadableWritablePair<
        string,
        Uint8Array
      >,
    )
    .getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parser.push(value);
    onProgress(parser.records);
  }
  return parser.result();
}

async function parseFile(
  file: File,
  sinceDay: string,
  onProgress: (msg: string) => void,
): Promise<DaySummary[]> {
  if (/\.zip$/i.test(file.name)) {
    const entries = await listZip(file);
    const apple = entries.find((e) => /(^|\/)export\.xml$/i.test(e.name));
    if (apple)
      return parseAppleStream(await openZipEntry(file, apple), sinceDay, (n) =>
        onProgress(
          `Reading Apple Health… ${n.toLocaleString("en-GB")} records`,
        ),
      );
    // Other ZIPs (Garmin, Google Takeout): read every JSON/CSV inside.
    const lists: DaySummary[][] = [];
    for (const e of entries.filter((e) => /\.(json|csv)$/i.test(e.name))) {
      onProgress(`Reading ${e.name}…`);
      const text = await new Response(await openZipEntry(file, e)).text();
      lists.push(parseTextFile(e.name, text));
    }
    return mergeSummaries(...lists);
  }
  if (/\.xml$/i.test(file.name))
    return parseAppleStream(file.stream(), sinceDay, (n) =>
      onProgress(`Reading Apple Health… ${n.toLocaleString("en-GB")} records`),
    );
  return parseTextFile(file.name, await file.text());
}

export function DeviceImporter({ defaultSince }: { defaultSince: string }) {
  const [source, setSource] = useState<string>("apple-health");
  const [since, setSince] = useState(defaultSince);
  const [status, setStatus] = useState<string | null>(null);
  const [preview, setPreview] = useState<DaySummary[] | null>(null);
  const [pending, start] = useTransition();

  const read = (files: FileList) =>
    start(async () => {
      setPreview(null);
      try {
        const lists: DaySummary[][] = [];
        for (const f of Array.from(files))
          lists.push(await parseFile(f, since, setStatus));
        const days = mergeSummaries(...lists).filter((d) => d.day >= since);
        setPreview(days);
        setStatus(
          days.length
            ? `Found ${days.length} days with data. Check the preview, then import.`
            : "No steps, sleep or weight found in that file.",
        );
      } catch (e) {
        setStatus(e instanceof Error ? e.message : "Couldn't read that file.");
      }
    });

  const save = () =>
    start(async () => {
      if (!preview) return;
      const res = await importDaySummaries(source, preview);
      setStatus(
        `Imported ${res.days} days of steps and sleep and ${res.weights} weigh-ins.`,
      );
      setPreview(null);
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-muted-foreground">
          From
          <Select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="mt-1 w-40"
          >
            {SOURCES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </label>
        <label className="text-xs text-muted-foreground">
          Import days since
          <input
            type="date"
            value={since}
            onChange={(e) => setSince(e.target.value)}
            className="mt-1 block h-10 rounded-md border border-border bg-transparent px-3 text-sm"
          />
        </label>
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white">
          <Upload className="size-4" /> Choose files
          <input
            type="file"
            multiple
            accept=".zip,.xml,.csv,.json"
            className="hidden"
            aria-label="Export files"
            onChange={(e) => e.target.files?.length && read(e.target.files)}
          />
        </label>
      </div>
      {status && <p className="text-sm text-muted-foreground">{status}</p>}
      {preview && preview.length > 0 && (
        <>
          <div className="max-h-64 overflow-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card text-left text-muted-foreground">
                <tr>
                  <th className="px-3 py-1 font-normal">Day</th>
                  <th className="px-3 py-1 text-right font-normal">Steps</th>
                  <th className="px-3 py-1 text-right font-normal">Sleep</th>
                  <th className="px-3 py-1 text-right font-normal">Weight</th>
                </tr>
              </thead>
              <tbody>
                {[...preview].reverse().map((d) => (
                  <tr
                    key={d.day}
                    className="border-t border-border tabular-nums"
                  >
                    <td className="px-3 py-1">{d.day}</td>
                    <td className="px-3 py-1 text-right">
                      {d.steps?.toLocaleString("en-GB") ?? ""}
                    </td>
                    <td className="px-3 py-1 text-right">
                      {d.sleepH ? `${d.sleepH} h` : ""}
                    </td>
                    <td className="px-3 py-1 text-right">
                      {d.weightKg ? `${d.weightKg} kg` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button onClick={save} disabled={pending}>
            {pending ? "Importing…" : `Import ${preview.length} days`}
          </Button>
        </>
      )}
    </div>
  );
}

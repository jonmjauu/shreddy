/**
 * Turns wearable exports into one summary per day (steps, sleep hours, weight). Runs in the
 * browser, so multi-gigabyte exports never leave the device: only the daily numbers are sent.
 *
 * Supported:
 * - Apple Health: export.xml (inside export.zip). Steps and sleep are summed per source, then the
 *   source with the most is kept per day, so iPhone + Watch don't double count.
 * - Google Fit (Takeout): "Daily activity metrics.csv" and similar CSVs.
 * - Garmin (account data export): daily summary JSON (calendarDate + totalSteps), sleep JSON
 *   (calendarDate + deep/light/rem seconds) and weight JSON.
 * - Any CSV with a date column and steps / sleep / weight columns.
 */

export type DaySummary = {
  day: string;
  steps?: number;
  sleepH?: number;
  weightKg?: number;
};

const LB = 0.45359237;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Accepts 2026-11-01, 2026-11-01T.., 2026-11-01 07:00:00 +0100, 01.11.2026 and 11/01/2026 (US). */
export function toDay(raw: string): string | null {
  const s = raw.trim().replace(/^"|"$/g, "");
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return null;
}

/** Combines summaries from several files; later values win per field. */
export function mergeSummaries(...lists: DaySummary[][]): DaySummary[] {
  const by = new Map<string, DaySummary>();
  for (const list of lists)
    for (const d of list) by.set(d.day, { ...by.get(d.day), ...d });
  return [...by.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}

// ---------- Apple Health ----------

const SLEEP_ASLEEP = /HKCategoryValueSleepAnalysisAsleep/;

/** Streaming parser: feed text chunks of export.xml in order, then call result(). */
export class AppleHealthParser {
  private buf = "";
  private steps = new Map<string, Map<string, number>>();
  private sleep = new Map<string, Map<string, number>>();
  private weight = new Map<string, { at: string; kg: number }>();
  records = 0;

  constructor(private sinceDay = "0000-00-00") {}

  push(chunk: string) {
    this.buf += chunk;
    let start = this.buf.indexOf("<Record ");
    while (start !== -1) {
      const end = this.buf.indexOf(">", start);
      if (end === -1) break;
      this.record(this.buf.slice(start, end));
      start = this.buf.indexOf("<Record ", end);
    }
    // Keep only an unfinished tag for the next chunk.
    const tail = this.buf.lastIndexOf("<");
    this.buf = tail === -1 ? "" : this.buf.slice(tail);
  }

  private record(tag: string) {
    const attr = (name: string) =>
      tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? null;
    const type = attr("type");
    if (
      type !== "HKQuantityTypeIdentifierStepCount" &&
      type !== "HKCategoryTypeIdentifierSleepAnalysis" &&
      type !== "HKQuantityTypeIdentifierBodyMass"
    )
      return;
    const startDate = attr("startDate");
    const endDate = attr("endDate");
    if (!startDate || !endDate) return;
    const source = attr("sourceName") ?? "?";
    const value = attr("value") ?? "";
    this.records++;

    if (type === "HKQuantityTypeIdentifierStepCount") {
      const day = startDate.slice(0, 10);
      if (day < this.sinceDay) return;
      add(this.steps, day, source, Number(value) || 0);
    } else if (type === "HKCategoryTypeIdentifierSleepAnalysis") {
      if (!SLEEP_ASLEEP.test(value)) return;
      // A night counts for the day you wake up.
      const day = endDate.slice(0, 10);
      if (day < this.sinceDay) return;
      const hours = (parseDate(endDate) - parseDate(startDate)) / 3_600_000;
      if (hours > 0 && hours < 24) add(this.sleep, day, source, hours);
    } else {
      const day = startDate.slice(0, 10);
      if (day < this.sinceDay) return;
      const n = Number(value);
      if (!n) return;
      const kg = /lb/i.test(attr("unit") ?? "") ? n * LB : n;
      const cur = this.weight.get(day);
      if (!cur || startDate > cur.at)
        this.weight.set(day, { at: startDate, kg });
    }
  }

  result(): DaySummary[] {
    const out = new Map<string, DaySummary>();
    const get = (day: string) =>
      out.get(day) ?? out.set(day, { day }).get(day)!;
    for (const [day, bySource] of this.steps)
      get(day).steps = Math.round(Math.max(...bySource.values()));
    for (const [day, bySource] of this.sleep)
      get(day).sleepH = r1(Math.min(16, Math.max(...bySource.values())));
    for (const [day, w] of this.weight) get(day).weightKg = r1(w.kg);
    return mergeSummaries([...out.values()]);
  }
}

function add(
  m: Map<string, Map<string, number>>,
  day: string,
  source: string,
  v: number,
) {
  const s = m.get(day) ?? m.set(day, new Map()).get(day)!;
  s.set(source, (s.get(source) ?? 0) + v);
}

/** "2026-11-01 07:00:00 +0100" → epoch ms. */
function parseDate(s: string): number {
  const m = s.match(
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})\s*([+-]\d{2})(\d{2})?/,
  );
  return m
    ? Date.parse(`${m[1]}T${m[2]}${m[3]}:${m[4] ?? "00"}`)
    : Date.parse(s);
}

// ---------- CSV (Google Fit and generic) ----------

function splitCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === sep && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

export function parseCsv(text: string): DaySummary[] {
  const lines = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim());
  if (lines.length < 2) return [];
  const sep =
    (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0)
      ? ";"
      : ",";
  const head = splitCsvLine(lines[0], sep).map((h) => h.toLowerCase());
  const find = (test: (h: string) => boolean) => head.findIndex(test);
  const dateCol = find(
    (h) =>
      /^(date|day|calendar ?date|start time|dato)$/.test(h) ||
      h.startsWith("date"),
  );
  const stepsCol = find((h) => /step/.test(h) && !/goal/.test(h));
  const sleepCol = find(
    (h) => /sleep/.test(h) && !/score|goal|start|end/.test(h),
  );
  const weightCol = find((h) => /weight/.test(h) && !/goal|target/.test(h));
  if (
    dateCol === -1 ||
    (stepsCol === -1 && sleepCol === -1 && weightCol === -1)
  )
    return [];
  const sleepInMinutes = sleepCol !== -1 && /min/.test(head[sleepCol]);
  const weightInLb = weightCol !== -1 && /lb/.test(head[weightCol]);
  const num = (s: string | undefined) => {
    const n = Number(
      (s ?? "").replace(/\s/g, "").replace(/,(?=\d{1,2}$)/, "."),
    );
    return Number.isFinite(n) && s !== "" ? n : null;
  };
  const out: DaySummary[] = [];
  for (const line of lines.slice(1)) {
    const c = splitCsvLine(line, sep);
    const day = toDay(c[dateCol] ?? "");
    if (!day) continue;
    const d: DaySummary = { day };
    const steps = stepsCol === -1 ? null : num(c[stepsCol]);
    if (steps !== null && steps > 0) d.steps = Math.round(steps);
    const sleep = sleepCol === -1 ? null : num(c[sleepCol]);
    if (sleep !== null && sleep > 0)
      d.sleepH = r1(sleepInMinutes ? sleep / 60 : sleep);
    const w = weightCol === -1 ? null : num(c[weightCol]);
    if (w !== null && w > 0) d.weightKg = r1(weightInLb ? w * LB : w);
    if (d.steps || d.sleepH || d.weightKg) out.push(d);
  }
  return mergeSummaries(out);
}

// ---------- Garmin JSON ----------

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Walks any Garmin export JSON and picks out daily steps, sleep and weight. */
export function parseGarminJson(text: string): DaySummary[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return [];
  }
  const out: DaySummary[] = [];
  const visit = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(visit);
    if (!isObj(v)) return;
    const dateRaw = v.calendarDate ?? v.date ?? v.summaryDate;
    const day =
      typeof dateRaw === "string"
        ? toDay(dateRaw)
        : isObj(dateRaw) && typeof dateRaw.date === "string"
          ? toDay(dateRaw.date)
          : null;
    if (day) {
      const d: DaySummary = { day };
      const steps = Number(v.totalSteps ?? v.steps);
      if (steps > 0) d.steps = Math.round(steps);
      const sleepSec =
        (Number(v.deepSleepSeconds) || 0) +
        (Number(v.lightSleepSeconds) || 0) +
        (Number(v.remSleepSeconds) || 0);
      const sleepTotal = sleepSec || Number(v.sleepTimeSeconds) || 0;
      if (sleepTotal > 0) d.sleepH = r1(sleepTotal / 3600);
      const w = Number(v.weight);
      // Garmin stores weight in grams.
      if (w > 0) d.weightKg = r1(w > 1000 ? w / 1000 : w);
      if (d.steps || d.sleepH || d.weightKg) out.push(d);
    }
    for (const child of Object.values(v))
      if (typeof child === "object") visit(child);
  };
  visit(data);
  return mergeSummaries(out);
}

/** Picks the parser for a text file by name and content. */
export function parseTextFile(name: string, text: string): DaySummary[] {
  if (/\.json$/i.test(name)) return parseGarminJson(text);
  if (/\.xml$/i.test(name) || text.trimStart().startsWith("<?xml")) {
    const p = new AppleHealthParser();
    p.push(text);
    return p.result();
  }
  return parseCsv(text);
}

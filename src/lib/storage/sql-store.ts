/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, eq, isNull, type SQL } from "drizzle-orm";
import { SPEC, type ColumnSpec } from "@/db/spec";
import type {
  CollectionName,
  DataStore,
  Dialect,
  Filter,
  Records,
} from "./types";

/** Single-user installs store everything under this owner id. Multi-user accounts can come later. */
export const DEFAULT_USER = "default";

export type Tables = Record<CollectionName, any>;

/**
 * DataStore on top of Drizzle. The same code serves SQLite, Postgres and MySQL/MariaDB;
 * only the upsert syntax differs. Every query is scoped to `userId`.
 */
export class SqlStore implements DataStore {
  constructor(
    private readonly db: any,
    private readonly tables: Tables,
    readonly dialect: Dialect,
    private readonly userId: string = DEFAULT_USER,
  ) {}

  private columns(collection: CollectionName) {
    return Object.entries(SPEC[collection].columns) as [string, ColumnSpec][];
  }

  /** DB row -> record: drops user_id and smooths over driver differences. */
  private toRecord<C extends CollectionName>(
    collection: C,
    row: any,
  ): Records[C] {
    const out: Record<string, unknown> = { id: row.id };
    for (const [key, c] of this.columns(collection)) {
      let v = row[key] ?? null;
      if (v !== null && c.kind === "json" && typeof v === "string")
        v = JSON.parse(v); // MariaDB returns JSON as text
      if (v !== null && c.kind === "bool") v = Boolean(v); // MySQL tinyint
      out[key] = v;
    }
    return out as Records[C];
  }

  private toRow(collection: CollectionName, record: Record<string, unknown>) {
    const row: Record<string, unknown> = { id: record.id, userId: this.userId };
    for (const [key, c] of this.columns(collection)) {
      const v = record[key] ?? null;
      if (v === null && c.required)
        throw new Error(`${collection}.${key} is required`);
      row[key] = v;
    }
    return row;
  }

  private scope(collection: CollectionName, extra: SQL[] = []) {
    return and(eq(this.tables[collection].userId, this.userId), ...extra);
  }

  async list<C extends CollectionName>(
    collection: C,
    filter?: Filter<Records[C]>,
  ) {
    const t = this.tables[collection];
    const known = new Set(["id", ...this.columns(collection).map(([k]) => k)]);
    const conds = Object.entries(filter ?? {})
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => {
        if (!known.has(k)) throw new Error(`Unknown field ${collection}.${k}`);
        return v === null ? isNull(t[k]) : eq(t[k], v);
      });
    const rows = await this.db
      .select()
      .from(t)
      .where(this.scope(collection, conds));
    return rows.map((r: any) => this.toRecord(collection, r));
  }

  async get<C extends CollectionName>(collection: C, id: string) {
    const t = this.tables[collection];
    const rows = await this.db
      .select()
      .from(t)
      .where(this.scope(collection, [eq(t.id, id)]))
      .limit(1);
    return rows[0] ? this.toRecord(collection, rows[0]) : null;
  }

  async put<C extends CollectionName>(collection: C, record: Records[C]) {
    const t = this.tables[collection];
    const row = this.toRow(collection, record as Record<string, unknown>);
    const set = { ...row };
    delete set.id;
    delete set.userId;
    const insert = this.db.insert(t).values(row);
    await (this.dialect === "mysql"
      ? insert.onDuplicateKeyUpdate({ set })
      : insert.onConflictDoUpdate({ target: [t.userId, t.id], set }));
    return this.toRecord(collection, row);
  }

  async remove<C extends CollectionName>(collection: C, id: string) {
    const t = this.tables[collection];
    await this.db.delete(t).where(this.scope(collection, [eq(t.id, id)]));
  }
}

import {
  COLLECTIONS,
  type CollectionName,
  type DataStore,
  type ExportFile,
  type Records,
} from "./types";

/** Everything in a store as one JSON file, for backups or moving between storage backends. */
export async function exportAll(store: DataStore): Promise<ExportFile> {
  const data = {} as ExportFile["data"];
  for (const c of COLLECTIONS) {
    (data as Record<CollectionName, unknown>)[c] = await store.list(c);
  }
  return {
    app: "shreddy",
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

/** Upserts every record from an export file. Existing records with the same id are replaced. */
export async function importAll(
  store: DataStore,
  file: unknown,
): Promise<number> {
  if (!isExportFile(file)) throw new Error("Not a Shreddy export file");
  let count = 0;
  for (const c of COLLECTIONS) {
    for (const record of file.data[c] ?? []) {
      await store.put(c, record as Records[typeof c]);
      count++;
    }
  }
  return count;
}

function isExportFile(value: unknown): value is ExportFile {
  const v = value as Partial<ExportFile> | null;
  return (
    !!v && v.app === "shreddy" && v.version === 1 && typeof v.data === "object"
  );
}

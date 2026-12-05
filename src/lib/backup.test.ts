import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "shreddy-backup-"));
process.env.DATABASE_URL = `file:${path.join(tmp, "db.sqlite")}`;
process.env.BACKUP_DIR = path.join(tmp, "backups");
process.env.BACKUP_KEEP = "3";

describe("backups", async () => {
  const { createBackup, listBackups, isBackupName } = await import("./backup");
  const { getStore } = await import("@/lib/storage");

  beforeAll(async () => {
    await getStore().put("pantryItems", {
      id: "p1",
      name: "Entrecôte",
      grams: 300,
      foodId: null,
      expiresOn: null,
      addedAt: "2026-12-05T10:00:00.000Z",
    });
  });

  it("writes a restorable export and keeps only the newest", async () => {
    for (let i = 0; i < 5; i++)
      await createBackup(new Date(Date.UTC(2026, 11, 5, 10, i)));
    const list = await listBackups();
    expect(list.map((b) => b.name)).toEqual([
      "shreddy-backup-20261205-100400.json",
      "shreddy-backup-20261205-100300.json",
      "shreddy-backup-20261205-100200.json",
    ]);
    const file = JSON.parse(
      fs.readFileSync(path.join(process.env.BACKUP_DIR!, list[0].name), "utf8"),
    );
    expect(file.app).toBe("shreddy");
    expect(file.data.pantryItems[0].name).toBe("Entrecôte");
  });

  it("only accepts its own file names", () => {
    expect(isBackupName("shreddy-backup-20261205-100400.json")).toBe(true);
    expect(isBackupName("../etc/passwd")).toBe(false);
  });
});

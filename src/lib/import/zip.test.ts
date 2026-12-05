import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listZip, openZipEntry } from "./zip";

// Build a real ZIP with Python's zipfile (deflated + stored entries).
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shreddy-zip-"));
const file = path.join(dir, "export.zip");
const big = '<Record value="1"/>\n'.repeat(50_000);
fs.writeFileSync(path.join(dir, "export.xml"), big);
execFileSync("python3", [
  "-c",
  `import zipfile,sys
with zipfile.ZipFile(sys.argv[1],"w") as z:
  z.write(sys.argv[2], "apple_health_export/export.xml", compress_type=zipfile.ZIP_DEFLATED)
  z.writestr("apple_health_export/readme.txt", "hi", compress_type=zipfile.ZIP_STORED)`,
  file,
  path.join(dir, "export.xml"),
]);

async function text(stream: ReadableStream<Uint8Array>) {
  return new Response(stream).text();
}

describe("zip reader", () => {
  const blob = new Blob([fs.readFileSync(file)]);
  it("lists entries", async () => {
    const names = (await listZip(blob)).map((e) => e.name);
    expect(names).toEqual([
      "apple_health_export/export.xml",
      "apple_health_export/readme.txt",
    ]);
  });
  it("streams deflated and stored entries", async () => {
    const [xml, readme] = await listZip(blob);
    expect(await text(await openZipEntry(blob, xml))).toBe(big);
    expect(await text(await openZipEntry(blob, readme))).toBe("hi");
  });
  it("rejects non-zip files", async () => {
    await expect(listZip(new Blob(["nope"]))).rejects.toThrow("Not a ZIP");
  });
});

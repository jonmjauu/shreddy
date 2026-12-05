/**
 * Minimal ZIP reader for the browser: lists entries from the central directory and streams one
 * entry out, decompressing with the built-in DecompressionStream. Reads only the bytes it needs,
 * so a multi-gigabyte Apple Health export.zip never has to fit in memory. Supports ZIP64.
 */

export type ZipEntry = {
  name: string;
  method: number;
  compressedSize: number;
  localHeaderOffset: number;
};

const u16 = (v: DataView, o: number) => v.getUint16(o, true);
const u32 = (v: DataView, o: number) => v.getUint32(o, true);
const u64 = (v: DataView, o: number) => Number(v.getBigUint64(o, true));

async function view(blob: Blob, start: number, end: number) {
  return new DataView(await blob.slice(start, end).arrayBuffer());
}

export async function listZip(blob: Blob): Promise<ZipEntry[]> {
  // End of central directory: in the last 64 KB + 22 bytes.
  const tailStart = Math.max(0, blob.size - 65_557);
  const tail = await view(blob, tailStart, blob.size);
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--)
    if (u32(tail, i) === 0x06054b50) {
      eocd = i;
      break;
    }
  if (eocd === -1) throw new Error("Not a ZIP file");
  let count = u16(tail, eocd + 10);
  let cdSize = u32(tail, eocd + 12);
  let cdOffset = u32(tail, eocd + 16);

  if (cdOffset === 0xffffffff || count === 0xffff) {
    // ZIP64 end of central directory locator sits right before the EOCD.
    const loc = eocd - 20;
    if (loc < 0 || u32(tail, loc) !== 0x07064b50)
      throw new Error("Unsupported ZIP");
    const z64At = u64(tail, loc + 8);
    const z64 = await view(blob, z64At, z64At + 56);
    count = u64(z64, 32);
    cdSize = u64(z64, 40);
    cdOffset = u64(z64, 48);
  }

  const cd = await view(blob, cdOffset, cdOffset + cdSize);
  const entries: ZipEntry[] = [];
  let p = 0;
  const dec = new TextDecoder();
  for (let i = 0; i < count && p + 46 <= cd.byteLength; i++) {
    if (u32(cd, p) !== 0x02014b50) break;
    const method = u16(cd, p + 10);
    let compressedSize = u32(cd, p + 20);
    const uncompressed = u32(cd, p + 24);
    const nameLen = u16(cd, p + 28);
    const extraLen = u16(cd, p + 30);
    const commentLen = u16(cd, p + 32);
    let localHeaderOffset = u32(cd, p + 42);
    const name = dec.decode(
      new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nameLen),
    );
    // ZIP64 extra field: only the values that overflowed are present, in this order.
    let e = p + 46 + nameLen;
    const extraEnd = e + extraLen;
    while (e + 4 <= extraEnd) {
      const id = u16(cd, e);
      const size = u16(cd, e + 2);
      if (id === 0x0001) {
        let q = e + 4;
        if (uncompressed === 0xffffffff) q += 8;
        if (compressedSize === 0xffffffff) {
          compressedSize = u64(cd, q);
          q += 8;
        }
        if (localHeaderOffset === 0xffffffff) localHeaderOffset = u64(cd, q);
      }
      e += 4 + size;
    }
    entries.push({ name, method, compressedSize, localHeaderOffset });
    p = extraEnd + commentLen;
  }
  return entries;
}

/** The decompressed bytes of one entry, as a stream. */
export async function openZipEntry(
  blob: Blob,
  entry: ZipEntry,
): Promise<ReadableStream<Uint8Array>> {
  const lh = await view(
    blob,
    entry.localHeaderOffset,
    entry.localHeaderOffset + 30,
  );
  if (u32(lh, 0) !== 0x04034b50) throw new Error("Broken ZIP entry");
  const start = entry.localHeaderOffset + 30 + u16(lh, 26) + u16(lh, 28);
  const raw = blob.slice(start, start + entry.compressedSize).stream();
  if (entry.method === 0) return raw;
  if (entry.method === 8)
    return raw.pipeThrough(
      new DecompressionStream("deflate-raw") as unknown as ReadableWritablePair<
        Uint8Array,
        Uint8Array
      >,
    );
  throw new Error(`Unsupported compression in ${entry.name}`);
}

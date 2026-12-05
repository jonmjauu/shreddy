import { NextResponse } from "next/server";
import { createBackup, listBackups } from "@/lib/backup";

export async function GET() {
  return NextResponse.json(await listBackups());
}

/** Makes a backup now (used by `npm run backup` and the Settings button). */
export async function POST() {
  return NextResponse.json(await createBackup());
}

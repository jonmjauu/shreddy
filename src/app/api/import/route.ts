import { NextResponse, type NextRequest } from "next/server";
import { getStore } from "@/lib/storage";
import { importAll } from "@/lib/storage/transfer";

export async function POST(request: NextRequest) {
  try {
    const count = await importAll(getStore(), await request.json());
    return NextResponse.json({ imported: count });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Import failed" },
      { status: 400 },
    );
  }
}

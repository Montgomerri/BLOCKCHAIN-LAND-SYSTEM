import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const [rows] = await db.execute("SELECT * FROM land_records ORDER BY createdAt DESC");
  return NextResponse.json(rows);
}
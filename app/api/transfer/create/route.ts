import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // 1. Save transfer record
    await db.execute(
      `INSERT INTO transfers
      (id, parcelId, fromOwner, toOwner, toGhanaCard, toPhone, reason, docs, signature, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.id,
        body.parcelId,
        body.fromOwner,
        body.toOwner,
        body.toGhanaCard,
        body.toPhone,
        body.reason,
        JSON.stringify(body.docs || []),
        body.signature || "",
        body.status || "completed",
        body.createdAt || new Date().toISOString(),
      ]
    );

    // 2. UPDATE LAND OWNERSHIP (THIS WAS MISSING)
    await db.execute(
      `UPDATE lands
       SET owner = ?, status = 'Sold'
       WHERE id = ?`,
      [body.toOwner, body.parcelId]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: "Transfer failed" },
      { status: 500 }
    );
  }
}
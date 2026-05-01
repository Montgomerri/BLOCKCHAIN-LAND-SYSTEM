import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const { name, email, password, ghanaCard } = body;

    const password_hash = await bcrypt.hash(password, 10);

    await db.execute(
      `INSERT INTO users (name, email, password_hash, ghana_card_number)
       VALUES (?, ?, ?, ?)`,
      [name, email, password_hash, ghanaCard]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: "Signup failed" },
      { status: 400 }
    );
  }
}
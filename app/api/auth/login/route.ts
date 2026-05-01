import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { signToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password } = body;

    // 1. Get user from DB
    const [rows]: any = await db.execute(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    const user = rows[0];

    // 2. Check if user exists
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // 3. Compare password
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // 4. Create JWT
    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
    });

    // 5. Send response with cookie
    const response = NextResponse.json({ success: true });

    response.cookies.set("token", token, {
      httpOnly: true,
      path: "/",
      // set to true if using HTTPS (production)
      secure: false,
      sameSite: "lax",
    });

    return response;

  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
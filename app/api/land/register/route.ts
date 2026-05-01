import { NextResponse } from "next/server";
import mysql from "mysql2/promise";

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "land_registry",
});

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body.parcelId || !body.ownerName) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    await db.execute(
      `INSERT INTO land_records (
        id, title, parcelId, region, district, community,
        ownerName, ownerPhone, ownerEmail, ghanaCard,
        address, acreage, usageType, tenure,
        boundaries, coordinates, status, stage, documents, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.id,
        body.title,
        body.parcelId,
        body.region,
        body.district,
        body.community,
        body.ownerName,
        body.ownerPhone,
        body.ownerEmail,
        body.ghanaCard,
        body.address,
        body.acreage,
        body.usageType,
        body.tenure,
        body.boundaries,
        body.coordinates,
        body.status,
        body.stage,
        JSON.stringify(body.documents || []),
        body.createdAt,
      ]
    );

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.log(err);
    return NextResponse.json(
      { error: "Database insert failed", details: err.message },
      { status: 500 }
    );
  }
}
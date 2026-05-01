const fs = require("fs");
const path = require("path");

function writeFile(filePath, content) {
  const fullPath = path.join(__dirname, filePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content.trim());
  console.log("Created:", filePath);
}

/* ----------------------------
   MYSQL CONNECTION (helper)
---------------------------- */
writeFile(
  "lib/db.ts",
`
import mysql from "mysql2/promise";

export const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "land_registry",
});
`
);

/* ----------------------------
   REGISTER LAND API
---------------------------- */
writeFile(
  "app/api/land/register/route.ts",
`
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const body = await req.json();

  await db.execute(
    \`INSERT INTO land_records
    (id,title,parcelId,region,district,community,ownerName,ownerPhone,ownerEmail,ghanaCard,address,acreage,usageType,tenure,boundaries,coordinates,status,stage,documents,notes,createdAt)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)\`,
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
      body.usage,
      body.tenure,
      body.boundaries,
      body.coordinates,
      body.status,
      body.stage,
      JSON.stringify(body.documents),
      body.notes,
      body.createdAt,
    ]
  );

  return NextResponse.json({ success: true });
}
`
);

/* ----------------------------
   LIST LAND API
---------------------------- */
writeFile(
  "app/api/land/list/route.ts",
`
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const [rows] = await db.execute("SELECT * FROM land_records ORDER BY createdAt DESC");
  return NextResponse.json(rows);
}
`
);

/* ----------------------------
   TRANSFER API
---------------------------- */
writeFile(
  "app/api/transfer/create/route.ts",
`
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const body = await req.json();

  await db.execute(
    \`INSERT INTO transfers
    (id,parcelId,fromOwner,toOwner,toGhanaCard,toPhone,reason,docs,signature,status,createdAt)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)\`,
    [
      body.id,
      body.parcelId,
      body.fromOwner,
      body.toOwner,
      body.toGhanaCard,
      body.toPhone,
      body.reason,
      JSON.stringify(body.docs),
      body.signature,
      body.status,
      body.createdAt,
    ]
  );

  return NextResponse.json({ success: true });
}
`
);

/* ----------------------------
   UPDATED APP.TSX (NO DEMO DATA)
---------------------------- */
writeFile(
  "app/page.tsx",
`
'use client';

import { useEffect, useState } from "react";

export default function App() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/land/list")
      .then((res) => res.json())
      .then((data) => {
        setRecords(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>Land Registry Dashboard</h1>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div>
          {records.map((r) => (
            <div key={r.id} style={{ border: "1px solid #ccc", margin: 10, padding: 10 }}>
              <h3>{r.title}</h3>
              <p>{r.parcelId}</p>
              <p>{r.ownerName}</p>
              <p>{r.status}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
`
);

/* ----------------------------
   DONE
---------------------------- */
console.log("\nSetup complete. Run: node setup-land-registry.js");
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
export async function GET() {
  try {
    const result = await query<{ now:string }>("SELECT NOW()::text AS now");
    return NextResponse.json({ ok:true, database:"PostgreSQL", message:"Conexión correcta", now:result.rows[0].now });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ ok:false, message:"No se pudo conectar a PostgreSQL" }, { status:500 });
  }
}

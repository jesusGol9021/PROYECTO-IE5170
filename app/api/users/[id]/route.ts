import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const current = await getCurrentUser();
  if (!current || current.role !== "ADMINISTRADOR") return NextResponse.json({ error:"No autorizado." }, { status:403 });
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) return NextResponse.json({ error:"ID inválido." }, { status:400 });
  const body = await request.json();
  if (typeof body.active === "boolean") {
    if (userId === current.id && body.active === false) return NextResponse.json({ error:"No puedes desactivar tu propia cuenta." }, { status:400 });
    await query("UPDATE users SET active=$1, updated_at=NOW() WHERE id=$2", [body.active,userId]);
  }
  if (typeof body.password === "string" && body.password.length >= 8) {
    const hash = await bcrypt.hash(body.password,12);
    await query("UPDATE users SET password_hash=$1, updated_at=NOW() WHERE id=$2", [hash,userId]);
  }
  const result = await query("SELECT id,email,full_name,role,active,created_at FROM users WHERE id=$1", [userId]);
  return NextResponse.json({ ok:true, user:result.rows[0] });
}

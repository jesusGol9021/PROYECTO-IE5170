import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const roles = ["ADMINISTRADOR","DIRECCION","SECRETARIA","DOCENTE","APODERADO","ESTUDIANTE"] as const;

export async function GET() {
  const current = await getCurrentUser();
  if (!current || current.role !== "ADMINISTRADOR") return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  const result = await query("SELECT id, email, full_name, role, active, created_at FROM users ORDER BY created_at DESC");
  return NextResponse.json({ users: result.rows });
}

export async function POST(request: Request) {
  const current = await getCurrentUser();
  if (!current || current.role !== "ADMINISTRADOR") return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  try {
    const body = await request.json();
    const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = typeof body.role === "string" ? body.role : "";
    if (!fullName || !email || !password || !roles.includes(role as typeof roles[number])) return NextResponse.json({ error: "Completa nombre, correo, contraseña y rol." }, { status:400 });
    if (password.length < 8) return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres." }, { status:400 });
    const exists = await query("SELECT id FROM users WHERE email = $1", [email]);
    if (exists.rows.length) return NextResponse.json({ error: "El correo ya está registrado." }, { status:409 });
    const hash = await bcrypt.hash(password, 12);
    const result = await query("INSERT INTO users (email,password_hash,full_name,role) VALUES ($1,$2,$3,$4) RETURNING id,email,full_name,role,active,created_at", [email,hash,fullName,role]);
    await query("INSERT INTO audit_logs (user_id,action,entity,entity_id,details) VALUES ($1,$2,$3,$4,$5)", [current.id,"CREAR_USUARIO","users",result.rows[0].id,JSON.stringify({email,role})]);
    return NextResponse.json({ ok:true, user:result.rows[0] }, { status:201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error:"No se pudo crear el usuario." }, { status:500 });
  }
}

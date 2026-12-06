import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { createSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) return NextResponse.json({ error: "Correo y contraseña son obligatorios." }, { status: 400 });

    const result = await query<{ id:number; email:string; password_hash:string; full_name:string; role:string }>(
      "SELECT id, email, password_hash, full_name, role FROM users WHERE email = $1 AND active = TRUE LIMIT 1",
      [email],
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return NextResponse.json({ error: "Credenciales incorrectas." }, { status: 401 });
    }
    await createSession(user.id);
    return NextResponse.json({ ok: true, user: { id:user.id, email:user.email, full_name:user.full_name, role:user.role } });
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ error: "No se pudo conectar con el servidor o la base de datos." }, { status: 500 });
  }
}

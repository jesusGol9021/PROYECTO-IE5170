import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export const runtime = "nodejs";
const sha256 = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const token = typeof body.token === "string" ? body.token : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!token || token.length > 200) return NextResponse.json({ error: "El enlace no es válido o ha caducado. Solicita uno nuevo." }, { status: 400 });
  if (password.length < 12 || password.length > 128 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return NextResponse.json({ error: "Usa entre 12 y 128 caracteres, incluyendo mayúsculas, minúsculas y números." }, { status: 400 });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query<{ id: number; user_id: number }>(
      `SELECT t.id, t.user_id FROM password_reset_tokens t
       JOIN users u ON u.id = t.user_id
       WHERE t.token_hash = $1 AND t.used_at IS NULL AND t.expires_at > NOW() AND u.active = TRUE
       FOR UPDATE OF t`, [sha256(token)],
    );
    const reset = found.rows[0];
    if (!reset) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "El enlace no es válido o ha caducado. Solicita uno nuevo." }, { status: 400 });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await client.query("UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [passwordHash, reset.user_id]);
    await client.query("UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL", [reset.user_id]);
    // Cierra todas las sesiones activas para exigir un nuevo inicio de sesión.
    await client.query("DELETE FROM sessions WHERE user_id = $1", [reset.user_id]);
    await client.query("COMMIT");
    return NextResponse.json({ ok: true, message: "Contraseña actualizada. Ya puedes iniciar sesión." });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("Password reset failed:", error);
    return NextResponse.json({ error: "No se pudo actualizar la contraseña. Inténtalo de nuevo." }, { status: 500 });
  } finally {
    client.release();
  }
}

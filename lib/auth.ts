import crypto from "node:crypto";
import { cookies } from "next/headers";
import { query } from "@/lib/db";

export const SESSION_COOKIE = "ie5170_session";
const SESSION_DAYS = 7;

export type UserRole = "ADMINISTRADOR" | "DIRECCION" | "SECRETARIA" | "DOCENTE" | "APODERADO" | "ESTUDIANTE";
export type AuthUser = { id: number; email: string; full_name: string; role: UserRole };

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await query("DELETE FROM sessions WHERE user_id = $1 OR expires_at <= NOW()", [userId]);
  await query("INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1,$2,$3)", [userId, tokenHash, expires]);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", expires, path: "/" });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const result = await query<AuthUser>(
    `SELECT u.id, u.email, u.full_name, u.role
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW() AND u.active = TRUE
     LIMIT 1`,
    [hashToken(token)],
  );
  return result.rows[0] ?? null;
}

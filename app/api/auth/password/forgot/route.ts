import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
const GENERIC_MESSAGE = "Si el correo corresponde a una cuenta activa, recibirás instrucciones para recuperar tu contraseña.";
const sha256 = (value: string) => crypto.createHash("sha256").update(value).digest("hex");
const escapeHtml = (value: string) => value.replace(/[&<>\"']/g, (char) => { const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }; return entities[char] ?? char; });

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Escribe un correo electrónico válido." }, { status: 400 });
    }

    const ip = (request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown").slice(0, 100);
    const emailHash = sha256(email);
    const ipHash = sha256(ip);

    // Limita solicitudes por correo e IP; la respuesta pública siempre es la misma.
    const limits = await query<{ email_count: string; ip_count: string }>(
      `SELECT
         (SELECT COUNT(*)::text FROM password_reset_requests WHERE email_hash = $1 AND created_at > NOW() - INTERVAL '1 hour') AS email_count,
         (SELECT COUNT(*)::text FROM password_reset_requests WHERE ip_hash = $2 AND created_at > NOW() - INTERVAL '1 hour') AS ip_count`,
      [emailHash, ipHash],
    );
    await query("INSERT INTO password_reset_requests (email_hash, ip_hash) VALUES ($1, $2)", [emailHash, ipHash]);
    const counts = limits.rows[0];
    if (Number(counts?.email_count ?? 0) >= 3 || Number(counts?.ip_count ?? 0) >= 10) {
      return NextResponse.json({ message: GENERIC_MESSAGE });
    }

    const userResult = await query<{ id: number; email: string; full_name: string }>(
      "SELECT id, email, full_name FROM users WHERE email = $1 AND active = TRUE LIMIT 1", [email],
    );
    const user = userResult.rows[0];
    if (!user) return NextResponse.json({ message: GENERIC_MESSAGE });

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    const appUrl = process.env.APP_URL?.replace(/\/$/, "");
    if (!apiKey || !from || !appUrl) {
      console.error("Password recovery is not configured: set RESEND_API_KEY, RESEND_FROM_EMAIL and APP_URL.");
      return NextResponse.json({ message: GENERIC_MESSAGE });
    }

    const rawToken = crypto.randomBytes(32).toString("base64url");
    const tokenHash = sha256(rawToken);
    await query("UPDATE password_reset_tokens SET used_at = COALESCE(used_at, NOW()) WHERE user_id = $1 AND used_at IS NULL", [user.id]);
    await query(
      "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '30 minutes')",
      [user.id, tokenHash],
    );

    const resetUrl = `${appUrl}/recuperar-contrasena/nueva?token=${encodeURIComponent(rawToken)}`;
    const safeName = escapeHtml(user.full_name);
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to: [user.email], subject: "Recupera tu contraseña | IE 5170 DIGITAL",
        text: `Hola ${user.full_name},\n\nRecibimos una solicitud para cambiar la contraseña de tu cuenta de IE 5170 DIGITAL. Abre este enlace en los próximos 30 minutos: ${resetUrl}\n\nSi no solicitaste el cambio, ignora este correo.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#173b5d;line-height:1.6"><h2>IE 5170 DIGITAL</h2><p>Hola ${safeName},</p><p>Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p><p style="margin:28px 0"><a href="${resetUrl}" style="background:#1769aa;color:white;padding:13px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Crear nueva contraseña</a></p><p>Este enlace vence en <strong>30 minutos</strong> y solo se puede utilizar una vez.</p><p>Si no solicitaste este cambio, puedes ignorar este mensaje.</p></div>`,
      }),
    });
    if (!emailResponse.ok) {
      const details = await emailResponse.text().catch(() => "");
      console.error("Resend email failed:", emailResponse.status, details.slice(0, 500));
      // Invalida el token que no pudo enviarse.
      await query("UPDATE password_reset_tokens SET used_at = NOW() WHERE token_hash = $1", [tokenHash]);
    }
    return NextResponse.json({ message: GENERIC_MESSAGE });
  } catch (error) {
    console.error("Password recovery request failed:", error);
    return NextResponse.json({ error: "No se pudo procesar la solicitud. Comprueba la conexión e inténtalo de nuevo." }, { status: 500 });
  }
}

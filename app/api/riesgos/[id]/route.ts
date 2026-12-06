import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const runtime = "nodejs";
const MANAGERS = new Set(["ADMINISTRADOR", "DIRECCION", "SECRETARIA"]);
const VALID_STATUSES = new Set(["IDENTIFICADO", "EN_TRATAMIENTO", "ACEPTADO", "CERRADO"]);

type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  if (!MANAGERS.has(user.role)) return NextResponse.json({ error: "No tienes permisos para actualizar riesgos." }, { status: 403 });
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "Identificador de riesgo no válido." }, { status: 400 });
  try {
    const body = await request.json();
    const status = String(body.status ?? "");
    if (!VALID_STATUSES.has(status)) return NextResponse.json({ error: "Estado de riesgo no válido." }, { status: 400 });
    const result = await query(
      `UPDATE risks SET status=$1, updated_by=$2, updated_at=NOW() WHERE id=$3
       RETURNING id, title, status, risk_score, updated_at`, [status, user.id, id]
    );
    if (!result.rowCount) return NextResponse.json({ error: "No se encontró el riesgo." }, { status: 404 });
    await query(`INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES ($1,'RISK_STATUS_UPDATED','risks',$2,$3::jsonb)`, [user.id, id, JSON.stringify({ status })]);
    return NextResponse.json({ risk: result.rows[0] });
  } catch (error) {
    console.error("PATCH /api/riesgos/[id]", error);
    return NextResponse.json({ error: "No se pudo actualizar el estado del riesgo." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const runtime = "nodejs";
const MANAGERS = new Set(["ADMINISTRADOR", "DIRECCION", "SECRETARIA"]);
const VALID_STATUSES = new Set(["PLANIFICADO", "ACTIVO", "PROBADO", "INACTIVO"]);
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  if (!MANAGERS.has(user.role)) return NextResponse.json({ error: "No tienes permisos para actualizar planes de continuidad." }, { status: 403 });
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "Identificador de plan no válido." }, { status: 400 });
  try {
    const body = await request.json();
    const status = String(body.status ?? "");
    if (!VALID_STATUSES.has(status)) return NextResponse.json({ error: "Estado del plan no válido." }, { status: 400 });
    const result = await query(
      `UPDATE continuity_plans SET status=$1, updated_by=$2, updated_at=NOW() WHERE id=$3
       RETURNING id, title, status, updated_at`, [status, user.id, id]
    );
    if (!result.rowCount) return NextResponse.json({ error: "No se encontró el plan de continuidad." }, { status: 404 });
    await query(`INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES ($1,'CONTINUITY_STATUS_UPDATED','continuity_plans',$2,$3::jsonb)`, [user.id, id, JSON.stringify({ status })]);
    return NextResponse.json({ plan: result.rows[0] });
  } catch (error) {
    console.error("PATCH /api/continuidad/[id]", error);
    return NextResponse.json({ error: "No se pudo actualizar el estado del plan." }, { status: 500 });
  }
}

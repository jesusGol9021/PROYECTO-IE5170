import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const runtime = "nodejs";
const MANAGERS = new Set(["ADMINISTRADOR", "DIRECCION", "SECRETARIA"]);

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  try {
    const result = await query(
      `SELECT id, title, process_name, scenario, impact, response_actions, recovery_actions,
              responsible, recovery_time_hours, status, created_at, updated_at
       FROM continuity_plans ORDER BY created_at DESC`
    );
    return NextResponse.json({ plans: result.rows, canManage: MANAGERS.has(user.role) });
  } catch (error) {
    console.error("GET /api/continuidad", error);
    return NextResponse.json({ error: "No se pudieron cargar los planes. Verifica que ejecutaste database/005_iso31000_iso22301.sql." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  if (!MANAGERS.has(user.role)) return NextResponse.json({ error: "No tienes permisos para crear planes de continuidad." }, { status: 403 });
  try {
    const body = await request.json();
    const title = String(body.title ?? "").trim();
    const processName = String(body.process_name ?? "").trim();
    const scenario = String(body.scenario ?? "").trim();
    const impact = String(body.impact ?? "").trim();
    const responseActions = String(body.response_actions ?? "").trim();
    const recoveryActions = String(body.recovery_actions ?? "").trim();
    const responsible = String(body.responsible ?? "").trim();
    const recoveryTime = Number(body.recovery_time_hours);
    if (![title, processName, scenario, impact, responseActions, recoveryActions, responsible].every(Boolean)) return NextResponse.json({ error: "Completa todos los campos obligatorios." }, { status: 400 });
    if (!Number.isInteger(recoveryTime) || recoveryTime < 1 || recoveryTime > 720) return NextResponse.json({ error: "El tiempo de recuperación debe estar entre 1 y 720 horas." }, { status: 400 });
    const result = await query(
      `INSERT INTO continuity_plans (title, process_name, scenario, impact, response_actions, recovery_actions, responsible, recovery_time_hours, created_by, updated_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)
       RETURNING id, title, process_name, scenario, impact, response_actions, recovery_actions, responsible, recovery_time_hours, status, created_at`,
      [title, processName, scenario, impact, responseActions, recoveryActions, responsible, recoveryTime, user.id]
    );
    await query(`INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES ($1,'CONTINUITY_PLAN_CREATED','continuity_plans',$2,$3::jsonb)`, [user.id, result.rows[0].id, JSON.stringify({ title, process_name: processName, recovery_time_hours: recoveryTime })]);
    return NextResponse.json({ plan: result.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("POST /api/continuidad", error);
    return NextResponse.json({ error: "No se pudo guardar el plan. Verifica los datos e intenta nuevamente." }, { status: 500 });
  }
}

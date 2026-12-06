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
      `SELECT id, title, process_name, description, probability, impact, risk_score, treatment,
              responsible, status, created_at, updated_at
       FROM risks ORDER BY risk_score DESC, created_at DESC`
    );
    return NextResponse.json({ risks: result.rows, canManage: MANAGERS.has(user.role) });
  } catch (error) {
    console.error("GET /api/riesgos", error);
    return NextResponse.json({ error: "No se pudieron cargar los riesgos. Verifica que ejecutaste database/005_iso31000_iso22301.sql." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  if (!MANAGERS.has(user.role)) return NextResponse.json({ error: "No tienes permisos para registrar riesgos." }, { status: 403 });
  try {
    const body = await request.json();
    const title = String(body.title ?? "").trim();
    const processName = String(body.process_name ?? "").trim();
    const description = String(body.description ?? "").trim();
    const treatment = String(body.treatment ?? "").trim();
    const responsible = String(body.responsible ?? "").trim();
    const probability = Number(body.probability);
    const impact = Number(body.impact);
    if (!title || !processName || !description || !treatment || !responsible) return NextResponse.json({ error: "Completa todos los campos obligatorios." }, { status: 400 });
    if (![probability, impact].every(n => Number.isInteger(n) && n >= 1 && n <= 5)) return NextResponse.json({ error: "La probabilidad y el impacto deben estar entre 1 y 5." }, { status: 400 });
    const score = probability * impact;
    const result = await query(
      `INSERT INTO risks (title, process_name, description, probability, impact, risk_score, treatment, responsible, created_by, updated_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)
       RETURNING id, title, process_name, description, probability, impact, risk_score, treatment, responsible, status, created_at`,
      [title, processName, description, probability, impact, score, treatment, responsible, user.id]
    );
    await query(`INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES ($1,'RISK_CREATED','risks',$2,$3::jsonb)`, [user.id, result.rows[0].id, JSON.stringify({ title, process_name: processName, risk_score: score })]);
    return NextResponse.json({ risk: result.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("POST /api/riesgos", error);
    return NextResponse.json({ error: "No se pudo guardar el riesgo. Verifica los datos e intenta nuevamente." }, { status: 500 });
  }
}

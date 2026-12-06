import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { pool, query } from "@/lib/db";

const managementRoles = ["ADMINISTRADOR", "DIRECCION", "SECRETARIA"];

type RouteContext = { params: Promise<{ id: string }> };

/** Cambia una matrícula pendiente a VALIDADA. No permite saltarse estados ni repetir la acción. */
export async function PATCH(request: Request, context: RouteContext) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Tu sesión ha expirado. Inicia sesión nuevamente." }, { status: 401 });
  }
  if (!managementRoles.includes(current.role)) {
    return NextResponse.json({ error: "No tienes permisos para validar matrículas." }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const enrollmentId = Number(rawId);
  if (!Number.isSafeInteger(enrollmentId) || enrollmentId <= 0) {
    return NextResponse.json({ error: "El identificador de matrícula no es válido." }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    if (body.status !== "VALIDADA") {
      return NextResponse.json({ error: "La única acción permitida desde esta pantalla es validar la matrícula." }, { status: 400 });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const updated = await client.query(
        `UPDATE enrollments
         SET status = 'VALIDADA'
         WHERE id = $1 AND status = 'PENDIENTE'
         RETURNING id, student_id, academic_year_id, section_id, status, registered_at, confirmed_at`,
        [enrollmentId],
      );

      if (updated.rowCount === 0) {
        const existing = await client.query("SELECT id, status FROM enrollments WHERE id = $1", [enrollmentId]);
        await client.query("ROLLBACK");
        if (existing.rowCount === 0) {
          return NextResponse.json({ error: "No se encontró la matrícula solicitada." }, { status: 404 });
        }
        return NextResponse.json(
          { error: `No se puede validar esta matrícula porque su estado actual es ${existing.rows[0].status}.` },
          { status: 409 },
        );
      }

      await client.query(
        `INSERT INTO audit_logs (user_id, action, entity, entity_id, details)
         VALUES ($1, 'VALIDAR_MATRICULA', 'enrollments', $2, $3::jsonb)`,
        [current.id, enrollmentId, JSON.stringify({ previous_status: "PENDIENTE", new_status: "VALIDADA" })],
      );
      await client.query("COMMIT");
      return NextResponse.json({ ok: true, message: "Matrícula validada correctamente.", enrollment: updated.rows[0] });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("[ENROLLMENT_VALIDATE]", error);
    return NextResponse.json({ error: "No se pudo validar la matrícula. Inténtalo nuevamente." }, { status: 500 });
  }
}

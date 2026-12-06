import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const managementRoles = ["ADMINISTRADOR", "DIRECCION", "SECRETARIA"];

export async function GET(request: Request) {
  const current = await getCurrentUser();
  if (!current) return NextResponse.json({ error: "No autenticado." }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() ?? "";

    const [students, years, sections, enrollments] = await Promise.all([
      query(`
        SELECT id, document_number, first_name, last_name
        FROM students
        WHERE active = TRUE
        ORDER BY last_name, first_name
      `),
      query(`
        SELECT id, year, active
        FROM academic_years
        ORDER BY year DESC
      `),
      query(`
        SELECT id, level, grade, name, shift
        FROM sections
        ORDER BY CASE level WHEN 'PRIMARIA' THEN 1 ELSE 2 END, grade, name, shift
      `),
      query(`
        SELECT
          e.id, e.student_id, e.academic_year_id, e.section_id,
          e.status, e.registered_at, e.confirmed_at,
          s.document_number, s.first_name, s.last_name,
          ay.year,
          sec.level, sec.grade, sec.name AS section_name, sec.shift
        FROM enrollments e
        JOIN students s ON s.id = e.student_id
        JOIN academic_years ay ON ay.id = e.academic_year_id
        LEFT JOIN sections sec ON sec.id = e.section_id
        WHERE (
          $1 = ''
          OR s.document_number ILIKE '%' || $1 || '%'
          OR s.first_name ILIKE '%' || $1 || '%'
          OR s.last_name ILIKE '%' || $1 || '%'
          OR e.status ILIKE '%' || $1 || '%'
          OR ay.year::text ILIKE '%' || $1 || '%'
        )
        ORDER BY e.registered_at DESC, e.id DESC
      `, [search]),
    ]);

    return NextResponse.json({
      students: students.rows,
      years: years.rows,
      sections: sections.rows,
      enrollments: enrollments.rows,
      canManage: managementRoles.includes(current.role),
    });
  } catch (error) {
    console.error("[ENROLLMENTS_GET]", error);
    return NextResponse.json({ error: "No se pudieron cargar los datos de matrículas." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const current = await getCurrentUser();
  if (!current || !managementRoles.includes(current.role)) {
    return NextResponse.json({ error: "No tienes permisos para registrar matrículas." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const studentId = Number(body.student_id);
    const academicYearId = Number(body.academic_year_id);
    const sectionId = Number(body.section_id);

    if (![studentId, academicYearId, sectionId].every(Number.isInteger) ||
        studentId <= 0 || academicYearId <= 0 || sectionId <= 0) {
      return NextResponse.json({ error: "Selecciona un estudiante, año académico y sección válidos." }, { status: 400 });
    }

    const student = await query(
      "SELECT id FROM students WHERE id = $1 AND active = TRUE",
      [studentId]
    );
    if (student.rowCount === 0) {
      return NextResponse.json({ error: "El estudiante no existe o está inactivo." }, { status: 400 });
    }

    const year = await query(
      "SELECT id FROM academic_years WHERE id = $1",
      [academicYearId]
    );
    if (year.rowCount === 0) {
      return NextResponse.json({ error: "El año académico seleccionado no existe." }, { status: 400 });
    }

    const section = await query(
      "SELECT id FROM sections WHERE id = $1",
      [sectionId]
    );
    if (section.rowCount === 0) {
      return NextResponse.json({ error: "La sección seleccionada no existe." }, { status: 400 });
    }

    const duplicate = await query(
      "SELECT id FROM enrollments WHERE student_id = $1 AND academic_year_id = $2",
      [studentId, academicYearId]
    );
    if (duplicate.rowCount) {
      return NextResponse.json({ error: "Este estudiante ya tiene una matrícula registrada para ese año académico." }, { status: 409 });
    }

    const result = await query(
      `INSERT INTO enrollments (student_id, academic_year_id, section_id, status)
       VALUES ($1, $2, $3, 'PENDIENTE')
       RETURNING id, student_id, academic_year_id, section_id, status, registered_at`,
      [studentId, academicYearId, sectionId]
    );
    const enrollment = result.rows[0];

    await query(
      `INSERT INTO audit_logs (user_id, action, entity, entity_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [current.id, "CREAR_MATRICULA", "enrollments", enrollment.id,
        JSON.stringify({ student_id: studentId, academic_year_id: academicYearId, section_id: sectionId })]
    );

    return NextResponse.json({ ok: true, enrollment }, { status: 201 });
  } catch (error) {
    console.error("[ENROLLMENTS_POST]", error);
    return NextResponse.json({ error: "No se pudo registrar la matrícula. Verifica los datos e inténtalo nuevamente." }, { status: 500 });
  }
}

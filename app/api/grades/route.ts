import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

const editRoles = ["ADMINISTRADOR", "DIRECCION", "SECRETARIA", "DOCENTE"];

export async function GET() {
  const current = await getCurrentUser();
  if (!current) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });

  try {
    const [students, courses, periods, grades] = await Promise.all([
      query(`
        SELECT DISTINCT s.id, s.document_number, s.first_name, s.last_name,
               sec.level, sec.grade, sec.name AS section_name, sec.shift, ay.year
        FROM students s
        JOIN enrollments e ON e.student_id = s.id
        JOIN academic_years ay ON ay.id = e.academic_year_id
        LEFT JOIN sections sec ON sec.id = e.section_id
        WHERE s.active = TRUE AND e.status IN ('VALIDADA', 'CONFIRMADA')
        ORDER BY s.last_name, s.first_name
      `),
      query(`SELECT id, name, level FROM courses WHERE active = TRUE ORDER BY level, name`),
      query(`
        SELECT p.id, p.name, p.number, ay.year, ay.id AS academic_year_id
        FROM periods p JOIN academic_years ay ON ay.id = p.academic_year_id
        ORDER BY ay.year DESC, p.number
      `),
      query(`
        SELECT g.id, g.student_id, g.course_id, g.period_id, g.score, g.updated_at,
               s.first_name, s.last_name, s.document_number,
               c.name AS course_name, c.level AS course_level,
               p.name AS period_name, p.number AS period_number, ay.year,
               t.full_name AS teacher_name
        FROM grades g
        JOIN students s ON s.id = g.student_id
        JOIN courses c ON c.id = g.course_id
        JOIN periods p ON p.id = g.period_id
        JOIN academic_years ay ON ay.id = p.academic_year_id
        LEFT JOIN teachers t ON t.id = g.teacher_id
        ORDER BY ay.year DESC, p.number, s.last_name, c.name
      `),
    ]);
    return NextResponse.json({ students: students.rows, courses: courses.rows, periods: periods.rows, grades: grades.rows });
  } catch (error) {
    console.error("[GRADES_GET]", error);
    return NextResponse.json({ error: "No se pudieron cargar las notas. Verifica que existan cursos, periodos y matrículas validadas o confirmadas." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const current = await getCurrentUser();
  if (!current) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  if (!editRoles.includes(current.role)) return NextResponse.json({ error: "Tu rol no tiene permiso para registrar notas." }, { status: 403 });

  try {
    const body = await request.json();
    const studentId = Number(body.student_id);
    const courseId = Number(body.course_id);
    const periodId = Number(body.period_id);
    const score = Number(body.score);

    if (![studentId, courseId, periodId].every(Number.isInteger) ||
        studentId <= 0 || courseId <= 0 || periodId <= 0 ||
        !Number.isFinite(score) || score < 0 || score > 20) {
      return NextResponse.json({ error: "Selecciona estudiante, curso y periodo válidos e ingresa una nota entre 0 y 20." }, { status: 400 });
    }

    const eligibility = await query(`
      SELECT s.id, c.id AS course_id, p.id AS period_id, p.academic_year_id, c.level,
             sec.level AS section_level
      FROM students s
      JOIN enrollments e ON e.student_id = s.id
      JOIN academic_years ay ON ay.id = e.academic_year_id
      JOIN sections sec ON sec.id = e.section_id
      JOIN courses c ON c.id = $2 AND c.active = TRUE
      JOIN periods p ON p.id = $3 AND p.academic_year_id = ay.id
      WHERE s.id = $1 AND s.active = TRUE
        AND e.status IN ('VALIDADA', 'CONFIRMADA')
        AND c.level = sec.level
      LIMIT 1
    `, [studentId, courseId, periodId]);

    if (!eligibility.rowCount) {
      return NextResponse.json({ error: "El estudiante debe tener una matrícula validada o confirmada y el curso debe corresponder a su nivel y año académico." }, { status: 400 });
    }

    const teacher = await query<{ id: number }>(
      "SELECT id FROM teachers WHERE user_id = $1 AND active = TRUE LIMIT 1",
      [current.id]
    );
    const teacherId = current.role === "DOCENTE" ? teacher.rows[0]?.id ?? null : null;

    const saved = await query(`
      INSERT INTO grades (student_id, course_id, period_id, teacher_id, score, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      ON CONFLICT (student_id, course_id, period_id)
      DO UPDATE SET score = EXCLUDED.score, teacher_id = COALESCE(EXCLUDED.teacher_id, grades.teacher_id), updated_at = NOW()
      RETURNING id, student_id, course_id, period_id, score, updated_at
    `, [studentId, courseId, periodId, teacherId, score]);

    await query(
      `INSERT INTO audit_logs (user_id, action, entity, entity_id, details)
       VALUES ($1, 'REGISTRAR_O_ACTUALIZAR_NOTA', 'grades', $2, $3::jsonb)`,
      [current.id, saved.rows[0].id, JSON.stringify({ student_id: studentId, course_id: courseId, period_id: periodId, score })]
    );

    return NextResponse.json({ message: "Calificación guardada correctamente.", grade: saved.rows[0] }, { status: 200 });
  } catch (error) {
    console.error("[GRADES_POST]", error);
    return NextResponse.json({ error: "No se pudo guardar la calificación. Revisa la configuración académica y vuelve a intentarlo." }, { status: 500 });
  }
}

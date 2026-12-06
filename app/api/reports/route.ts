import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  const current = await getCurrentUser();
  if (!current) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });

  try {
    const [summary, enrollmentStates, gradeSummary, enrollmentRows, gradeRows] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM students WHERE active = TRUE) AS active_students,
          (SELECT COUNT(*)::int FROM enrollments WHERE status <> 'ANULADA') AS enrollments,
          (SELECT COUNT(*)::int FROM enrollments WHERE status = 'CONFIRMADA') AS confirmed_enrollments,
          (SELECT COUNT(*)::int FROM grades) AS grades_count,
          (SELECT COUNT(*)::int FROM courses WHERE active = TRUE) AS active_courses
      `),
      query(`SELECT status, COUNT(*)::int AS total FROM enrollments GROUP BY status ORDER BY status`),
      query(`
        SELECT ay.year, p.name AS period_name, c.level, c.name AS course_name,
               COUNT(g.id)::int AS grades_count,
               ROUND(AVG(g.score)::numeric, 2) AS average_score,
               COUNT(g.id) FILTER (WHERE g.score >= 11)::int AS passed,
               COUNT(g.id) FILTER (WHERE g.score < 11)::int AS needs_support
        FROM grades g
        JOIN courses c ON c.id = g.course_id
        JOIN periods p ON p.id = g.period_id
        JOIN academic_years ay ON ay.id = p.academic_year_id
        GROUP BY ay.year, p.number, p.name, c.level, c.name
        ORDER BY ay.year DESC, p.number, c.level, c.name
      `),
      query(`
        SELECT e.id, s.document_number, s.first_name, s.last_name, ay.year, e.status,
               sec.level, sec.grade, sec.name AS section_name, sec.shift, e.registered_at
        FROM enrollments e
        JOIN students s ON s.id = e.student_id
        JOIN academic_years ay ON ay.id = e.academic_year_id
        LEFT JOIN sections sec ON sec.id = e.section_id
        ORDER BY ay.year DESC, e.registered_at DESC, s.last_name
      `),
      query(`
        SELECT s.document_number, s.first_name, s.last_name, ay.year, c.level, c.name AS course_name,
               p.name AS period_name, g.score, g.updated_at
        FROM grades g
        JOIN students s ON s.id = g.student_id
        JOIN courses c ON c.id = g.course_id
        JOIN periods p ON p.id = g.period_id
        JOIN academic_years ay ON ay.id = p.academic_year_id
        ORDER BY ay.year DESC, s.last_name, c.name, p.number
      `),
    ]);
    return NextResponse.json({
      summary: summary.rows[0] ?? {},
      enrollmentStates: enrollmentStates.rows,
      gradeSummary: gradeSummary.rows,
      enrollmentRows: enrollmentRows.rows,
      gradeRows: gradeRows.rows,
    });
  } catch (error) {
    console.error("[REPORTS_GET]", error);
    return NextResponse.json({ error: "No se pudieron generar los reportes. Comprueba que las tablas académicas estén configuradas." }, { status: 500 });
  }
}

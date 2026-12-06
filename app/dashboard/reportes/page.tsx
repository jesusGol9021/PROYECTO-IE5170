"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type ReportData = {
  summary: { active_students: number; enrollments: number; confirmed_enrollments: number; grades_count: number; active_courses: number };
  enrollmentStates: { status: string; total: number }[];
  gradeSummary: { year: number; period_name: string; level: string; course_name: string; grades_count: number; average_score: string | null; passed: number; needs_support: number }[];
  enrollmentRows: { id: number; document_number: string; first_name: string; last_name: string; year: number; status: string; level: string | null; grade: number | null; section_name: string | null; shift: string | null; registered_at: string }[];
  gradeRows: { document_number: string; first_name: string; last_name: string; year: number; level: string; course_name: string; period_name: string; score: string | number; updated_at: string }[];
};

function downloadCsv(name: string, rows: (string | number | null | undefined)[][]) {
  const csv = rows.map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export default function ReportesPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/reports", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "No se pudieron cargar los reportes.");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al generar reportes.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return <main className="dashboard">
    <header className="topbar"><div className="container topbar-inner">
      <Link href="/dashboard" className="brand">IE 5170 DIGITAL<small>Panel de Gestión Académica</small></Link>
      <div className="topbar-actions"><button className="btn btn-secondary" onClick={() => window.print()}>Imprimir / Guardar PDF</button><Link href="/dashboard" className="btn btn-secondary">← Volver al panel</Link></div>
    </div></header>
    <div className="container dashboard-main">
      <div className="dashboard-heading"><div><span className="eyebrow">Gestión académica</span><h1>Reportes académicos</h1><p className="section-intro">Consulta los indicadores de matrícula y rendimiento con datos actuales de PostgreSQL.</p></div><button className="btn btn-primary" onClick={() => void load()}>Actualizar reportes</button></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      {loading && <div className="users-list">Generando reportes académicos...</div>}
      {data && <>
        <section className="stats">
          <div className="stat"><span>Estudiantes activos</span><strong>{data.summary.active_students ?? 0}</strong><small>Registros activos</small></div>
          <div className="stat"><span>Matrículas no anuladas</span><strong>{data.summary.enrollments ?? 0}</strong><small>Todos los años académicos</small></div>
          <div className="stat"><span>Matrículas confirmadas</span><strong>{data.summary.confirmed_enrollments ?? 0}</strong><small>Estado CONFIRMADA</small></div>
          <div className="stat"><span>Notas registradas</span><strong>{data.summary.grades_count ?? 0}</strong><small>Calificaciones almacenadas</small></div>
        </section>

        <section className="users-list report-section">
          <div className="section-heading"><div><span className="eyebrow">Rendimiento académico</span><h2>Resumen por curso y periodo</h2></div><button className="btn btn-secondary" onClick={() => downloadCsv("rendimiento-academico.csv", [["Año","Periodo","Nivel","Curso","Notas","Promedio","Aprobados (≥11)","Requieren apoyo (<11)"], ...data.gradeSummary.map(r => [r.year,r.period_name,r.level,r.course_name,r.grades_count,r.average_score,r.passed,r.needs_support])])}>Exportar CSV</button></div>
          <div className="table-wrap"><table><thead><tr><th>Año</th><th>Periodo</th><th>Nivel</th><th>Curso</th><th>Notas</th><th>Promedio</th><th>Aprobados</th><th>Requieren apoyo</th></tr></thead><tbody>
            {data.gradeSummary.map((r,i) => <tr key={`${r.year}-${r.period_name}-${r.course_name}-${i}`}><td>{r.year}</td><td>{r.period_name}</td><td>{r.level}</td><td>{r.course_name}</td><td>{r.grades_count}</td><td>{r.average_score ?? "—"}</td><td>{r.passed}</td><td>{r.needs_support}</td></tr>)}
            {!data.gradeSummary.length && <tr><td colSpan={8}>No hay notas registradas para elaborar el resumen de rendimiento.</td></tr>}
          </tbody></table></div>
        </section>

        <section className="users-list report-section">
          <div className="section-heading"><div><span className="eyebrow">Matrícula</span><h2>Estado de las matrículas</h2></div><button className="btn btn-secondary" onClick={() => downloadCsv("estado-matriculas.csv", [["ID","Documento","Apellidos","Nombres","Año","Nivel","Grado","Sección","Turno","Estado"], ...data.enrollmentRows.map(r => [r.id,r.document_number,r.last_name,r.first_name,r.year,r.level,r.grade,r.section_name,r.shift,r.status])])}>Exportar CSV</button></div>
          <div className="table-wrap"><table><thead><tr><th>Estudiante</th><th>Documento</th><th>Año</th><th>Sección</th><th>Turno</th><th>Estado</th></tr></thead><tbody>
            {data.enrollmentRows.map(r => <tr key={r.id}><td>{r.last_name}, {r.first_name}</td><td>{r.document_number}</td><td>{r.year}</td><td>{r.level && r.grade ? `${r.level} ${r.grade}° ${r.section_name ?? ""}` : "Sin sección"}</td><td>{r.shift ?? "—"}</td><td>{r.status}</td></tr>)}
            {!data.enrollmentRows.length && <tr><td colSpan={6}>No hay matrículas registradas.</td></tr>}
          </tbody></table></div>
        </section>

        <section className="users-list report-section">
          <div className="section-heading"><div><span className="eyebrow">Detalle de calificaciones</span><h2>Notas registradas</h2></div><button className="btn btn-secondary" onClick={() => downloadCsv("detalle-notas.csv", [["Documento","Apellidos","Nombres","Año","Nivel","Curso","Periodo","Nota"], ...data.gradeRows.map(r => [r.document_number,r.last_name,r.first_name,r.year,r.level,r.course_name,r.period_name,r.score])])}>Exportar CSV</button></div>
          <div className="table-wrap"><table><thead><tr><th>Estudiante</th><th>Documento</th><th>Curso</th><th>Periodo</th><th>Año</th><th>Nota</th></tr></thead><tbody>
            {data.gradeRows.map((r,i) => <tr key={`${r.document_number}-${r.course_name}-${r.period_name}-${i}`}><td>{r.last_name}, {r.first_name}</td><td>{r.document_number}</td><td>{r.course_name}</td><td>{r.period_name}</td><td>{r.year}</td><td>{Number(r.score).toFixed(2).replace(/\.00$/, "")}</td></tr>)}
            {!data.gradeRows.length && <tr><td colSpan={6}>No hay calificaciones para mostrar.</td></tr>}
          </tbody></table></div>
        </section>
      </>}
    </div>
    <style jsx global>{`@media print { .topbar, button, .dashboard-heading > button { display:none !important; } body, .dashboard { background:#fff !important; } .dashboard-main { width:100% !important; max-width:none !important; padding:0 !important; } .users-list,.stat { break-inside:avoid; box-shadow:none !important; } } .report-section { margin-top:24px; } .form-error { margin:0 0 20px; padding:12px 15px; border-radius:9px; color:#a52b22; background:#fff0ed; border:1px solid #ffd3cd; } .form-warning { padding:12px; background:#fff7e8; color:#8a5400; border-radius:8px; font-size:13px; } .field { display:flex; flex-direction:column; gap:8px; margin:18px 0; color:var(--navy); font-size:13px; font-weight:600; } .field input,.field select,.users-list > input { width:100%; min-width:0; padding:13px 14px; border:1px solid var(--line); border-radius:9px; background:#fff; color:var(--ink); font:inherit; } .user-form form .btn { width:100%; margin-top:6px; } .btn-secondary { border:1px solid var(--line); border-radius:9px; padding:10px 14px; background:white; color:var(--navy); cursor:pointer; } .form-error[role=alert] { margin-top:16px; }`}</style>
  </main>;
}

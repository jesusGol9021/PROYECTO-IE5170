"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type Student = { id: number; document_number: string; first_name: string; last_name: string; level: string; grade: number; section_name: string; shift: string; year: number };
type Course = { id: number; name: string; level: string };
type Period = { id: number; name: string; number: number; year: number; academic_year_id: number };
type Grade = { id: number; student_id: number; course_id: number; period_id: number; score: string | number; first_name: string; last_name: string; document_number: string; course_name: string; course_level: string; period_name: string; period_number: number; year: number; teacher_name: string | null };
type Data = { students: Student[]; courses: Course[]; periods: Period[]; grades: Grade[] };

export default function NotasPage() {
  const [data, setData] = useState<Data>({ students: [], courses: [], periods: [], grades: [] });
  const [studentId, setStudentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [periodId, setPeriodId] = useState("");
  const [score, setScore] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/grades", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "No se pudieron cargar las notas.");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ocurrió un error al cargar el módulo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const visibleGrades = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("es");
    if (!q) return data.grades;
    return data.grades.filter(g => [g.first_name, g.last_name, g.document_number, g.course_name, g.period_name, String(g.year)].some(v => String(v ?? "").toLocaleLowerCase("es").includes(q)));
  }, [data.grades, search]);

  const availableCourses = useMemo(() => {
    const student = data.students.find(s => String(s.id) === studentId);
    return data.courses.filter(c => !student || c.level === student.level);
  }, [data.courses, data.students, studentId]);

  const availablePeriods = useMemo(() => {
    const student = data.students.find(s => String(s.id) === studentId);
    return data.periods.filter(p => !student || p.year === student.year);
  }, [data.periods, data.students, studentId]);

  async function saveGrade(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const response = await fetch("/api/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id: Number(studentId), course_id: Number(courseId), period_id: Number(periodId), score: Number(score) }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "No se pudo guardar la calificación.");
      setMessage(json.message || "Calificación guardada.");
      setScore("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ocurrió un error al guardar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="dashboard">
      <header className="topbar"><div className="container topbar-inner">
        <Link href="/dashboard" className="brand">IE 5170 DIGITAL<small>Panel de Gestión Académica</small></Link>
        <Link href="/dashboard" className="btn btn-secondary">← Volver al panel</Link>
      </div></header>
      <div className="container dashboard-main">
        <div className="dashboard-heading"><div>
          <span className="eyebrow">Gestión académica</span>
          <h1>Notas y calificaciones</h1>
          <p className="section-intro">Registra y consulta calificaciones por estudiante, curso y periodo académico.</p>
        </div></div>

        <section className="stats">
          <div className="stat"><span>Calificaciones registradas</span><strong>{data.grades.length}</strong><small>Datos guardados en PostgreSQL</small></div>
          <div className="stat"><span>Estudiantes elegibles</span><strong>{data.students.length}</strong><small>Con matrícula validada o confirmada</small></div>
          <div className="stat"><span>Cursos activos</span><strong>{data.courses.length}</strong><small>Configurados por nivel</small></div>
        </section>

        {error && <div className="form-error" role="alert">{error}</div>}
        {message && <div className="form-success" role="status">{message}</div>}

        <div className="users-layout">
          <section className="user-form">
            <h2>Registrar calificación</h2>
            <p className="section-intro">Las notas se califican en una escala de 0 a 20. El registro requiere matrícula validada o confirmada.</p>
            <form onSubmit={saveGrade}>
              <label className="field"><span>Estudiante *</span><select required value={studentId} onChange={e => { setStudentId(e.target.value); setCourseId(""); setPeriodId(""); }}><option value="">Selecciona un estudiante</option>{data.students.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name} — {s.level} {s.grade}° {s.section_name} · {s.year}</option>)}</select></label>
              <label className="field"><span>Curso *</span><select required value={courseId} onChange={e => setCourseId(e.target.value)}><option value="">Selecciona un curso</option>{availableCourses.map(c => <option key={c.id} value={c.id}>{c.name} ({c.level})</option>)}</select></label>
              <label className="field"><span>Periodo académico *</span><select required value={periodId} onChange={e => setPeriodId(e.target.value)}><option value="">Selecciona un periodo</option>{availablePeriods.map(p => <option key={p.id} value={p.id}>{p.year} · {p.name}</option>)}</select></label>
              <label className="field"><span>Calificación (0–20) *</span><input required type="number" min="0" max="20" step="0.01" value={score} onChange={e => setScore(e.target.value)} placeholder="Ej. 16.5" /></label>
              <button className="btn btn-primary" type="submit" disabled={saving || loading || !data.students.length || !data.courses.length || !data.periods.length}>{saving ? "Guardando..." : "Guardar calificación"}</button>
            </form>
            {!loading && !data.courses.length && <p className="form-warning">No hay cursos activos. Configura cursos en PostgreSQL antes de registrar notas.</p>}
            {!loading && !data.periods.length && <p className="form-warning">No hay periodos académicos. Configura los periodos para el año correspondiente.</p>}
            {!loading && !data.students.length && <p className="form-warning">No hay estudiantes con matrícula validada o confirmada. Valida una matrícula antes de cargar notas.</p>}
          </section>

          <section className="users-list">
            <div className="section-heading"><div><span className="eyebrow">Registro institucional</span><h2>Calificaciones registradas</h2></div><button type="button" className="btn btn-secondary" onClick={() => void load()}>Actualizar</button></div>
            <input aria-label="Buscar calificaciones" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por estudiante, documento, curso o periodo..." />
            <div className="table-wrap"><table><thead><tr><th>Estudiante</th><th>Curso</th><th>Periodo</th><th>Año</th><th>Nota</th></tr></thead>
              <tbody>{visibleGrades.map(g => <tr key={g.id}><td><b>{g.last_name}, {g.first_name}</b><small>{g.document_number}</small></td><td>{g.course_name}</td><td>{g.period_name}</td><td>{g.year}</td><td><b>{Number(g.score).toFixed(2).replace(/\.00$/, "")}</b></td></tr>)}
                {!loading && visibleGrades.length === 0 && <tr><td colSpan={5}>{data.grades.length ? "No hay resultados para esa búsqueda." : "Todavía no hay calificaciones registradas."}</td></tr>}
              </tbody></table></div>
            {loading && <p>Cargando información académica...</p>}
            <p className="section-intro">{visibleGrades.length} calificación(es) mostrada(s).</p>
          </section>
        </div>
      </div>
    </main>
  );
}

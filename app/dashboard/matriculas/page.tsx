"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, BookOpenCheck, GraduationCap, Search, ClipboardList, RefreshCw, CheckCircle2, LoaderCircle } from "lucide-react";

type Student = { id: number; document_number: string; first_name: string; last_name: string };
type AcademicYear = { id: number; year: number; active: boolean };
type Section = { id: number; level: string; grade: number; name: string; shift: string };
type Enrollment = {
  id: number; student_id: number; academic_year_id: number; section_id: number | null;
  status: string; registered_at: string; confirmed_at: string | null;
  document_number: string; first_name: string; last_name: string; year: number;
  level: string | null; grade: number | null; section_name: string | null; shift: string | null;
};

export default function MatriculasPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [studentId, setStudentId] = useState("");
  const [yearId, setYearId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [canManage, setCanManage] = useState(false);
  const [validatingId, setValidatingId] = useState<number | null>(null);

  const loadData = useCallback(async (term = "") => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/enrollments?search=${encodeURIComponent(term)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudieron cargar las matrículas.");
      setStudents(data.students ?? []);
      setYears(data.years ?? []);
      setSections(data.sections ?? []);
      setEnrollments(data.enrollments ?? []);
      setCanManage(Boolean(data.canManage));
      setYearId((current) => current || String((data.years ?? []).find((item: AcademicYear) => item.active)?.id ?? ""));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al cargar los datos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadData(""); }, [loadData]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!studentId || !yearId || !sectionId) {
      setError("Completa los tres campos antes de registrar la matrícula.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id: Number(studentId), academic_year_id: Number(yearId), section_id: Number(sectionId) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo registrar la matrícula.");
      setSuccess("Matrícula registrada correctamente. Su estado inicial es PENDIENTE.");
      setStudentId("");
      setSectionId("");
      await loadData("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al registrar.");
    } finally {
      setSaving(false);
    }
  }

  async function validateEnrollment(enrollmentId: number) {
    setError("");
    setSuccess("");
    setValidatingId(enrollmentId);
    try {
      const response = await fetch(`/api/enrollments/${enrollmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "VALIDADA" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo validar la matrícula.");
      setSuccess(`La matrícula #${enrollmentId} fue validada correctamente.`);
      await loadData(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al validar la matrícula.");
    } finally {
      setValidatingId(null);
    }
  }

  const pendingCount = enrollments.filter((item) => item.status === "PENDIENTE").length;
  const confirmedCount = enrollments.filter((item) => item.status === "CONFIRMADA").length;

  return (
    <main className="dashboard enrollments-page">
      <header className="topbar">
        <div className="container topbar-inner">
          <Link href="/dashboard" className="brand">IE 5170 DIGITAL<small>Panel de Gestión Académica</small></Link>
          <Link href="/dashboard" className="btn btn-ghost"><ArrowLeft size={16} /> Volver al dashboard</Link>
        </div>
      </header>

      <div className="container enrollment-main">
        <div className="enrollment-breadcrumb"><Link href="/dashboard">Panel institucional</Link><span>/</span><strong>Matrículas</strong></div>
        <section className="enrollment-heading">
          <div>
            <span className="eyebrow"><span className="eyebrow-dot" /> Gestión académica</span>
            <h1>Matrículas</h1>
            <p>Registra y consulta las matrículas de estudiantes de la I.E. N.° 5170 “Perú - Italia”.</p>
          </div>
          <div className="enrollment-heading-icon"><GraduationCap size={34} /></div>
        </section>

        <section className="enrollment-stats">
          <article className="enrollment-stat"><span className="enrollment-stat-icon"><ClipboardList size={20} /></span><div><small>Total de matrículas</small><strong>{enrollments.length}</strong></div></article>
          <article className="enrollment-stat"><span className="enrollment-stat-icon pending"><BookOpenCheck size={20} /></span><div><small>Pendientes de validación</small><strong>{pendingCount}</strong></div></article>
          <article className="enrollment-stat"><span className="enrollment-stat-icon confirmed"><GraduationCap size={20} /></span><div><small>Confirmadas</small><strong>{confirmedCount}</strong></div></article>
        </section>

        <div className="enrollment-layout">
          <section className="enrollment-form-card">
            <div className="enrollment-card-title">
              <span className="enrollment-form-icon"><GraduationCap size={22} /></span>
              <div><span className="eyebrow">Nuevo registro</span><h2>Registrar matrícula</h2></div>
            </div>
            <p className="enrollment-description">Selecciona al estudiante, el año académico y la sección que le corresponde.</p>

            {error && <div className="enrollment-alert error" role="alert">{error}</div>}
            {success && <div className="enrollment-alert success" role="status">{success}</div>}

            <form onSubmit={handleSubmit} className="enrollment-form">
              <label>Estudiante <span>*</span>
                <select value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
                  <option value="">Selecciona un estudiante</option>
                  {students.map((student) => <option key={student.id} value={student.id}>{student.last_name}, {student.first_name} — {student.document_number}</option>)}
                </select>
              </label>
              <label>Año académico <span>*</span>
                <select value={yearId} onChange={(e) => setYearId(e.target.value)} required>
                  <option value="">Selecciona un año</option>
                  {years.map((year) => <option key={year.id} value={year.id}>{year.year}{year.active ? " (activo)" : ""}</option>)}
                </select>
              </label>
              <label>Sección <span>*</span>
                <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} required>
                  <option value="">Selecciona una sección</option>
                  {sections.map((section) => <option key={section.id} value={section.id}>{section.level} · {section.grade}° {section.name} · {section.shift}</option>)}
                </select>
              </label>
              <button className="btn btn-primary enrollment-submit" type="submit" disabled={saving || loading || students.length === 0 || years.length === 0 || sections.length === 0}>
                {saving ? "Registrando..." : "Registrar matrícula"}
              </button>
              {students.length === 0 && !loading && <p className="enrollment-help">Primero debes registrar al menos un estudiante activo en el módulo Estudiantes.</p>}
            </form>
          </section>

          <section className="enrollment-list-card">
            <div className="enrollment-list-heading">
              <div><span className="eyebrow">Registro institucional</span><h2>Matrículas registradas</h2><p>Consulta el año, la sección y el estado de cada registro.</p></div>
              <button className="btn btn-ghost refresh-button" onClick={() => void loadData()} type="button" aria-label="Actualizar matrículas"><RefreshCw size={16} /> Actualizar</button>
            </div>
            {error && <div className="enrollment-alert error enrollment-list-alert" role="alert">{error}</div>}
            {success && <div className="enrollment-alert success enrollment-list-alert" role="status">{success}</div>}
            <div className="enrollment-search"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void loadData(search); }} placeholder="Buscar por estudiante, documento, año o estado..." /><button className="btn btn-primary" type="button" onClick={() => void loadData(search)}>Buscar</button></div>
            <div className="enrollment-table-wrap">
              <table className="enrollment-table">
                <thead><tr><th>Estudiante</th><th>Documento</th><th>Año</th><th>Sección</th><th>Turno</th><th>Estado</th>{canManage && <th>Acción</th>}</tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={canManage ? 7 : 6} className="enrollment-empty">Cargando matrículas...</td></tr> :
                    enrollments.length === 0 ? <tr><td colSpan={canManage ? 7 : 6} className="enrollment-empty">No hay matrículas que mostrar.</td></tr> :
                    enrollments.map((item) => <tr key={item.id}>
                      <td><strong>{item.last_name}, {item.first_name}</strong><small className="enrollment-subline">Registro #{item.id}</small></td>
                      <td>{item.document_number}</td><td>{item.year}</td>
                      <td>{item.level && item.grade ? `${item.level} ${item.grade}° ${item.section_name ?? ""}` : "Sin sección"}</td>
                      <td>{item.shift ?? "—"}</td><td><span className={`enrollment-status status-${item.status.toLowerCase()}`}>{item.status}</span></td>
                      {canManage && <td className="enrollment-action-cell">{item.status === "PENDIENTE" ? <button className="btn btn-primary enrollment-validate-button" type="button" onClick={() => void validateEnrollment(item.id)} disabled={validatingId !== null} aria-label={`Validar matrícula ${item.id}`}>{validatingId === item.id ? <><LoaderCircle size={14} className="enrollment-spin" /> Validando...</> : <><CheckCircle2 size={14} /> Validar</>}</button> : <span className="enrollment-action-done">{item.status === "VALIDADA" || item.status === "CONFIRMADA" ? "Sin acción pendiente" : "Revisar estado"}</span>}</td>}
                    </tr>)}
                </tbody>
              </table>
            </div>
            <div className="enrollment-table-footer">{enrollments.length} {enrollments.length === 1 ? "registro" : "registros"} encontrados</div>
          </section>
        </div>
      </div>
    </main>
  );
}

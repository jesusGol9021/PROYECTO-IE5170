"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  GraduationCap,
  Search,
  UserPlus,
  Users,
  UserCheck,
  UserX,
  CalendarDays,
  FileText,
} from "lucide-react";

type Student = {
  id: number;
  document_number: string;
  first_name: string;
  last_name: string;
  birth_date: string | null;
  gender: string | null;
  guardian_id: number | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  active: boolean;
};

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    document_number: "",
    first_name: "",
    last_name: "",
    birth_date: "",
    gender: "",
  });

  async function loadStudents(value = "") {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/students?search=${encodeURIComponent(value)}`,
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "No se pudieron cargar los estudiantes."
        );
      }

      setStudents(data.students ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los estudiantes."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "No se pudo registrar el estudiante."
        );
      }

      setMessage("Estudiante registrado correctamente.");

      setForm({
        document_number: "",
        first_name: "",
        last_name: "",
        birth_date: "",
        gender: "",
      });

      await loadStudents(search);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo registrar el estudiante."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadStudents(search);
  }

  const activeStudents = students.filter(
    (student) => student.active
  ).length;

  const inactiveStudents = students.filter(
    (student) => !student.active
  ).length;

  function formatBirthDate(value: string | null) {
    if (!value) {
      return "—";
    }

    const date = String(value).slice(0, 10);

    const parts = date.split("-");

    if (parts.length !== 3) {
      return "—";
    }

    const [year, month, day] = parts;

    return `${day}/${month}/${year}`;
  }

  return (
    <main className="students-page">
      {/* HEADER */}
      <header className="students-header">
        <div className="students-container students-header-inner">
          <Link
            href="/dashboard"
            className="students-brand"
          >
            <div className="students-brand-mark">
              <GraduationCap size={21} />
            </div>

            <div>
              <strong>IE 5170 DIGITAL</strong>
              <span>Gestión Académica</span>
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="students-back-button"
          >
            <ArrowLeft size={17} />
            Volver al dashboard
          </Link>
        </div>
      </header>

      <div className="students-container students-content">
        {/* BREADCRUMB */}
        <div className="students-breadcrumb">
          <Link href="/dashboard">
            Panel institucional
          </Link>

          <span>/</span>

          <strong>Estudiantes</strong>
        </div>

        {/* HERO */}
        <section className="students-hero">
          <div>
            <span className="students-eyebrow">
              Gestión académica
            </span>

            <h1>Estudiantes</h1>

            <p>
              Administra el registro institucional de
              estudiantes de la I.E. N.° 5170 “Perú -
              Italia”.
            </p>
          </div>

          <div className="students-hero-icon">
            <GraduationCap size={42} />
          </div>
        </section>

        {/* MENSAJES */}
        {message && (
          <div className="students-alert students-alert-success">
            <UserCheck size={19} />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="students-alert students-alert-error">
            <UserX size={19} />
            <span>{error}</span>
          </div>
        )}

        {/* INDICADORES */}
        <section className="students-stats">
          <div className="students-stat-card">
            <div className="students-stat-icon blue">
              <Users size={21} />
            </div>

            <div>
              <span>Total estudiantes</span>
              <strong>{students.length}</strong>
            </div>
          </div>

          <div className="students-stat-card">
            <div className="students-stat-icon green">
              <UserCheck size={21} />
            </div>

            <div>
              <span>Estudiantes activos</span>
              <strong>{activeStudents}</strong>
            </div>
          </div>

          <div className="students-stat-card">
            <div className="students-stat-icon gray">
              <UserX size={21} />
            </div>

            <div>
              <span>Estudiantes inactivos</span>
              <strong>{inactiveStudents}</strong>
            </div>
          </div>
        </section>

        {/* CONTENIDO */}
        <section className="students-grid">
          {/* FORMULARIO */}
          <div className="students-card students-form-card">
            <div className="students-card-header">
              <div className="students-card-header-icon">
                <UserPlus size={20} />
              </div>

              <div>
                <span>Nuevo registro</span>
                <h2>Registrar estudiante</h2>
              </div>
            </div>

            <p className="students-card-description">
              Completa la información básica del estudiante
              para incorporarlo al sistema.
            </p>

            <form
              className="students-form"
              onSubmit={handleSubmit}
            >
              <div className="students-field">
                <label htmlFor="document_number">
                  Documento de identidad <span>*</span>
                </label>

                <input
                  id="document_number"
                  type="text"
                  value={form.document_number}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      document_number: event.target.value,
                    })
                  }
                  placeholder="Ej. 74253618"
                  maxLength={20}
                  required
                />
              </div>

              <div className="students-field">
                <label htmlFor="first_name">
                  Nombres <span>*</span>
                </label>

                <input
                  id="first_name"
                  type="text"
                  value={form.first_name}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      first_name: event.target.value,
                    })
                  }
                  placeholder="Nombres del estudiante"
                  maxLength={80}
                  required
                />
              </div>

              <div className="students-field">
                <label htmlFor="last_name">
                  Apellidos <span>*</span>
                </label>

                <input
                  id="last_name"
                  type="text"
                  value={form.last_name}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      last_name: event.target.value,
                    })
                  }
                  placeholder="Apellidos del estudiante"
                  maxLength={120}
                  required
                />
              </div>

              <div className="students-form-row">
                <div className="students-field">
                  <label htmlFor="birth_date">
                    Fecha de nacimiento
                  </label>

                  <div className="students-input-icon">
                    <CalendarDays size={17} />

                    <input
                      id="birth_date"
                      type="date"
                      value={form.birth_date}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          birth_date: event.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="students-field">
                  <label htmlFor="gender">
                    Género
                  </label>

                  <select
                    id="gender"
                    value={form.gender}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        gender: event.target.value,
                      })
                    }
                  >
                    <option value="">
                      Seleccionar
                    </option>

                    <option value="MASCULINO">
                      Masculino
                    </option>

                    <option value="FEMENINO">
                      Femenino
                    </option>

                    <option value="OTRO">
                      Otro
                    </option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="students-submit"
                disabled={saving}
              >
                <UserPlus size={18} />

                {saving
                  ? "Registrando..."
                  : "Registrar estudiante"}
              </button>
            </form>
          </div>

          {/* LISTADO */}
          <div className="students-card students-list-card">
            <div className="students-card-header students-list-header">
              <div>
                <span>Registro institucional</span>

                <h2>Estudiantes registrados</h2>
              </div>

              <div className="students-total">
                {students.length}
              </div>
            </div>

            <form
              className="students-search"
              onSubmit={handleSearch}
            >
              <div className="students-search-input">
                <Search size={19} />

                <input
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Buscar por DNI, nombres o apellidos..."
                />
              </div>

              <button type="submit">
                Buscar
              </button>
            </form>

            {loading ? (
              <div className="students-empty">
                <div className="students-loading"></div>

                <strong>
                  Cargando estudiantes...
                </strong>

                <span>
                  Consultando información institucional.
                </span>
              </div>
            ) : students.length === 0 ? (
              <div className="students-empty">
                <div className="students-empty-icon">
                  <FileText size={27} />
                </div>

                <strong>
                  No hay estudiantes registrados
                </strong>

                <span>
                  Registra el primer estudiante utilizando
                  el formulario.
                </span>
              </div>
            ) : (
              <div className="students-table-wrapper">
                <table className="students-table">
                  <thead>
                    <tr>
                      <th>ESTUDIANTE</th>
                      <th>DOCUMENTO</th>
                      <th>FECHA NAC.</th>
                      <th>ESTADO</th>
                    </tr>
                  </thead>

                  <tbody>
                    {students.map((student) => (
                      <tr key={student.id}>
                        <td>
                          <div className="student-name">
                            <div className="student-avatar">
                              {student.first_name
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <div>
                              <strong>
                                {student.first_name}{" "}
                                {student.last_name}
                              </strong>

                              <span>
                                {student.gender ||
                                  "Sin género registrado"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          {student.document_number}
                        </td>

                        <td>
                          {formatBirthDate(
                            student.birth_date
                          )}
                        </td>

                        <td>
                          <span
                            className={
                              student.active
                                ? "student-status active"
                                : "student-status inactive"
                            }
                          >
                            <span></span>

                            {student.active
                              ? "Activo"
                              : "Inactivo"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
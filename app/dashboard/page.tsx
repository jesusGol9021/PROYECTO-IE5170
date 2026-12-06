import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import LogoutButton from "@/components/LogoutButton";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  School,
  ShieldCheck,
  Users,
  UserRoundCog,
  ShieldAlert,
  ShieldCheck as ContinuityIcon,
} from "lucide-react";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [studentsResult, enrollmentsResult, gradesResult, usersResult] = await Promise.all([
    query<{ count: string }>("SELECT COUNT(*)::text AS count FROM students"),
    query<{ count: string }>("SELECT COUNT(*)::text AS count FROM enrollments"),
    query<{ count: string }>("SELECT COUNT(*)::text AS count FROM grades"),
    query<{ count: string }>("SELECT COUNT(*)::text AS count FROM users"),
  ]);

  const students = Number(studentsResult.rows[0]?.count ?? 0);
  const enrollments = Number(enrollmentsResult.rows[0]?.count ?? 0);
  const grades = Number(gradesResult.rows[0]?.count ?? 0);
  const users = Number(usersResult.rows[0]?.count ?? 0);
  const firstName = user.full_name.split(" ")[0];

  const modules = [
    { number: "01", title: "Estudiantes", description: "Registra, busca y consulta la información de cada estudiante.", href: "/dashboard/estudiantes", action: "Abrir estudiantes", Icon: GraduationCap, tone: "blue" },
    { number: "02", title: "Matrículas", description: "Gestiona el año académico, la sección y el estado de matrícula.", href: "/dashboard/matriculas", action: "Gestionar matrículas", Icon: ClipboardList, tone: "violet" },
    { number: "03", title: "Notas", description: "Registra y consulta calificaciones por curso y periodo académico.", href: "/dashboard/notas", action: "Gestionar calificaciones", Icon: BookOpenCheck, tone: "green" },
    { number: "04", title: "Reportes", description: "Consulta indicadores de matrícula y rendimiento académico.", href: "/dashboard/reportes", action: "Consultar reportes", Icon: BarChart3, tone: "orange" },
    { number: "05", title: "Gestión de riesgos · ISO 31000", description: "Identifica, valora, prioriza y da seguimiento a los riesgos institucionales.", href: "/dashboard/riesgos", action: "Gestionar riesgos", Icon: ShieldAlert, tone: "slate" },
    { number: "06", title: "Continuidad operativa · ISO 22301", description: "Documenta escenarios de interrupción, respuesta y recuperación de servicios.", href: "/dashboard/continuidad", action: "Gestionar continuidad", Icon: ContinuityIcon, tone: "violet" },
  ];

  return (
    <main className="dashboard dashboard-modern">
      <header className="topbar dashboard-topbar">
        <div className="container topbar-inner">
          <Link href="/dashboard" className="brand dashboard-brand">
            <span className="dashboard-brand-icon"><School size={22} aria-hidden="true" /></span>
            <span className="dashboard-brand-copy"><strong>IE 5170 DIGITAL</strong><small>Panel de Gestión Académica</small></span>
          </Link>
          <div className="topbar-actions">
            <span className="dashboard-user"><span className="dashboard-user-avatar">{firstName.slice(0, 1).toUpperCase()}</span><span><b>{user.full_name}</b><small>{user.role.replaceAll("_", " ")}</small></span></span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="container dashboard-main dashboard-modern-main">
        <section className="dashboard-welcome">
          <div className="dashboard-welcome-copy">
            <span className="eyebrow"><span className="dashboard-eyebrow-dot" /> PANEL INSTITUCIONAL</span>
            <h1>¡Bienvenido, {firstName}!</h1>
            <p>Todo lo necesario para organizar y consultar la gestión académica de la I.E. N.° 5170 “Perú - Italia”, en un solo lugar.</p>
            <div className="dashboard-welcome-note"><CheckCircle2 size={17} /> Acceso seguro · Información centralizada</div>
          </div>
          <div className="dashboard-welcome-art" aria-hidden="true">
            <div className="dashboard-art-orbit dashboard-art-orbit-one" />
            <div className="dashboard-art-orbit dashboard-art-orbit-two" />
            <div className="dashboard-art-icon"><School size={62} strokeWidth={1.5} /></div>
            <span className="dashboard-art-chip dashboard-art-chip-top"><GraduationCap size={16} /> Gestión escolar</span>
            <span className="dashboard-art-chip dashboard-art-chip-bottom"><ShieldCheck size={16} /> Entorno protegido</span>
          </div>
        </section>

        <section className="dashboard-overview" aria-label="Resumen académico">
          <div className="dashboard-overview-heading"><div><span className="eyebrow">VISTA GENERAL</span><h2>Resumen del sistema</h2></div><span className="dashboard-live"><span /> Datos de PostgreSQL</span></div>
          <div className="stats dashboard-stats">
            <article className="stat dashboard-stat dashboard-stat-blue"><span className="dashboard-stat-icon"><Users size={20} /></span><div className="dashboard-stat-content"><span>Estudiantes</span><strong>{students}</strong><small>Registros en el sistema</small></div></article>
            <article className="stat dashboard-stat dashboard-stat-violet"><span className="dashboard-stat-icon"><ClipboardList size={20} /></span><div className="dashboard-stat-content"><span>Matrículas</span><strong>{enrollments}</strong><small>Procesos registrados</small></div></article>
            <article className="stat dashboard-stat dashboard-stat-green"><span className="dashboard-stat-icon"><BookOpenCheck size={20} /></span><div className="dashboard-stat-content"><span>Notas registradas</span><strong>{grades}</strong><small>Calificaciones guardadas</small></div></article>
            <article className="stat dashboard-stat dashboard-stat-orange"><span className="dashboard-stat-icon"><UserRoundCog size={20} /></span><div className="dashboard-stat-content"><span>Usuarios</span><strong>{users}</strong><small>Cuentas de la plataforma</small></div></article>
          </div>
        </section>

        <section className="dashboard-section dashboard-modules-section">
          <div className="section-heading dashboard-section-heading"><div><span className="eyebrow">ACCESOS DIRECTOS</span><h2>Módulos académicos</h2></div><p>Elige una tarjeta para ingresar al módulo que necesitas.</p></div>
          <div className="module-grid dashboard-module-grid">
            {modules.map(({ number, title, description, href, action, Icon, tone }) => (
              <Link href={href} className={`module-card module-card-active dashboard-module-card dashboard-module-${tone}`} key={number}>
                <div className="dashboard-module-top"><span className="dashboard-module-icon"><Icon size={24} strokeWidth={1.8} /></span><span className="module-number">MÓDULO {number}</span></div>
                <h3>{title}</h3>
                <p>{description}</p>
                <span className="dashboard-module-action">{action}<ArrowRight size={17} /></span>
              </Link>
            ))}
            {user.role === "ADMINISTRADOR" && (
              <Link href="/dashboard/usuarios" className="module-card module-card-active dashboard-module-card dashboard-module-slate">
                <div className="dashboard-module-top"><span className="dashboard-module-icon"><UserRoundCog size={24} strokeWidth={1.8} /></span><span className="module-number">ADMINISTRACIÓN</span></div>
                <h3>Usuarios y accesos</h3><p>Crea cuentas, administra permisos y controla el acceso a la plataforma.</p><span className="dashboard-module-action">Administrar usuarios<ArrowRight size={17} /></span>
              </Link>
            )}
          </div>
        </section>

        <section className="dashboard-system-status">
          <div className="dashboard-status-icon"><ShieldCheck size={23} /></div>
          <div className="dashboard-status-copy"><span className="eyebrow">ESTADO DE LA PLATAFORMA</span><h2>Tu entorno académico está listo</h2><p>Los indicadores se consultan desde la base de datos. Usa los accesos directos para gestionar los registros según tus permisos.</p></div>
          <div className="dashboard-status-pill"><span /> Sistema activo</div>
        </section>
        <footer className="dashboard-footer"><span>IE 5170 DIGITAL</span><span>I.E. N.° 5170 “Perú - Italia” · Gestión académica</span></footer>
      </div>
    </main>
  );
}

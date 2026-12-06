import Link from "next/link";

type IconName =
  | "arrow"
  | "book"
  | "calendar"
  | "check"
  | "graduation"
  | "mail"
  | "menu"
  | "shield";

function Icon({
  name,
  size = 18,
}: {
  name: IconName;
  size?: number;
}) {
  const symbols: Record<IconName, string> = {
    arrow: "→",
    book: "▣",
    calendar: "□",
    check: "✓",
    graduation: "◇",
    mail: "✉",
    menu: "☰",
    shield: "⬟",
  };

  return (
    <span
      className={`icon icon-${name}`}
      style={{ fontSize: size * 0.9 }}
      aria-hidden="true"
    >
      {symbols[name]}
    </span>
  );
}

const ArrowRight = (props: { size?: number }) => (
  <Icon name="arrow" {...props} />
);

const BookOpenCheck = (props: { size?: number }) => (
  <Icon name="book" {...props} />
);

const CalendarCheck = (props: { size?: number }) => (
  <Icon name="calendar" {...props} />
);

const CheckCircle2 = (props: { size?: number }) => (
  <Icon name="check" {...props} />
);

const GraduationCap = (props: { size?: number }) => (
  <Icon name="graduation" {...props} />
);

const Mail = (props: { size?: number }) => (
  <Icon name="mail" {...props} />
);

const Menu = (props: { size?: number }) => (
  <Icon name="menu" {...props} />
);

const ShieldCheck = (props: { size?: number }) => (
  <Icon name="shield" {...props} />
);

const services = [
  {
    icon: CalendarCheck,
    title: "Matrícula en línea",
    text: "Registra y valida la matrícula de tu estudiante sin colas, desde cualquier dispositivo.",
  },
  {
    icon: BookOpenCheck,
    title: "Calificaciones digitales",
    text: "Docentes cargan notas directamente y las familias consultan avances en tiempo real.",
  },
  {
    icon: GraduationCap,
    title: "Libretas al instante",
    text: "Descarga la libreta de información académica cuando la necesites.",
  },
  {
    icon: Mail,
    title: "Comunidad conectada",
    text: "Recibe comunicados y avisos institucionales directamente en tu correo.",
  },
];

const audiences = [
  [
    "Para apoderados",
    "Matrícula sencilla, consulta de notas y libretas sin salir de casa.",
  ],
  [
    "Para docentes",
    "Carga digital de notas, seguimiento pedagógico y menos doble digitación.",
  ],
  [
    "Para administración",
    "Información centralizada para una gestión ágil, transparente y moderna.",
  ],
];

export default function Home() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="container nav-row">
          <a href="/" className="brand-mark">
            <span className="brand-icon">
              <GraduationCap size={22} />
            </span>

            <span>
              <b>IE 5170</b>
              <small>Perú · Italia</small>
            </span>
          </a>

          <nav className="desktop-nav" aria-label="Navegación principal">
            <a href="#servicios">Servicios</a>
            <a href="#comunidad">Comunidad</a>
            <a href="#institucion">Institución</a>
          </nav>

          <div className="nav-actions">
            <Link className="text-link" href="/login">
              Ingresar
            </Link>

            <Link className="btn btn-primary" href="/login">
              Acceder al portal <ArrowRight size={16} />
            </Link>
          </div>

          <button className="mobile-menu" aria-label="Abrir menú">
            <Menu size={22} />
          </button>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="container hero-layout">
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                Plataforma oficial de la I.E. N.° 5170
              </div>

              <h1>
                La educación de nuestra comunidad,{" "}
                <em>más conectada.</em>
              </h1>

              <p className="hero-text">
                IE 5170 Digital reúne matrícula, calificaciones, libretas y
                comunicación en un solo espacio, simple y seguro.
              </p>

              <div className="hero-actions">
                <Link
                  className="btn btn-primary btn-large"
                  href="/login"
                >
                  Ingresar al portal <ArrowRight size={18} />
                </Link>

                <a
                  className="btn btn-ghost btn-large"
                  href="#servicios"
                >
                  Conoce la plataforma
                </a>
              </div>

              <div className="trust-row">
                <div className="avatar-stack">
                  <span>AP</span>
                  <span>MG</span>
                  <span>JL</span>
                </div>

                <span>
                  Una comunidad educativa más organizada
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="glow" />

              <div className="dashboard-preview">
                <div className="preview-top">
                  <div>
                    <span className="preview-kicker">
                      Panel de apoderado
                    </span>

                    <strong>Buenos días, familia</strong>
                  </div>

                  <div className="preview-avatar">FP</div>
                </div>

                <div className="progress-card">
                  <div className="progress-label">
                    <span>Progreso académico</span>
                    <b>86%</b>
                  </div>

                  <div className="progress-track">
                    <span />
                  </div>

                  <small>
                    Tu estudiante mantiene un buen avance este bimestre
                  </small>
                </div>

                <div className="preview-grid">
                  <div className="mini-card">
                    <CalendarCheck size={19} />
                    <b>Matrícula</b>
                    <span className="status-pill">Validada</span>
                  </div>

                  <div className="mini-card">
                    <BookOpenCheck size={19} />
                    <b>Calificaciones</b>

                    <span>
                      Ver detalle <ArrowRight size={12} />
                    </span>
                  </div>
                </div>

                <div className="notice-card">
                  <span className="notice-icon">
                    <Mail size={16} />
                  </span>

                  <div>
                    <b>Nuevo comunicado</b>
                    <small>Reunión de padres · Hoy</small>
                  </div>

                  <ArrowRight size={16} />
                </div>
              </div>

              <div className="floating-note">
                <CheckCircle2 size={17} />

                <span>
                  <b>Todo en orden</b>
                  <small>Información actualizada</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="stats-strip">
          <div className="container stats-row">
            <div>
              <strong>01</strong>
              <span>
                Portal único para
                <br />
                toda la comunidad
              </span>
            </div>

            <div>
              <strong>24/7</strong>
              <span>
                Acceso a tu información
                <br />
                cuando la necesites
              </span>
            </div>

            <div>
              <ShieldCheck size={25} />
              <span>
                Información protegida
                <br />
                y centralizada
              </span>
            </div>

            <div className="stats-cta">
              <span>¿Necesitas ayuda?</span>

              <a href="mailto:secretaria@ie5170.edu.pe">
                Escríbenos <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </section>

        <section className="section" id="servicios">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  Todo lo que necesitas
                </span>

                <h2>
                  Una gestión académica
                  <br />
                  <em>hecha para tu comunidad.</em>
                </h2>
              </div>

              <p>
                Herramientas pensadas para facilitar el día a día de
                apoderados, estudiantes, docentes y personal administrativo.
              </p>
            </div>

            <div className="service-grid">
              {services.map(
                ({ icon: IconComponent, title, text }) => (
                  <article className="service-card" key={title}>
                    <span className="service-icon">
                      <IconComponent size={22} />
                    </span>

                    <h3>{title}</h3>

                    <p>{text}</p>

                    <Link href="/login">
                      Conocer más <ArrowRight size={15} />
                    </Link>
                  </article>
                )
              )}
            </div>
          </div>
        </section>

        <section className="community-section" id="comunidad">
          <div className="container community-layout">
            <div>
              <span className="eyebrow light">
                Una plataforma para todos
              </span>

              <h2>
                Más cerca de las familias,
                <br />
                <em>más fuerza para enseñar.</em>
              </h2>

              <p>
                La tecnología nos ayuda a construir una escuela más
                participativa, transparente y preparada para el futuro.
              </p>

              <Link className="btn btn-light" href="/login">
                Explorar mi portal <ArrowRight size={16} />
              </Link>
            </div>

            <div className="audience-list">
              {audiences.map(([title, text], index) => (
                <div className="audience-item" key={title}>
                  <span>0{index + 1}</span>

                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="model-section" id="institucion">
          <div className="container">
            <div className="section-heading compact">
              <div>
                <span className="eyebrow">
                  Nuestra red educativa
                </span>

                <h2>
                  Construimos juntos
                  <br />
                  <em>una mejor escuela.</em>
                </h2>
              </div>

              <p>
                IE 5170 Digital articula a la UGEL 04, MINEDU, APAFA y
                proveedores tecnológicos para sostener una educación de
                calidad.
              </p>
            </div>

            <div className="model-grid">
              <div>
                <span className="model-label">
                  Socios clave
                </span>

                <p>
                  UGEL 04 · MINEDU · APAFA · Proveedores de Hosting /
                  Cloud
                </p>
              </div>

              <div>
                <span className="model-label">Canales</span>

                <p>
                  Portal web institucional · Email · Redes sociales
                  (Facebook)
                </p>
              </div>

              <div>
                <span className="model-label">
                  Recursos clave
                </span>

                <p>
                  Plataforma web · Base de datos centralizada · Personal
                  administrativo y docente
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-row">
          <div className="brand-mark footer-brand">
            <span className="brand-icon">
              <GraduationCap size={19} />
            </span>

            <span>
              <b>IE 5170 DIGITAL</b>
              <small>I.E. N.° 5170 “Perú - Italia”</small>
            </span>
          </div>

          <span>Gestión académica con propósito.</span>

          <span>Puente Piedra · Zapallal, Lima</span>
        </div>
      </footer>
    </div>
  );
}
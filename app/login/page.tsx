"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/auth/login", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({email,password}) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo iniciar sesión.");
      window.location.href = "/dashboard";
    } catch (err) { setError(err instanceof Error ? err.message : "Error de conexión."); }
    finally { setLoading(false); }
  }

  return <main className="login-page">
    <section className="login-info"><Link href="/" className="brand" style={{color:"white"}}>IE 5170 DIGITAL<small style={{color:"#dce6f1"}}>I.E. N.° 5170 “Perú - Italia”</small></Link><h1>Sistema de Gestión Académica</h1><p className="lead" style={{color:"#dce6f1"}}>Accede a la plataforma para gestionar estudiantes, matrículas, notas y reportes.</p></section>
    <section className="login-form-wrap"><form className="login-form" onSubmit={handleSubmit}><h2>Iniciar sesión</h2><p style={{color:"#667085"}}>Ingresa tus credenciales institucionales.</p>
      {error && <div className="form-error">{error}</div>}
      <div className="field"><label htmlFor="email">Correo electrónico</label><input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username" /></div>
      <div className="field"><label htmlFor="password">Contraseña</label><input id="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password" /></div>
      <div className="password-forgot-row"><Link href="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link></div>
      <button className="btn btn-primary" style={{width:"100%",marginTop:8}} disabled={loading}>{loading ? "Ingresando..." : "Iniciar sesión"}</button>
      <p style={{fontSize:12,color:"#667085",marginTop:18}}>El acceso se valida contra PostgreSQL y la contraseña se protege con bcrypt.</p>
    </form></section>
  </main>;
}

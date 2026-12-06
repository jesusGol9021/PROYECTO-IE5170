"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, ShieldAlert, PlusCircle, Activity } from "lucide-react";

type Risk = { id: number; title: string; process_name: string; description: string; probability: number; impact: number; risk_score: number; treatment: string; responsible: string; status: string; created_at: string };
const STATUSES = ["IDENTIFICADO", "EN_TRATAMIENTO", "ACEPTADO", "CERRADO"];
function level(score: number) { return score >= 17 ? "Crítico" : score >= 10 ? "Alto" : score >= 5 ? "Medio" : "Bajo"; }
function levelClass(score: number) { return score >= 17 ? "iso-level-critical" : score >= 10 ? "iso-level-high" : score >= 5 ? "iso-level-medium" : "iso-level-low"; }

export default function RiesgosPage() {
  const [risks, setRisks] = useState<Risk[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ title: "", process_name: "Gestión académica", description: "", probability: "3", impact: "3", treatment: "", responsible: "" });

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const r = await fetch("/api/riesgos", { cache: "no-store" }); const j = await r.json(); if (!r.ok) throw new Error(j.error || "No se pudieron cargar los riesgos."); setRisks(j.risks ?? []); setCanManage(Boolean(j.canManage)); }
    catch (e) { setError(e instanceof Error ? e.message : "Error al cargar los riesgos."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setSuccess(""); setSaving(true);
    try { const r = await fetch("/api/riesgos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, probability: Number(form.probability), impact: Number(form.impact) }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || "No se pudo guardar el riesgo."); setSuccess("Riesgo registrado correctamente."); setForm({ title: "", process_name: "Gestión académica", description: "", probability: "3", impact: "3", treatment: "", responsible: "" }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Error al guardar el riesgo."); }
    finally { setSaving(false); }
  }
  async function updateStatus(id: number, status: string) {
    setError(""); setSuccess(""); setBusyId(id);
    try { const r = await fetch(`/api/riesgos/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || "No se pudo actualizar el estado."); setSuccess(`El riesgo #${id} se actualizó a ${status.replaceAll("_", " ")}.`); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Error al actualizar el riesgo."); }
    finally { setBusyId(null); }
  }
  const high = risks.filter(r => r.risk_score >= 10 && r.status !== "CERRADO").length;
  const active = risks.filter(r => r.status === "EN_TRATAMIENTO").length;

  return <main className="dashboard iso-page"><header className="topbar"><div className="container topbar-inner"><Link href="/dashboard" className="brand">IE 5170 DIGITAL<small>Gestión de riesgos y continuidad</small></Link><Link href="/dashboard" className="btn btn-ghost"><ArrowLeft size={16}/> Volver al dashboard</Link></div></header>
    <div className="container iso-main"><div className="iso-breadcrumb"><Link href="/dashboard">Panel institucional</Link><span>/</span><strong>Gestión de riesgos</strong></div>
      <section className="iso-hero"><div><span className="eyebrow"><span className="eyebrow-dot"/> ISO 31000:2018 · GESTIÓN DEL RIESGO</span><h1>Registro de riesgos institucionales</h1><p>Identifica, analiza, prioriza y da seguimiento a riesgos que pueden afectar los procesos de la institución educativa.</p><div className="iso-note">Herramienta de apoyo basada en las orientaciones de ISO 31000; no representa certificación de conformidad.</div></div><div className="iso-hero-icon"><ShieldAlert size={38}/></div></section>
      <section className="iso-stats"><article><span>Total de riesgos</span><strong>{risks.length}</strong><small>Registros identificados</small></article><article><span>Riesgos prioritarios</span><strong>{high}</strong><small>Valoración igual o mayor a 10</small></article><article><span>En tratamiento</span><strong>{active}</strong><small>Con acciones en seguimiento</small></article></section>
      {error && <div className="iso-alert iso-alert-error" role="alert">{error}</div>}{success && <div className="iso-alert iso-alert-success" role="status">{success}</div>}
      <div className="iso-layout">{canManage && <section className="iso-card"><div className="iso-card-heading"><span className="iso-card-icon"><PlusCircle size={21}/></span><div><span className="eyebrow">Nuevo registro</span><h2>Identificar un riesgo</h2></div></div><form className="iso-form" onSubmit={submit}>
        <label>Nombre del riesgo *<input required maxLength={180} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Ej. Indisponibilidad del sistema de notas"/></label>
        <label>Proceso afectado *<select value={form.process_name} onChange={e=>setForm({...form,process_name:e.target.value})}><option>Gestión académica</option><option>Matrícula</option><option>Registro de notas</option><option>Gestión de usuarios</option><option>Infraestructura tecnológica</option><option>Protección de datos</option><option>Comunicación institucional</option><option>Otro</option></select></label>
        <label>Descripción *<textarea required value={form.description} onChange={e=>setForm({...form,description:e.target.value})} rows={3} placeholder="¿Qué podría ocurrir y qué lo provocaría?"/></label>
        <div className="iso-form-row"><label>Probabilidad (1–5) *<select value={form.probability} onChange={e=>setForm({...form,probability:e.target.value})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} — {['Muy baja','Baja','Media','Alta','Muy alta'][n-1]}</option>)}</select></label><label>Impacto (1–5) *<select value={form.impact} onChange={e=>setForm({...form,impact:e.target.value})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} — {['Insignificante','Menor','Moderado','Mayor','Severo'][n-1]}</option>)}</select></label></div>
        <div className="iso-score-preview">Puntuación inicial: <strong>{Number(form.probability)*Number(form.impact)} / 25</strong> <span className={levelClass(Number(form.probability)*Number(form.impact))}>{level(Number(form.probability)*Number(form.impact))}</span></div>
        <label>Tratamiento o medida de control *<textarea required value={form.treatment} onChange={e=>setForm({...form,treatment:e.target.value})} rows={3} placeholder="Acción preventiva, mitigación, transferencia o aceptación justificada"/></label>
        <label>Responsable *<input required maxLength={150} value={form.responsible} onChange={e=>setForm({...form,responsible:e.target.value})} placeholder="Cargo o responsable asignado"/></label>
        <button className="btn btn-primary iso-submit" disabled={saving} type="submit">{saving ? "Guardando..." : "Registrar riesgo"}</button>
      </form></section>}
      <section className="iso-card iso-list-card"><div className="iso-list-heading"><div><span className="eyebrow">Registro institucional</span><h2>Riesgos identificados</h2><p>La puntuación se calcula como probabilidad × impacto.</p></div><button className="btn btn-ghost" onClick={()=>void load()} type="button"><RefreshCw size={15}/> Actualizar</button></div>
        {loading ? <p className="iso-empty">Cargando riesgos…</p> : risks.length===0 ? <div className="iso-empty"><Activity size={24}/><strong>Aún no hay riesgos registrados</strong><span>Registra el primero usando el formulario para comenzar el seguimiento.</span></div> : <div className="iso-table-wrap"><table className="iso-table"><thead><tr><th>Riesgo / proceso</th><th>P × I</th><th>Nivel</th><th>Responsable</th><th>Estado</th>{canManage&&<th>Actualizar</th>}</tr></thead><tbody>{risks.map(r=><tr key={r.id}><td><strong>{r.title}</strong><small>{r.process_name}</small><p>{r.description}</p><small><b>Tratamiento:</b> {r.treatment}</small></td><td>{r.probability} × {r.impact}<strong>{r.risk_score}/25</strong></td><td><span className={`iso-level ${levelClass(r.risk_score)}`}>{level(r.risk_score)}</span></td><td>{r.responsible}</td><td><span className="iso-status">{r.status.replaceAll("_"," ")}</span></td>{canManage&&<td><select aria-label={`Estado del riesgo ${r.id}`} value={r.status} disabled={busyId===r.id} onChange={e=>void updateStatus(r.id,e.target.value)}>{STATUSES.map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select></td>}</tr>)}</tbody></table></div>}
        <div className="iso-footnote">Criterio orientativo de priorización: 1–4 bajo, 5–9 medio, 10–16 alto y 17–25 crítico. La institución debe adaptar estos criterios a su contexto y aprobarlos internamente.</div>
      </section></div>
    </div></main>;
}

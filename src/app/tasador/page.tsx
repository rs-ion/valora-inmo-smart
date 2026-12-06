"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  Sparkles,
  Users,
} from "lucide-react";
import { getUtmParams, trackEvent } from "@/lib/analytics";
import { formatClp, formatUf } from "@/lib/finance";
import { COMUNAS_CHILE } from "@/lib/seed-data";
import type {
  PropertyCondition,
  PropertyType,
  ValuationResult,
} from "@/lib/types";

type WizardStep = 1 | 2 | 3 | 4;

const CONDITIONS: PropertyCondition[] = [
  "Nuevo / Remodelado",
  "Muy Bueno",
  "Bueno",
  "A Remodelar",
];

export default function TasadorPage() {
  const [step, setStep] = useState<WizardStep>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Paso 1
  const [comuna, setComuna] = useState<string>("Providencia");
  const [sector, setSector] = useState<string>("Barrio Italia");
  const [tipoPropiedad, setTipoPropiedad] =
    useState<PropertyType>("Departamento");

  // Paso 2
  const [m2, setM2] = useState<number>(65);
  const [dormitorios, setDormitorios] = useState<number>(2);
  const [banos, setBanos] = useState<number>(2);
  const [estacionamientos, setEstacionamientos] = useState<number>(1);
  const [estado, setEstado] = useState<PropertyCondition>("Muy Bueno");

  // Teaser + Gate + Reporte completo
  const [valuation, setValuation] = useState<ValuationResult | null>(null);
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [reporteIa, setReporteIa] = useState<string | null>(null);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [poolPublished, setPoolPublished] = useState(false);
  const [publishingPool, setPublishingPool] = useState(false);

  useEffect(() => {
    trackEvent("step_1_location", {
      comuna: "Providencia",
      tipoPropiedad: "Departamento",
    });
  }, []);

  async function handleGoToStep2() {
    if (!comuna.trim()) {
      setError("Selecciona una comuna.");
      return;
    }
    setError(null);
    trackEvent("step_2_sqm_condition", { comuna, sector, tipoPropiedad });
    setStep(2);
  }

  async function handleCalculateTeaser() {
    if (!Number.isFinite(m2) || m2 < 15) {
      setError("Ingresa una superficie válida en m² (mínimo 15 m²).");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/agents/asesor-tasacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "teaser",
          comuna,
          sector,
          tipoPropiedad,
          m2,
          dormitorios,
          banos,
          estacionamientos,
          estado,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Error calculando tasación");
      }
      setValuation(data.valuation);
      setStep(3);
      trackEvent("teaser_viewed", {
        comuna,
        sector,
        m2,
        valor_estimado_uf: data.valuation?.valorEstimadoUf,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }

  async function handleUnlockFullReport(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const utms = getUtmParams();
      const res = await fetch("/api/agents/asesor-tasacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "full_report",
          comuna,
          sector,
          tipoPropiedad,
          m2,
          dormitorios,
          banos,
          estacionamientos,
          estado,
          nombre,
          email,
          telefono,
          ...utms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No pudimos generar el reporte");
      }
      setValuation(data.valuation);
      setReporteIa(data.reporteIa);
      setLeadId(data.leadId ?? null);
      setModelUsed(data.modelUsed ?? null);
      setStep(4);
      trackEvent("contact_submitted", {
        comuna,
        sector,
        valor_estimado_uf: data.valuation?.valorEstimadoUf,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error enviando datos");
    } finally {
      setLoading(false);
    }
  }

  async function handlePublishPool() {
    setPublishingPool(true);
    setError(null);
    try {
      const res = await fetch("/api/pool/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId,
          comuna,
          sector,
          valorEstimadoUf: valuation?.valorEstimadoUf,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "No se pudo publicar en el pool");
      }
      setPoolPublished(true);
      trackEvent("pool_opt_in", {
        comuna,
        sector,
        valor_estimado_uf: valuation?.valorEstimadoUf,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error publicando");
    } finally {
      setPublishingPool(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0D9488]">
          <Sparkles className="h-3.5 w-3.5" />
          Agente asesor_tasacion · Gratis y sin exclusividad
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
          Tasador automático en UF y CLP
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Calcula el valor real de tu propiedad hoy con comparables del sector y
          demanda activa verificada.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="mb-6 grid grid-cols-4 gap-2">
        {[
          { num: 1, label: "Ubicación" },
          { num: 2, label: "Superficie" },
          { num: 3, label: "Teaser UF" },
          { num: 4, label: "Reporte IA" },
        ].map((item) => (
          <div key={item.num} className="space-y-1.5">
            <div
              className={`h-2 rounded-full transition-colors ${
                step >= item.num ? "bg-[#0D9488]" : "bg-slate-200"
              }`}
            />
            <p
              className={`text-[11px] font-semibold ${
                step >= item.num ? "text-[#0F172A]" : "text-slate-400"
              }`}
            >
              {item.num}. {item.label}
            </p>
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Paso 1: Ubicación */}
      {step === 1 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#0F172A]">
            <Building2 className="h-5 w-5 text-[#0D9488]" />
            Paso 1: ¿Dónde está ubicada tu propiedad?
          </h2>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Tipo de propiedad
              </label>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(["Departamento", "Casa"] as PropertyType[]).map((tipo) => (
                  <button
                    key={tipo}
                    type="button"
                    onClick={() => setTipoPropiedad(tipo)}
                    className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      tipoPropiedad === tipo
                        ? "border-[#0D9488] bg-teal-50 text-[#0F172A]"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {tipo}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Comuna
              </label>
              <select
                value={comuna}
                onChange={(e) => setComuna(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
              >
                {COMUNAS_CHILE.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Sector o referencia (ej. Metro, barrio, calle principal)
              </label>
              <input
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="Ej. Plaza Ñuñoa, Barrio Italia, El Golf..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoToStep2}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Continuar a superficie y estado
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Paso 2: Metros cuadrados y estado */}
      {step === 2 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#0F172A]">
            Paso 2: Características y estado de conservación
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Superficie útil (m²)
              </label>
              <input
                type="number"
                min={15}
                max={2000}
                value={m2}
                onChange={(e) => setM2(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Estado de conservación
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as PropertyCondition)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0D9488] focus:outline-none"
              >
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Dormitorios
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={dormitorios}
                onChange={(e) => setDormitorios(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  Baños
                </label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={banos}
                  onChange={(e) => setBanos(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#0D9488] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  Estacionam.
                </label>
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={estacionamientos}
                  onChange={(e) => setEstacionamientos(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#0D9488] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleCalculateTeaser}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#D97706] px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Consultando UF y comparables...
                </>
              ) : (
                <>
                  Ver estimación gratis en UF/CLP
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Paso 3: Pantalla Teaser + Gate de Contacto */}
      {step === 3 && valuation && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-teal-500/30 bg-[#0F172A] p-6 text-white shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-200">
                Teaser de Valorización · {comuna} ({sector})
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                UF {valuation.uf.fecha}: {formatClp(valuation.uf.valor)}
              </span>
            </div>

            <div className="mt-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">
                Rango estimado de mercado hoy
              </p>
              <p className="mt-1 text-3xl font-extrabold text-white sm:text-4xl tabular-nums">
                {formatUf(valuation.valorMinUf)} – {formatUf(valuation.valorMaxUf)}
              </p>
              <p className="mt-1 text-sm text-teal-300 tabular-nums">
                Valor central: {formatUf(valuation.valorEstimadoUf)} (≈{" "}
                {formatClp(valuation.valorEstimadoClp)})
              </p>
            </div>

            {/* Demanda diferenciada según Semana 1 */}
            <div className="mt-6 grid gap-3 rounded-xl border border-slate-700 bg-slate-900/80 p-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <BadgeCheck className="h-5 w-5 shrink-0 text-[#2DD4BF]" />
                <div>
                  <p className="text-sm font-bold text-white tabular-nums">
                    {valuation.demandaActiva.compradoresCalificados} compradores
                  </p>
                  <p className="text-xs text-slate-400">
                    con capacidad financiera estimada en {comuna}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 shrink-0 text-[#F59E0B]" />
                <div>
                  <p className="text-sm font-bold text-white tabular-nums">
                    {valuation.demandaActiva.usuariosExplorando} usuarios
                  </p>
                  <p className="text-xs text-slate-400">
                    explorando propiedades similares
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Gate de Contacto */}
          <form
            onSubmit={handleUnlockFullReport}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Desbloquea tu reporte completo con el Agente Tasador IA
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Recibirás el desglose de UF/m², comparables del sector y la
                  opción de publicar en el Pool C2C sin mandato de exclusividad
                  ni spam.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-slate-700">
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Carolina Muñoz"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0D9488] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@correo.cl"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0D9488] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  WhatsApp (opcional)
                </label>
                <input
                  type="tel"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="+56 9 1234 5678"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0D9488] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generando informe con asesor_tasacion...
                </>
              ) : (
                <>
                  Ver reporte completo gratis
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Paso 4: Reporte Completo + Publicar en Pool */}
      {step === 4 && valuation && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0D9488]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Reporte completo · {modelUsed}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                UF {valuation.uf.fecha}: {formatClp(valuation.uf.valor)}
              </span>
            </div>

            <div className="mt-4 grid gap-4 rounded-xl bg-[#0F172A] p-5 text-white sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-400">Valor estimado</p>
                <p className="text-2xl font-extrabold tabular-nums">
                  {formatUf(valuation.valorEstimadoUf)}
                </p>
                <p className="text-xs text-teal-300 tabular-nums">
                  {formatClp(valuation.valorEstimadoClp)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Rango comparables</p>
                <p className="text-base font-bold tabular-nums">
                  {formatUf(valuation.valorMinUf)} – {formatUf(valuation.valorMaxUf)}
                </p>
                <p className="text-xs text-slate-400 tabular-nums">
                  {valuation.ufM2Estimado} UF/m² aplicada
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Demanda en {comuna}</p>
                <p className="text-base font-bold text-[#F59E0B] tabular-nums">
                  {valuation.demandaActiva.compradoresCalificados} calificados
                </p>
                <p className="text-xs text-slate-400 tabular-nums">
                  +{valuation.demandaActiva.usuariosExplorando} explorando
                </p>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Análisis del Agente asesor_tasacion
              </h3>
              <div className="mt-2 whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                {reporteIa}
              </div>
            </div>

            <div className="mt-5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Comparables de referencia utilizados
              </h3>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3">Sector</th>
                      <th className="py-2 pr-3">m²</th>
                      <th className="py-2 pr-3">Estado</th>
                      <th className="py-2 pr-3">UF/m²</th>
                      <th className="py-2">Valor UF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {valuation.comparablesUsados.map((cmp) => (
                      <tr key={cmp.id} className="border-b border-slate-100">
                        <td className="py-2 pr-3 font-medium text-[#0F172A]">
                          {cmp.comuna} · {cmp.sector}
                        </td>
                        <td className="py-2 pr-3 tabular-nums">{cmp.m2}</td>
                        <td className="py-2 pr-3">{cmp.estado}</td>
                        <td className="py-2 pr-3 tabular-nums">{cmp.uf_m2}</td>
                        <td className="py-2 font-semibold tabular-nums">
                          {formatUf(cmp.valor_uf)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* CTA Pool C2C */}
          <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-6">
            <h3 className="text-lg font-bold text-[#0F172A]">
              ¿Quieres recibir interés de compradores calificados sin exclusividad?
            </h3>
            <p className="mt-1 text-sm text-slate-700">
              Publica tu propiedad en el Pool C2C de Valora Inmo Smart. No
              firmas mandato exclusivo ni pagas costos fijos; solo comisión de
              2% + IVA si concretamos un cierre con un comprador verificado.
            </p>

            {poolPublished ? (
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-5 w-5" />
                Propiedad enviada al Pool C2C. Nuestro equipo la revisará pronto.
              </div>
            ) : (
              <button
                type="button"
                disabled={publishingPool}
                onClick={handlePublishPool}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-60"
              >
                {publishingPool ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Publicando en el Pool...
                  </>
                ) : (
                  <>
                    Publicar en el Pool (sin exclusividad)
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

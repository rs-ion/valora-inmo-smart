"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Calculator,
  CheckCircle2,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { getUtmParams, trackEvent } from "@/lib/analytics";
import { formatClp, formatUf } from "@/lib/finance";
import { BANCOS_CHILE, COMUNAS_CHILE } from "@/lib/seed-data";
import type { BuyerCapacitySummary, PropertyMatchCandidate } from "@/lib/types";

export default function CompradoresPage() {
  const [comuna, setComuna] = useState<string>("Todas");
  const [m2Min, setM2Min] = useState<number>(50);
  const [rentaLiquidaClp, setRentaLiquidaClp] = useState<number>(3200000);
  const [pieUf, setPieUf] = useState<number>(1100);
  const [banco, setBanco] = useState<string>(BANCOS_CHILE[0]);
  const [tasa, setTasa] = useState<number>(4.0);
  const [plazoAnos, setPlazoAnos] = useState<number>(25);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capacity, setCapacity] = useState<BuyerCapacitySummary | null>(null);
  const [matches, setMatches] = useState<PropertyMatchCandidate[]>([]);
  const [resumenIa, setResumenIa] = useState<string | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);

  // Modal "Manifestar interés"
  const [selectedProperty, setSelectedProperty] =
    useState<PropertyMatchCandidate | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [conPreaprobacion, setConPreaprobacion] = useState(false);
  const [submittingMatch, setSubmittingMatch] = useState(false);
  const [matchedIds, setMatchedIds] = useState<Record<string, boolean>>({});

  async function runSimulation(selectedRate = tasa) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/agents/analista-mercado", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "buyer_simulation",
          comuna,
          m2Min,
          rentaLiquidaClp,
          pieUf,
          tasa: selectedRate,
          plazoAnos,
          banco,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error calculando capacidad");

      setCapacity(data.capacity);
      setMatches(data.matches ?? []);
      setResumenIa(data.resumenIa ?? null);
      setModelUsed(data.modelUsed ?? null);

      trackEvent("buyer_capacity_calculated", {
        comuna,
        tasa: selectedRate,
        pie_uf: pieUf,
        capacidad_compra_uf:
          data.capacity?.escenarioSeleccionado?.capacidadCompraUf,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/agents/analista-mercado", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "buyer_simulation",
        comuna: "Todas",
        m2Min: 50,
        rentaLiquidaClp: 3200000,
        pieUf: 1100,
        tasa: 4.0,
        plazoAnos: 25,
        banco: BANCOS_CHILE[0],
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setCapacity(data.capacity);
        setMatches(data.matches ?? []);
        setResumenIa(data.resumenIa ?? null);
        setModelUsed(data.modelUsed ?? null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmitInterest(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProperty || !capacity) return;

    setSubmittingMatch(true);
    setError(null);
    try {
      const utms = getUtmParams();
      const res = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propiedadId: selectedProperty.id,
          propiedadComuna: selectedProperty.comuna,
          propiedadSector: selectedProperty.sector,
          propiedadValorUf: selectedProperty.valor_estimado_uf,
          compatibilidadPct: selectedProperty.compatibilidadPct,
          nombre: buyerName,
          email: buyerEmail,
          telefono: buyerPhone,
          comunaObjetivo:
            comuna === "Todas" ? selectedProperty.comuna : comuna,
          m2Min,
          rentaLiquidaClp,
          pieUf,
          banco,
          tasa,
          plazoAnos,
          capacidadCompraUf: capacity.escenarioSeleccionado.capacidadCompraUf,
          conPreaprobacion,
          ...utms,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No pudimos enviar tu interés");

      setMatchedIds((prev) => ({ ...prev, [selectedProperty.id]: true }));
      trackEvent("buyer_interest_submitted", {
        propiedad_id: selectedProperty.id,
        comuna: selectedProperty.comuna,
        valor_uf: selectedProperty.valor_estimado_uf,
        capacidad_compra_uf: capacity.escenarioSeleccionado.capacidadCompraUf,
      });
      setSelectedProperty(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al enviar");
    } finally {
      setSubmittingMatch(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0D9488]">
          <Sparkles className="h-3.5 w-3.5" />
          Agente analista_mercado · 3 escenarios de tasa
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
          No busques propiedades que no puedes financiar
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Calculamos tu capacidad real con dividendo máximo al 25% de tu renta
          líquida en escenarios de tasa 3,5%, 4,0% y 4,5%, y cruzamos al
          instante con el Pool C2C.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Formulario Simulador */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4 lg:self-start">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
            <Calculator className="h-5 w-5 text-[#0D9488]" />
            Tus criterios financieros
          </h2>

          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Renta líquida mensual (CLP)
              </label>
              <input
                type="number"
                step={100000}
                min={800000}
                value={rentaLiquidaClp}
                onChange={(e) => setRentaLiquidaClp(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Pie disponible (UF)
              </label>
              <input
                type="number"
                step={50}
                min={100}
                value={pieUf}
                onChange={(e) => setPieUf(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Comuna objetivo
                </label>
                <select
                  value={comuna}
                  onChange={(e) => setComuna(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-[#0D9488] focus:outline-none"
                >
                  <option value="Todas">Todas</option>
                  {COMUNAS_CHILE.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  m² mínimos
                </label>
                <input
                  type="number"
                  min={20}
                  value={m2Min}
                  onChange={(e) => setM2Min(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#0D9488] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Banco de referencia
              </label>
              <select
                value={banco}
                onChange={(e) => setBanco(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0D9488] focus:outline-none"
              >
                {BANCOS_CHILE.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Plazo (años)
                </label>
                <select
                  value={plazoAnos}
                  onChange={(e) => setPlazoAnos(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0D9488] focus:outline-none"
                >
                  {[15, 20, 25, 30].map((y) => (
                    <option key={y} value={y}>
                      {y} años
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Tasa activa
                </label>
                <select
                  value={tasa}
                  onChange={(e) => setTasa(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0D9488] focus:outline-none"
                >
                  <option value={3.5}>3,5% (Favorable)</option>
                  <option value={4.0}>4,0% (Referencial)</option>
                  <option value={4.5}>4,5% (Conservador)</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void runSimulation(tasa)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Calculando escenarios...
                </>
              ) : (
                "Recalcular capacidad y matches"
              )}
            </button>
          </div>
        </div>

        {/* Resultados + Escenarios + Pool */}
        <div className="space-y-6 lg:col-span-8">
          {capacity && (
            <>
              {/* 3 Escenarios de Tasa */}
              <div className="grid gap-4 sm:grid-cols-3">
                {capacity.escenarios.map((esc) => {
                  const isActive = Math.abs(esc.tasa - tasa) < 0.05;
                  return (
                    <button
                      key={esc.tasa}
                      type="button"
                      onClick={() => {
                        setTasa(esc.tasa);
                        void runSimulation(esc.tasa);
                      }}
                      className={`rounded-2xl border p-4 text-left transition ${
                        isActive
                          ? "border-[#0D9488] bg-[#0F172A] text-white shadow-md"
                          : "border-slate-200 bg-white text-[#0F172A] hover:border-teal-400"
                      }`}
                    >
                      <p
                        className={`text-xs font-bold ${
                          isActive ? "text-[#2DD4BF]" : "text-[#0D9488]"
                        }`}
                      >
                        {esc.etiqueta}
                      </p>
                      <p className="mt-2 text-2xl font-extrabold tabular-nums">
                        {formatUf(esc.capacidadCompraUf)}
                      </p>
                      <p
                        className={`text-xs tabular-nums ${
                          isActive ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {formatClp(esc.capacidadCompraClp)}
                      </p>
                      <p
                        className={`mt-2 text-[11px] ${
                          isActive ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        Dividendo est.: {esc.dividendoMensualUf} UF/mes
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Resumen del Agente Analista */}
              {resumenIa && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      Diagnóstico del Agente analista_mercado
                    </h3>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {modelUsed}
                    </span>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {resumenIa}
                  </p>
                </div>
              )}
            </>
          )}

          {/* Listado Pool Compatible */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Propiedades del Pool C2C ordenadas por compatibilidad
              </h2>
              <span className="text-xs text-slate-500">
                {matches.filter((m) => m.calzaPresupuesto).length} dentro de tu
                capacidad
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {matches.map((prop) => {
                const isInterested = Boolean(matchedIds[prop.id]);
                return (
                  <div
                    key={prop.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-[#0F172A]">
                          <Building2 className="h-3.5 w-3.5 text-[#0D9488]" />
                          {prop.comuna}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                            prop.calzaPresupuesto
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {prop.compatibilidadPct}% match
                        </span>
                      </div>

                      <h3 className="mt-3 text-base font-bold text-[#0F172A]">
                        {prop.sector}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {prop.tipo_propiedad} · {prop.m2} m² · {prop.dormitorios}D{" "}
                        {prop.banos}B · {prop.estado}
                      </p>

                      <div className="mt-4 rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">
                          Valor tasado Pool
                        </p>
                        <p className="text-xl font-extrabold text-[#0F172A] tabular-nums">
                          {formatUf(prop.valor_estimado_uf)}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {prop.calzaPresupuesto
                            ? `Dentro de tu techo (+${formatUf(Math.max(0, prop.diferenciaUf))} de holgura)`
                            : `Sobre tu techo por ${formatUf(Math.abs(prop.diferenciaUf))}`}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      {isInterested ? (
                        <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Interés enviado a la corredora
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedProperty(prop)}
                          className="w-full rounded-xl bg-[#D97706] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600"
                        >
                          Manifestar interés
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Manifestar Interés */}
      {selectedProperty && capacity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase text-[#0D9488]">
                  Match C2C · {selectedProperty.comuna}
                </span>
                <h3 className="mt-1 text-lg font-bold text-[#0F172A]">
                  {selectedProperty.sector} ({formatUf(selectedProperty.valor_estimado_uf)})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitInterest} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Tu nombre
                </label>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Ej. Matías Rojas"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0D9488] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="matias@correo.cl"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0D9488] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Teléfono / WhatsApp
                </label>
                <input
                  type="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="+56 9 8765 4321"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0D9488] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={conPreaprobacion}
                  onChange={(e) => setConPreaprobacion(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0D9488]"
                />
                Ya cuento con preaprobación bancaria vigente
              </label>

              <button
                type="submit"
                disabled={submittingMatch}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {submittingMatch ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Registrando match...
                  </>
                ) : (
                  "Enviar interés y coordinar visita"
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

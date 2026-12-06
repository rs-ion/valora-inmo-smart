"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  LogOut,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { formatUf } from "@/lib/finance";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

interface OwnerRow {
  id: string;
  nombre: string;
  email: string;
  telefono: string | null;
  comuna: string;
  sector: string;
  m2: number;
  valor_estimado_uf: number;
  publicado_pool: boolean;
  aprobado_admin: boolean;
  created_at: string;
}

interface BuyerRow {
  id: string;
  nombre: string;
  email: string;
  comuna: string;
  pie_uf: number;
  banco: string;
  tasa: number;
  capacidad_compra_uf: number;
  created_at: string;
}

interface MatchRow {
  id: string;
  compatibilidad_pct: number;
  estado_match: string;
  created_at: string;
  propiedad?: { comuna: string; sector: string; valor_estimado_uf: number };
  comprador?: { nombre: string; email: string; capacidad_compra_uf: number };
}

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<"unconfigured" | "unauthorized" | null>(
    null
  );
  const [userEmail, setUserEmail] = useState<string>("");
  const [tab, setTab] = useState<"propietarios" | "compradores" | "matches">(
    "propietarios"
  );

  const [propietarios, setPropietarios] = useState<OwnerRow[]>([]);
  const [compradores, setCompradores] = useState<BuyerRow[]>([]);
  const [matches, setMatches] = useState<MatchRow[]>([]);

  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  async function loadOverview() {
    setLoading(true);
    setAuthError(null);
    const res = await fetch("/api/admin/overview");
    if (res.status === 503) {
      setAuthError("unconfigured");
      setLoading(false);
      return;
    }
    if (res.status === 401) {
      setAuthError("unauthorized");
      setLoading(false);
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setUserEmail(data.userEmail ?? "");
      setPropietarios(data.propietarios ?? []);
      setCompradores(data.compradores ?? []);
      setMatches(data.matches ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  async function toggleApproval(id: string, nextValue: boolean) {
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_pool_approval",
        id,
        aprobadoAdmin: nextValue,
      }),
    });
    if (res.ok) {
      setPropietarios((prev) =>
        prev.map((row) =>
          row.id === id
            ? { ...row, aprobado_admin: nextValue, publicado_pool: true }
            : row
        )
      );
    }
  }

  async function updateMatchStatus(id: string, estadoMatch: string) {
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_match_status",
        id,
        estadoMatch,
      }),
    });
    if (res.ok) {
      setMatches((prev) =>
        prev.map((m) => (m.id === id ? { ...m, estado_match: estadoMatch } : m))
      );
    }
  }

  async function handleRunAnalyst() {
    setLoadingAi(true);
    const res = await fetch("/api/agents/analista-mercado", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "admin_summary" }),
    });
    if (res.ok) {
      const data = await res.json();
      setAiSummary(data.resumenIa ?? null);
    }
    setLoadingAi(false);
  }

  async function handleLogout() {
    const supabase = createBrowserSupabaseClient();
    await supabase?.auth.signOut();
    router.push("/login");
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0D9488]" />
      </div>
    );
  }

  if (authError === "unconfigured") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6">
          <div className="flex items-center gap-2 text-amber-800">
            <ShieldAlert className="h-5 w-5" />
            <h1 className="text-lg font-bold">
              Falta conectar Supabase para activar /admin
            </h1>
          </div>
          <p className="mt-2 text-sm text-amber-900">
            El panel administrativo está protegido con Supabase Auth. Crea tu
            proyecto en Supabase, ejecuta <code>supabase/schema.sql</code> y
            agrega <code>NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en <code>.env.local</code>{" "}
            o en Vercel.
          </p>
        </div>
      </div>
    );
  }

  if (authError === "unauthorized") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-bold text-[#0F172A]">
            Sesión requerida para /admin
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Inicia sesión con tu cuenta de corredora en Supabase Auth.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    );
  }

  const totalInventarioPoolUf = propietarios
    .filter((p) => p.aprobado_admin)
    .reduce((acc, p) => acc + Number(p.valor_estimado_uf), 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">
            Panel Corredora · Valora Inmo Smart
          </h1>
          <p className="text-xs text-slate-500">Sesión: {userEmail}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loadingAi}
            onClick={handleRunAnalyst}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {loadingAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Resumen IA analista_mercado
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Salir
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Inventario aprobado Pool</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A] tabular-nums">
            {formatUf(totalInventarioPoolUf)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Propietarios captados</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A] tabular-nums">
            {propietarios.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Compradores calificados</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A] tabular-nums">
            {compradores.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Matches C2C</p>
          <p className="mt-1 text-2xl font-extrabold text-[#D97706] tabular-nums">
            {matches.length}
          </p>
        </div>
      </div>

      {aiSummary && (
        <div className="mt-5 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-slate-800">
          <p className="mb-1 text-xs font-bold uppercase text-[#0D9488]">
            Síntesis Ejecutiva analista_mercado
          </p>
          <p className="whitespace-pre-line">{aiSummary}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex gap-2 border-b border-slate-200 pb-2">
        {(["propietarios", "compradores", "matches"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize ${
              tab === t
                ? "bg-[#0F172A] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4">
        {tab === "propietarios" && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Propietario</th>
                <th className="py-2 pr-3">Ubicación</th>
                <th className="py-2 pr-3">m²</th>
                <th className="py-2 pr-3">Tasación</th>
                <th className="py-2 pr-3">Pool</th>
                <th className="py-2">Acción</th>
              </tr>
            </thead>
            <tbody>
              {propietarios.map((p) => (
                <tr key={p.id} className="border-b border-slate-100">
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-[#0F172A]">{p.nombre}</p>
                    <p className="text-slate-500">{p.email}</p>
                  </td>
                  <td className="py-2.5 pr-3">
                    {p.comuna} · {p.sector}
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums">{p.m2}</td>
                  <td className="py-2.5 pr-3 font-semibold tabular-nums">
                    {formatUf(p.valor_estimado_uf)}
                  </td>
                  <td className="py-2.5 pr-3">
                    {p.aprobado_admin ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Aprobada
                      </span>
                    ) : p.publicado_pool ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                        Pendiente aprobación
                      </span>
                    ) : (
                      <span className="text-slate-400">Solo tasación</span>
                    )}
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleApproval(p.id, !p.aprobado_admin)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 font-semibold hover:bg-slate-50"
                    >
                      {p.aprobado_admin ? "Pausar Pool" : "Aprobar Pool"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "compradores" && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Comprador</th>
                <th className="py-2 pr-3">Comuna</th>
                <th className="py-2 pr-3">Pie UF</th>
                <th className="py-2 pr-3">Banco / Tasa</th>
                <th className="py-2">Capacidad Compra</th>
              </tr>
            </thead>
            <tbody>
              {compradores.map((c) => (
                <tr key={c.id} className="border-b border-slate-100">
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-[#0F172A]">{c.nombre}</p>
                    <p className="text-slate-500">{c.email}</p>
                  </td>
                  <td className="py-2.5 pr-3">{c.comuna}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{formatUf(c.pie_uf)}</td>
                  <td className="py-2.5 pr-3">
                    {c.banco} ({c.tasa}%)
                  </td>
                  <td className="py-2.5 font-bold text-[#0D9488] tabular-nums">
                    {formatUf(c.capacidad_compra_uf)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "matches" && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Propiedad</th>
                <th className="py-2 pr-3">Comprador</th>
                <th className="py-2 pr-3">Compat.</th>
                <th className="py-2">Estado</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((m) => (
                <tr key={m.id} className="border-b border-slate-100">
                  <td className="py-2.5 pr-3">
                    {m.propiedad
                      ? `${m.propiedad.comuna} · ${m.propiedad.sector} (${formatUf(m.propiedad.valor_estimado_uf)})`
                      : "Propiedad Pool"}
                  </td>
                  <td className="py-2.5 pr-3">
                    {m.comprador
                      ? `${m.comprador.nombre} (${formatUf(m.comprador.capacidad_compra_uf)})`
                      : "Comprador"}
                  </td>
                  <td className="py-2.5 pr-3 font-bold tabular-nums">
                    {m.compatibilidad_pct}%
                  </td>
                  <td className="py-2.5">
                    <select
                      value={m.estado_match}
                      onChange={(e) => void updateMatchStatus(m.id, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value="nuevo">Nuevo</option>
                      <option value="contactado">Contactado</option>
                      <option value="visita_agendada">Visita agendada</option>
                      <option value="cerrado">Cerrado</option>
                      <option value="descartado">Descartado</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

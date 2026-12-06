import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Building2,
  Calculator,
  CheckCircle2,
  LockOpen,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { formatClp, formatUf } from "@/lib/finance";
import { FALLBACK_POOL_PROPERTIES } from "@/lib/seed-data";
import { getDailyUf } from "@/lib/uf";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const uf = await getDailyUf();
  const samplePool = FALLBACK_POOL_PROPERTIES.slice(0, 3);

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Corporativo Dual */}
      <section className="relative overflow-hidden bg-[#0F172A] text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(13,148,136,0.22),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(217,119,6,0.16),transparent_50%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-950/60 px-3 py-1 text-xs font-medium text-teal-200">
            <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
            UF hoy ({uf.fecha}): {formatClp(uf.valor)} · Tasación gratuita sin paywall
          </div>

          <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
                El mercado inmobiliario en Chile,{" "}
                <span className="text-[#2DD4BF]">con números claros.</span>
              </h1>
              <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
                <strong>Sabe cuánto vale tu propiedad hoy, no ayer.</strong>{" "}
                Obtén una tasación paramétrica en UF/CLP en 30 segundos, conoce
                cuántos compradores con capacidad financiera real buscan en tu
                sector y conecta en un Pool C2C sin mandato de exclusividad.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/tasador"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D97706] px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-amber-900/20 transition hover:bg-amber-600"
                >
                  Tasar mi propiedad gratis
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/compradores"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-800/80 px-6 py-3.5 text-base font-semibold text-white transition hover:border-teal-400 hover:bg-slate-800"
                >
                  <Calculator className="h-4 w-4 text-[#2DD4BF]" />
                  Calcular mi capacidad de compra
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-3 border-t border-slate-800 pt-6 text-xs sm:text-sm">
                <div>
                  <p className="font-bold text-white tabular-nums">$0 CLP</p>
                  <p className="text-slate-400">vs. $9.990 en portales</p>
                </div>
                <div>
                  <p className="font-bold text-white tabular-nums">3 escenarios</p>
                  <p className="text-slate-400">Tasas 3,5% · 4,0% · 4,5%</p>
                </div>
                <div>
                  <p className="font-bold text-white">Sin exclusividad</p>
                  <p className="text-slate-400">2% + IVA solo al cierre</p>
                </div>
              </div>
            </div>

            {/* Tarjeta doble perfil */}
            <div className="grid gap-4 lg:col-span-5">
              <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 p-5 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                    Para Propietarios
                  </span>
                  <Building2 className="h-5 w-5 text-amber-400" />
                </div>
                <h2 className="mt-3 text-lg font-bold text-white">
                  ¿Evaluando vender sin atarte a corredoras?
                </h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  Recibe rango estimado en UF y CLP, comparables de tu sector y
                  demanda activa verificada antes de decidir publicar en el Pool.
                </p>
                <Link
                  href="/tasador"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F59E0B] hover:text-amber-300"
                >
                  Iniciar wizard en 3 pasos <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="rounded-2xl border border-teal-500/30 bg-slate-900/90 p-5 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-teal-500/15 px-2.5 py-1 text-xs font-semibold text-teal-300">
                    Para Compradores
                  </span>
                  <Calculator className="h-5 w-5 text-[#2DD4BF]" />
                </div>
                <h2 className="mt-3 text-lg font-bold text-white">
                  No busques propiedades que no puedes financiar.
                </h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  Simula tu dividendo real (tope 25% de tu renta) con tu pie y
                  tasa bancaria, y mira al instante qué propiedades del Pool
                  calzan contigo.
                </p>
                <Link
                  href="/compradores"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2DD4BF] hover:text-teal-200"
                >
                  Simular capacidad en UF <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Timing Macro Chile 2026 */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "-13% stock en 12 meses",
              desc: "Menor competencia de oferta activa para propietarios que valorizan bien su inmueble.",
              icon: BarChart3,
            },
            {
              title: "Tasas ref. ~4,1% / FOGAES",
              desc: "Comparamos escenarios desde 3,5% hasta 4,5% para calcular tu techo real sin sorpresas.",
              icon: Calculator,
            },
            {
              title: "Pre-matching C2C real",
              desc: "Conectamos propiedades tasadas con compradores que ya validaron su pie y dividendo.",
              icon: Users,
            },
            {
              title: "Agentes IA dedicados",
              desc: "Asesor de Tasación y Analista de Mercado con matemática exacta en UF y comparables.",
              icon: ShieldCheck,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <item.icon className="h-6 w-6 text-[#0D9488]" />
              <h3 className="mt-3 text-base font-bold text-[#0F172A]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Como funciona */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
              Flujo de Doble Embudo
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
              Cómo funciona Valora Inmo Smart
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Tasación gratuita con Teaser instantáneo",
                desc: "El propietario ingresa comuna, sector, m² y estado. Obtiene rango en UF/CLP según comparables y UF del día antes de dejar sus datos.",
                icon: LockOpen,
              },
              {
                step: "02",
                title: "Capacidad real de compra en 3 tasas",
                desc: "El comprador simula pie, renta y plazo bajo 3,5%, 4,0% y 4,5% con regla de dividendo máximo al 25%.",
                icon: BadgeCheck,
              },
              {
                step: "03",
                title: "Match C2C y validación de corredora",
                desc: "El propietario publica en el Pool sin exclusividad y la corredora coordina visitas solo cuando hay compatibilidad financiera.",
                icon: CheckCircle2,
              },
            ].map((card) => (
              <div
                key={card.step}
                className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#D97706]">
                    PASO {card.step}
                  </span>
                  <card.icon className="h-5 w-5 text-[#0D9488]" />
                </div>
                <h3 className="mt-3 text-lg font-bold text-[#0F172A]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Muestra del Pool C2C */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
              Pool C2C Verificado
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
              Oportunidades activas con tasación paramétrica
            </h2>
          </div>
          <Link
            href="/compradores"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488] hover:underline"
          >
            Ver compatibilidad según mi pie <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {samplePool.map((prop) => (
            <div
              key={prop.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0D9488]">
                    {prop.comuna}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {prop.tipo_propiedad} · {prop.m2} m²
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-[#0F172A]">
                  {prop.sector}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {prop.dormitorios}D · {prop.banos}B · {prop.estacionamientos} estac. ·{" "}
                  {prop.estado}
                </p>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">Valor estimado Pool</p>
                <p className="text-xl font-extrabold text-[#0F172A] tabular-nums">
                  {formatUf(prop.valor_estimado_uf)}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  ≈ {formatClp(prop.valor_estimado_uf * uf.valor)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

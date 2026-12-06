import { NextResponse } from "next/server";
import {
  calculateParametricValuation,
  formatClp,
  formatUf,
} from "@/lib/finance";
import { generateGeminiText } from "@/lib/gemini";
import { FALLBACK_COMPARABLES } from "@/lib/seed-data";
import { createServiceOrAnonClient } from "@/lib/supabase/server";
import type {
  ComparableItem,
  PropertyCondition,
  PropertyType,
} from "@/lib/types";
import { getDailyUf } from "@/lib/uf";
import { dispatchIntegrationWebhooks } from "@/lib/webhooks";

interface AsesorRequestBody {
  step?: "teaser" | "full_report";
  comuna: string;
  sector: string;
  tipoPropiedad?: PropertyType;
  m2: number;
  dormitorios?: number;
  banos?: number;
  estacionamientos?: number;
  estado: PropertyCondition;
  nombre?: string;
  email?: string;
  telefono?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

const SYSTEM_PROMPT_ASESOR = `Eres "asesor_tasacion", el tasador inmobiliario senior de Valora Inmo Smart en Chile.
Reglas estrictas:
1. Usa EXCLUSIVAMENTE los valores en UF, CLP, UF/m2 y comparables entregados en el prompt. No inventes cifras.
2. Mantén un tono sobrio, técnico y confiable (azul profundo / precisión financiera), sin promesas exageradas.
3. Distingue explícitamente entre "usuarios explorando en el sector" y "compradores con capacidad financiera estimada".
4. Explica brevemente por qué el valor se ubica en ese rango (sector, estado de conservación, comparables recientes) y menciona que publicar en el Pool C2C de Valora Inmo Smart es opcional y sin mandato de exclusividad.
5. Responde en español de Chile, máximo 3 párrafos concisos con viñetas claras.`;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as AsesorRequestBody;

    const comuna = (body.comuna ?? "").trim();
    const sector = (body.sector ?? "").trim() || "Sector Central";
    const m2 = Number(body.m2);
    const tipoPropiedad: PropertyType =
      body.tipoPropiedad === "Casa" ? "Casa" : "Departamento";
    const estado: PropertyCondition = body.estado || "Bueno";
    const dormitorios = Math.max(1, Number(body.dormitorios ?? 2));
    const banos = Math.max(1, Number(body.banos ?? 2));
    const estacionamientos = Math.max(0, Number(body.estacionamientos ?? 1));

    if (!comuna || !Number.isFinite(m2) || m2 < 15 || m2 > 2000) {
      return NextResponse.json(
        { error: "Ingresa una comuna válida y superficie entre 15 y 2.000 m²." },
        { status: 400 }
      );
    }

    const uf = await getDailyUf();
    const supabase = createServiceOrAnonClient();

    let comparables: ComparableItem[] = FALLBACK_COMPARABLES;
    let compradoresCalificados = 4;
    let usuariosExplorando = 14;

    if (supabase) {
      const { data: dbComparables } = await supabase
        .from("comparables")
        .select("*")
        .ilike("comuna", `%${comuna}%`)
        .limit(12);

      if (dbComparables && dbComparables.length > 0) {
        comparables = dbComparables.map((row) => ({
          id: String(row.id),
          comuna: String(row.comuna),
          sector: String(row.sector),
          tipo_propiedad:
            row.tipo_propiedad === "Casa" ? "Casa" : "Departamento",
          m2: Number(row.m2),
          estado: row.estado as PropertyCondition,
          valor_uf: Number(row.valor_uf),
          uf_m2: Number(row.uf_m2 ?? Number(row.valor_uf) / Number(row.m2)),
          fuente: String(row.fuente ?? "Supabase Comparables"),
        }));
      }

      const { count } = await supabase
        .from("leads_compradores")
        .select("id", { count: "exact", head: true })
        .ilike("comuna", `%${comuna}%`);

      if (typeof count === "number") {
        compradoresCalificados = Math.max(2, count + 2);
        usuariosExplorando = Math.max(8, count * 4 + 9);
      }
    }

    const calc = calculateParametricValuation({
      comuna,
      sector,
      tipoPropiedad,
      m2,
      estado,
      dormitorios,
      banos,
      estacionamientos,
      comparables,
      uf,
    });

    const valuation = {
      ...calc,
      uf,
      demandaActiva: {
        compradoresCalificados,
        usuariosExplorando,
      },
    };

    // Modo Teaser (Paso 3 antes del gate de contacto)
    if (body.step !== "full_report") {
      return NextResponse.json({
        mode: "teaser",
        valuation,
      });
    }

    // Modo Reporte Completo (Gate de contacto superado)
    const nombre = (body.nombre ?? "").trim();
    const email = (body.email ?? "").trim();
    const telefono = (body.telefono ?? "").trim();

    if (!nombre || !email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Ingresa tu nombre y un correo válido para desbloquear el reporte." },
        { status: 400 }
      );
    }

    const fallbackReport = [
      `Estimación técnica para tu ${tipoPropiedad.toLowerCase()} de ${m2} m² en ${sector}, ${comuna}: el valor de mercado sugerido se sitúa en ${formatUf(valuation.valorEstimadoUf)} (${formatClp(valuation.valorEstimadoClp)}), dentro de un rango probable entre ${formatUf(valuation.valorMinUf)} y ${formatUf(valuation.valorMaxUf)} según UF del ${uf.fecha} (${formatClp(uf.valor)}).`,
      `El cálculo considera un promedio sectorial ajustado de ${valuation.ufM2Estimado} UF/m² para estado "${estado}", respaldado por ${valuation.comparablesUsados.length} referencias comparables y ajuste por ${estacionamientos} estacionamiento(s) y ${banos} baño(s).`,
      `Demanda actual observada: ${compradoresCalificados} compradores con capacidad financiera estimada en ${comuna} y ${usuariosExplorando} usuarios explorando el sector. Puedes publicar tu propiedad en el Pool C2C sin mandato de exclusividad ni costos fijos.`,
    ].join("\n\n");

    const geminiPrompt = `Redacta el reporte ejecutivo de tasación para:
- Propietario: ${nombre}
- Propiedad: ${tipoPropiedad} en ${sector}, ${comuna}
- Superficie: ${m2} m², ${dormitorios}D/${banos}B, ${estacionamientos} estac., Estado: ${estado}
- Valor UF del día (${uf.fecha}, fuente ${uf.fuente}): ${formatClp(uf.valor)}
- Valor estimado central: ${formatUf(valuation.valorEstimadoUf)} (${formatClp(valuation.valorEstimadoClp)})
- Rango sugerido: ${formatUf(valuation.valorMinUf)} a ${formatUf(valuation.valorMaxUf)}
- UF/m² aplicada: ${valuation.ufM2Estimado} UF/m² (base comuna ${valuation.ufM2BaseComuna} UF/m²)
- Comparables usados: ${valuation.comparablesUsados.map((c) => `${c.sector} (${c.m2}m², ${c.estado}, ${c.uf_m2} UF/m²)`).join("; ")}
- Demanda en ${comuna}: ${compradoresCalificados} compradores con capacidad financiera estimada vs. ${usuariosExplorando} usuarios explorando.`;

    const aiResult = await generateGeminiText({
      systemInstruction: SYSTEM_PROMPT_ASESOR,
      prompt: geminiPrompt,
      fallbackText: fallbackReport,
    });

    let leadId: string | null = null;
    let persisted = false;

    if (supabase) {
      const { data: inserted, error } = await supabase
        .from("leads_propietarios")
        .insert({
          nombre,
          email,
          telefono: telefono || null,
          comuna,
          sector,
          tipo_propiedad: tipoPropiedad,
          m2,
          dormitorios,
          banos,
          estacionamientos,
          estado,
          valor_estimado_uf: valuation.valorEstimadoUf,
          valor_min_uf: valuation.valorMinUf,
          valor_max_uf: valuation.valorMaxUf,
          valor_uf_dia: uf.valor,
          publicado_pool: false,
          aprobado_admin: false,
          reporte_ia: aiResult.text,
          utm_source: body.utm_source ?? null,
          utm_medium: body.utm_medium ?? null,
          utm_campaign: body.utm_campaign ?? null,
        })
        .select("id")
        .single();

      if (!error && inserted?.id) {
        leadId = String(inserted.id);
        persisted = true;
      }
    }

    await dispatchIntegrationWebhooks("owner_lead_submitted", {
      leadId,
      nombre,
      email,
      telefono,
      comuna,
      sector,
      m2,
      estado,
      valor_estimado_uf: valuation.valorEstimadoUf,
      valor_uf_dia: uf.valor,
      utm_source: body.utm_source,
      utm_medium: body.utm_medium,
      utm_campaign: body.utm_campaign,
    });

    return NextResponse.json({
      mode: "full_report",
      leadId,
      persisted,
      modelUsed: aiResult.modelUsed,
      reporteIa: aiResult.text,
      valuation,
    });
  } catch (error) {
    console.error("[asesor-tasacion error]", error);
    return NextResponse.json(
      { error: "No fue posible procesar la tasación en este momento." },
      { status: 500 }
    );
  }
}

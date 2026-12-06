import { NextResponse } from "next/server";
import {
  calculateBuyerCapacity,
  formatClp,
  formatUf,
  matchPropertiesForBuyer,
} from "@/lib/finance";
import { generateGeminiText } from "@/lib/gemini";
import { FALLBACK_POOL_PROPERTIES } from "@/lib/seed-data";
import { createServiceOrAnonClient } from "@/lib/supabase/server";
import type { PoolProperty, PropertyCondition } from "@/lib/types";
import { getDailyUf } from "@/lib/uf";

interface AnalistaRequestBody {
  mode?: "buyer_simulation" | "admin_summary";
  comuna?: string;
  m2Min?: number;
  rentaLiquidaClp?: number;
  pieUf?: number;
  tasa?: number;
  plazoAnos?: number;
  banco?: string;
}

const SYSTEM_PROMPT_ANALISTA = `Eres "analista_mercado", el analista hipotecario y de matching C2C de Valora Inmo Smart en Chile.
Reglas estrictas:
1. NO recalcules ni inventes cifras financieras; utiliza exactamente las cifras de capacidad de compra y dividendos proporcionadas en el prompt.
2. Explica con claridad los 3 escenarios de tasa (3,5% favorable/FOGAES, 4,0% referencial Banco Central y 4,5% conservador) y la regla del dividendo máximo equivalente al 25% de la renta líquida.
3. Resume las oportunidades reales encontradas en el Pool C2C y entrega una recomendación táctica accionable.
4. Responde en español de Chile, en 2 a 3 párrafos breves y claros.`;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as AnalistaRequestBody;
    const uf = await getDailyUf();
    const supabase = createServiceOrAnonClient();

    let poolProperties: PoolProperty[] = FALLBACK_POOL_PROPERTIES;

    if (supabase) {
      const { data: dbPool } = await supabase
        .from("pool_propiedades_publicas")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(40);

      if (dbPool && dbPool.length > 0) {
        poolProperties = dbPool.map((p) => ({
          id: String(p.id),
          comuna: String(p.comuna),
          sector: String(p.sector),
          tipo_propiedad: p.tipo_propiedad === "Casa" ? "Casa" : "Departamento",
          m2: Number(p.m2),
          dormitorios: Number(p.dormitorios ?? 2),
          banos: Number(p.banos ?? 2),
          estacionamientos: Number(p.estacionamientos ?? 1),
          estado: p.estado as PropertyCondition,
          valor_estimado_uf: Number(p.valor_estimado_uf),
          valor_min_uf: Number(p.valor_min_uf),
          valor_max_uf: Number(p.valor_max_uf),
          created_at: p.created_at ? String(p.created_at) : undefined,
        }));
      }
    }

    if (body.mode === "admin_summary") {
      let totalOwners = 0;
      let totalBuyers = 0;
      let totalMatches = 0;

      if (supabase) {
        const [ownersRes, buyersRes, matchesRes] = await Promise.all([
          supabase.from("leads_propietarios").select("id", { count: "exact", head: true }),
          supabase.from("leads_compradores").select("id", { count: "exact", head: true }),
          supabase.from("matches").select("id", { count: "exact", head: true }),
        ]);
        totalOwners = ownersRes.count ?? 0;
        totalBuyers = buyersRes.count ?? 0;
        totalMatches = matchesRes.count ?? 0;
      }

      const inventarioUf = poolProperties.reduce(
        (acc, item) => acc + item.valor_estimado_uf,
        0
      );

      const fallbackSummary = `Resumen ejecutivo del Pool C2C (UF ${formatClp(uf.valor)}): contamos con ${poolProperties.length} propiedades activas en pool por un inventario total de ${formatUf(inventarioUf)}, ${totalOwners} propietarios registrados, ${totalBuyers} compradores evaluados y ${totalMatches} matches generados. Se recomienda priorizar aprobación de propiedades entre 3.000 y 6.500 UF en Ñuñoa, Providencia y Santiago Centro donde la rotación hipotecaria al 3,5%–4,0% es mayor.`;

      const ai = await generateGeminiText({
        systemInstruction: SYSTEM_PROMPT_ANALISTA,
        prompt: `Genera un resumen ejecutivo para el equipo de corredora en /admin:
- UF del día: ${formatClp(uf.valor)}
- Propiedades aprobadas en Pool: ${poolProperties.length} (Inventario total: ${formatUf(inventarioUf)})
- Leads propietarios totales: ${totalOwners}
- Leads compradores totales: ${totalBuyers}
- Matches registrados: ${totalMatches}
- Comunas activas en Pool: ${Array.from(new Set(poolProperties.map((p) => p.comuna))).join(", ")}`,
        fallbackText: fallbackSummary,
      });

      return NextResponse.json({
        mode: "admin_summary",
        modelUsed: ai.modelUsed,
        resumenIa: ai.text,
      });
    }

    const rentaLiquidaClp = Math.max(800000, Number(body.rentaLiquidaClp ?? 3000000));
    const pieUf = Math.max(100, Number(body.pieUf ?? 1000));
    const plazoAnos = Math.min(30, Math.max(10, Number(body.plazoAnos ?? 25)));
    const tasa = Number(body.tasa ?? 4.0);
    const comuna = (body.comuna ?? "Todas").trim() || "Todas";
    const m2Min = Math.max(20, Number(body.m2Min ?? 45));
    const banco = (body.banco ?? "Referencial Mercado").trim();

    const capacity = calculateBuyerCapacity({
      rentaLiquidaClp,
      pieUf,
      plazoAnos,
      tasaSeleccionada: tasa,
      uf,
    });

    const matches = matchPropertiesForBuyer({
      propiedades: poolProperties,
      comunaObjetivo: comuna,
      m2Min,
      capacidadCompraUf: capacity.escenarioSeleccionado.capacidadCompraUf,
    });

    const compatiblesCount = matches.filter((m) => m.calzaPresupuesto).length;

    const fallbackAnalysis = [
      `Con una renta líquida de ${formatClp(rentaLiquidaClp)} y un pie de ${formatUf(pieUf)}, tu dividendo máximo saludable (25% de renta) es ${formatClp(capacity.dividendoMaxClp)}/mes (${capacity.dividendoMaxUf} UF). Bajo la tasa seleccionada de ${capacity.escenarioSeleccionado.tasa}% a ${plazoAnos} años (${banco}), tu capacidad total de compra alcanza ${formatUf(capacity.escenarioSeleccionado.capacidadCompraUf)} (${formatClp(capacity.escenarioSeleccionado.capacidadCompraClp)}).`,
      `Comparativa de escenarios: en escenario favorable (3,5%) llegas a ${formatUf(capacity.escenarios[0].capacidadCompraUf)}, en referencial (4,0%) a ${formatUf(capacity.escenarios[1].capacidadCompraUf)} y en conservador (4,5%) a ${formatUf(capacity.escenarios[2].capacidadCompraUf)}.`,
      `En el Pool C2C encontramos ${compatiblesCount} propiedades dentro de tu rango financiero (sobre ${matches.length} evaluadas). Puedes manifestar interés sin compromiso para validar preaprobación y agendar visita directa.`,
    ].join("\n\n");

    const ai = await generateGeminiText({
      systemInstruction: SYSTEM_PROMPT_ANALISTA,
      prompt: `Analiza la capacidad de compra y oportunidades del Pool C2C:
- Comuna objetivo: ${comuna}, m² mínimos: ${m2Min} m²
- Banco / referencia: ${banco}, Plazo: ${plazoAnos} años
- Renta líquida: ${formatClp(rentaLiquidaClp)} | Tope dividendo (25%): ${formatClp(capacity.dividendoMaxClp)} (${capacity.dividendoMaxUf} UF)
- Pie disponible: ${formatUf(pieUf)}
- Escenarios:
  * 3.5%: ${formatUf(capacity.escenarios[0].capacidadCompraUf)} (crédito ${formatUf(capacity.escenarios[0].creditoMaxUf)})
  * 4.0%: ${formatUf(capacity.escenarios[1].capacidadCompraUf)} (crédito ${formatUf(capacity.escenarios[1].creditoMaxUf)})
  * 4.5%: ${formatUf(capacity.escenarios[2].capacidadCompraUf)} (crédito ${formatUf(capacity.escenarios[2].creditoMaxUf)})
- Propiedades compatibles en Pool: ${compatiblesCount} de ${matches.length} (${matches.slice(0, 3).map((m) => `${m.comuna} ${m.sector} ${m.m2}m² ${formatUf(m.valor_estimado_uf)}`).join("; ")})`,
      fallbackText: fallbackAnalysis,
    });

    return NextResponse.json({
      mode: "buyer_simulation",
      modelUsed: ai.modelUsed,
      capacity,
      matches,
      resumenIa: ai.text,
    });
  } catch (error) {
    console.error("[analista-mercado error]", error);
    return NextResponse.json(
      { error: "No fue posible analizar la capacidad de compra." },
      { status: 500 }
    );
  }
}

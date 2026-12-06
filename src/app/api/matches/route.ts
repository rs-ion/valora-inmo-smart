import { NextResponse } from "next/server";
import { createServiceOrAnonClient } from "@/lib/supabase/server";
import { dispatchIntegrationWebhooks } from "@/lib/webhooks";

interface MatchRequestBody {
  propiedadId: string;
  propiedadComuna: string;
  propiedadSector: string;
  propiedadValorUf: number;
  compatibilidadPct: number;
  nombre: string;
  email: string;
  telefono?: string;
  comunaObjetivo: string;
  m2Min: number;
  rentaLiquidaClp: number;
  pieUf: number;
  banco: string;
  tasa: number;
  plazoAnos: number;
  capacidadCompraUf: number;
  conPreaprobacion?: boolean;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as MatchRequestBody;

    if (!body.nombre?.trim() || !body.email?.includes("@")) {
      return NextResponse.json(
        { error: "Ingresa tu nombre y correo electrónico para manifestar interés." },
        { status: 400 }
      );
    }

    const supabase = createServiceOrAnonClient();
    let compradorId: string | null = null;
    let matchId: string | null = null;
    let persisted = false;

    if (supabase) {
      const { data: buyer, error: buyerError } = await supabase
        .from("leads_compradores")
        .insert({
          nombre: body.nombre.trim(),
          email: body.email.trim(),
          telefono: body.telefono?.trim() || null,
          comuna: body.comunaObjetivo || body.propiedadComuna,
          sector_preferencia: body.propiedadSector,
          m2_min: body.m2Min || 45,
          renta_liquida_clp: body.rentaLiquidaClp,
          pie_uf: body.pieUf,
          banco: body.banco,
          tasa: body.tasa,
          plazo_anos: body.plazoAnos,
          capacidad_compra_uf: body.capacidadCompraUf,
          presupuesto_uf: body.capacidadCompraUf,
          con_preaprobacion: Boolean(body.conPreaprobacion),
          utm_source: body.utm_source ?? null,
          utm_medium: body.utm_medium ?? null,
          utm_campaign: body.utm_campaign ?? null,
        })
        .select("id")
        .single();

      if (!buyerError && buyer?.id) {
        compradorId = String(buyer.id);

        // Solo inserta FK en matches si propiedadId es UUID real de Supabase
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            body.propiedadId
          );

        if (isUuid) {
          const { data: matchRow, error: matchError } = await supabase
            .from("matches")
            .insert({
              propiedad_id: body.propiedadId,
              comprador_id: compradorId,
              compatibilidad_pct: Math.round(body.compatibilidadPct || 85),
              estado_match: "nuevo",
            })
            .select("id")
            .single();

          if (!matchError && matchRow?.id) {
            matchId = String(matchRow.id);
            persisted = true;
          }
        }
      }
    }

    await dispatchIntegrationWebhooks("double_sided_match_created", {
      matchId,
      compradorId,
      propiedadId: body.propiedadId,
      propiedadComuna: body.propiedadComuna,
      propiedadSector: body.propiedadSector,
      propiedadValorUf: body.propiedadValorUf,
      compatibilidadPct: body.compatibilidadPct,
      comprador: {
        nombre: body.nombre.trim(),
        email: body.email.trim(),
        telefono: body.telefono?.trim() || null,
        capacidadCompraUf: body.capacidadCompraUf,
        pieUf: body.pieUf,
        banco: body.banco,
        tasa: body.tasa,
      },
    });

    return NextResponse.json({
      ok: true,
      persisted,
      compradorId,
      matchId,
    });
  } catch (error) {
    console.error("[matches POST error]", error);
    return NextResponse.json(
      { error: "No fue posible registrar tu interés en esta propiedad." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { createServiceOrAnonClient } from "@/lib/supabase/server";
import { dispatchIntegrationWebhooks } from "@/lib/webhooks";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      leadId?: string | null;
      comuna?: string;
      sector?: string;
      valorEstimadoUf?: number;
    };

    const supabase = createServiceOrAnonClient();
    let updated = false;

    if (supabase && body.leadId) {
      const { error } = await supabase
        .from("leads_propietarios")
        .update({ publicado_pool: true })
        .eq("id", body.leadId);

      if (!error) updated = true;
    }

    await dispatchIntegrationWebhooks("owner_pool_published", {
      leadId: body.leadId ?? null,
      comuna: body.comuna,
      sector: body.sector,
      valorEstimadoUf: body.valorEstimadoUf,
      publicado_pool: true,
    });

    return NextResponse.json({
      ok: true,
      persisted: updated,
      message:
        "Propiedad marcada para el Pool C2C. Nuestro equipo validará los datos antes de mostrarla públicamente (sin exclusividad).",
    });
  } catch (error) {
    console.error("[pool publish error]", error);
    return NextResponse.json(
      { error: "No pudimos registrar la publicación en el pool." },
      { status: 500 }
    );
  }
}

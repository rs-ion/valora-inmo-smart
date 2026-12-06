import { NextResponse } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return NextResponse.json(
      { error: "Supabase no está configurado en .env.local." },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Cliente no disponible." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const [ownersRes, buyersRes, matchesRes, comparablesRes] = await Promise.all([
    supabase
      .from("leads_propietarios")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("leads_compradores")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("matches")
      .select(
        "*, propiedad:leads_propietarios(comuna, sector, valor_estimado_uf, m2), comprador:leads_compradores(nombre, email, capacidad_compra_uf, banco)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("comparables")
      .select("*")
      .order("comuna", { ascending: true })
      .limit(100),
  ]);

  return NextResponse.json({
    userEmail: user.email,
    propietarios: ownersRes.data ?? [],
    compradores: buyersRes.data ?? [],
    matches: matchesRes.data ?? [],
    comparables: comparablesRes.data ?? [],
  });
}

export async function PATCH(req: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase no configurado." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const body = (await req.json()) as {
    action: "toggle_pool_approval" | "update_match_status";
    id: string;
    aprobadoAdmin?: boolean;
    estadoMatch?: string;
  };

  if (body.action === "toggle_pool_approval") {
    const { error } = await supabase
      .from("leads_propietarios")
      .update({
        aprobado_admin: Boolean(body.aprobadoAdmin),
        publicado_pool: true,
      })
      .eq("id", body.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "update_match_status" && body.estadoMatch) {
    const { error } = await supabase
      .from("matches")
      .update({ estado_match: body.estadoMatch })
      .eq("id", body.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Acción inválida." }, { status: 400 });
}

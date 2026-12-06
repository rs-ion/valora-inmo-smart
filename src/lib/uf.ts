import { createServiceOrAnonClient } from "./supabase/server";
import type { UfData } from "./types";

const DEFAULT_UF_CLP = 38450;

export async function getDailyUf(): Promise<UfData> {
  const todayIso = new Date().toISOString().slice(0, 10);

  try {
    const res = await fetch("https://mindicador.cl/api/uf", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4500),
    });

    if (res.ok) {
      const json = (await res.json()) as {
        serie?: Array<{ fecha: string; valor: number }>;
      };
      const latest = json.serie?.[0];
      if (latest?.valor && Number.isFinite(latest.valor)) {
        const uf: UfData = {
          valor: Number(latest.valor.toFixed(2)),
          fecha: latest.fecha.slice(0, 10),
          fuente: "mindicador.cl",
        };

        const supabase = createServiceOrAnonClient();
        if (supabase) {
          await supabase
            .from("uf_cache")
            .upsert(
              {
                fecha: uf.fecha,
                valor: uf.valor,
                fuente: "mindicador.cl",
                updated_at: new Date().toISOString(),
              },
              { onConflict: "fecha" }
            )
            .then(() => undefined, () => undefined);
        }

        return uf;
      }
    }
  } catch {
    // Continúa a respaldo en Supabase o fallback local
  }

  try {
    const supabase = createServiceOrAnonClient();
    if (supabase) {
      const { data } = await supabase
        .from("uf_cache")
        .select("fecha, valor")
        .order("fecha", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data?.valor) {
        return {
          valor: Number(data.valor),
          fecha: String(data.fecha),
          fuente: "supabase_cache",
        };
      }
    }
  } catch {
    // Continúa a fallback constante
  }

  return {
    valor: DEFAULT_UF_CLP,
    fecha: todayIso,
    fuente: "fallback",
  };
}

import { BASE_UF_M2_BY_COMUNA, FALLBACK_COMPARABLES } from "./seed-data";
import type {
  BuyerCapacitySummary,
  ComparableItem,
  PoolProperty,
  PropertyCondition,
  PropertyMatchCandidate,
  PropertyType,
  RateScenario,
  UfData,
} from "./types";

const CONDITION_MULTIPLIER: Record<PropertyCondition, number> = {
  "Nuevo / Remodelado": 1.08,
  "Muy Bueno": 1.03,
  Bueno: 1.0,
  "A Remodelar": 0.87,
};

export function formatUf(value: number): string {
  return `UF ${new Intl.NumberFormat("es-CL", {
    maximumFractionDigits: 0,
  }).format(Math.round(value))}`;
}

export function formatClp(value: number): string {
  return `$${new Intl.NumberFormat("es-CL", {
    maximumFractionDigits: 0,
  }).format(Math.round(value))} CLP`;
}

export function calculateParametricValuation(params: {
  comuna: string;
  sector: string;
  tipoPropiedad: PropertyType;
  m2: number;
  estado: PropertyCondition;
  dormitorios: number;
  banos: number;
  estacionamientos: number;
  comparables: ComparableItem[];
  uf: UfData;
}) {
  const {
    comuna,
    sector,
    tipoPropiedad,
    m2,
    estado,
    banos,
    estacionamientos,
    comparables,
    uf,
  } = params;

  const sourceComparables =
    comparables.length > 0 ? comparables : FALLBACK_COMPARABLES;

  const sameComuna = sourceComparables.filter(
    (c) => c.comuna.toLowerCase() === comuna.toLowerCase()
  );

  const sectorLower = sector.trim().toLowerCase();
  const sameSector = sectorLower
    ? sameComuna.filter((c) => c.sector.toLowerCase().includes(sectorLower))
    : [];

  const relevantComparables =
    sameSector.length > 0
      ? sameSector
      : sameComuna.length > 0
        ? sameComuna
        : sourceComparables.slice(0, 3);

  const avgComparableUfM2 =
    sameComuna.length > 0
      ? relevantComparables.reduce((acc, c) => acc + Number(c.uf_m2), 0) /
        relevantComparables.length
      : (BASE_UF_M2_BY_COMUNA[comuna] ?? 68);

  const typeAdjustment = tipoPropiedad === "Casa" ? 0.96 : 1.0;
  const conditionFactor = CONDITION_MULTIPLIER[estado] ?? 1.0;
  const parkingBonusUf = estacionamientos * 320;
  const extraBathBonusUf = Math.max(0, banos - 1) * 140;

  const ufM2Estimado = Number(
    (avgComparableUfM2 * typeAdjustment * conditionFactor).toFixed(1)
  );

  const valorBase = ufM2Estimado * m2 + parkingBonusUf + extraBathBonusUf;
  const valorEstimadoUf = Math.round(valorBase / 10) * 10;
  const valorMinUf = Math.round((valorEstimadoUf * 0.94) / 10) * 10;
  const valorMaxUf = Math.round((valorEstimadoUf * 1.06) / 10) * 10;

  return {
    valorEstimadoUf,
    valorMinUf,
    valorMaxUf,
    valorEstimadoClp: Math.round(valorEstimadoUf * uf.valor),
    valorMinClp: Math.round(valorMinUf * uf.valor),
    valorMaxClp: Math.round(valorMaxUf * uf.valor),
    ufM2Estimado,
    ufM2BaseComuna: Number(avgComparableUfM2.toFixed(1)),
    comparablesUsados: relevantComparables.slice(0, 4),
  };
}

export function calculateScenario(params: {
  tasaAnualPct: number;
  etiqueta: string;
  descripcion: string;
  rentaLiquidaClp: number;
  pieUf: number;
  plazoAnos: number;
  ufClp: number;
}): RateScenario {
  const {
    tasaAnualPct,
    etiqueta,
    descripcion,
    rentaLiquidaClp,
    pieUf,
    plazoAnos,
    ufClp,
  } = params;

  // Regla financiera Semana 1: dividendo mensual máximo = 25% de la renta líquida
  const dividendoMaxClp = Math.max(0, rentaLiquidaClp * 0.25);
  const dividendoMaxUf = dividendoMaxClp / ufClp;

  const r = tasaAnualPct / 100 / 12;
  const n = Math.max(12, plazoAnos * 12);

  const creditoPorRentaUf =
    r > 0 ? dividendoMaxUf * ((1 - Math.pow(1 + r, -n)) / r) : dividendoMaxUf * n;

  // Resguardo realista: si el pie es bajo, mostrar techo por renta + pie; el banco financia típicamente hasta 80-90%
  const creditoMaxUf = Math.round(creditoPorRentaUf);
  const capacidadCompraUf = Math.round(pieUf + creditoMaxUf);

  const dividendoMensualUf =
    creditoMaxUf > 0 && r > 0
      ? Number(((creditoMaxUf * r) / (1 - Math.pow(1 + r, -n))).toFixed(2))
      : 0;

  return {
    tasa: tasaAnualPct,
    etiqueta,
    descripcion,
    creditoMaxUf,
    capacidadCompraUf,
    capacidadCompraClp: Math.round(capacidadCompraUf * ufClp),
    dividendoMensualUf,
    dividendoMensualClp: Math.round(dividendoMensualUf * ufClp),
  };
}

export function calculateBuyerCapacity(params: {
  rentaLiquidaClp: number;
  pieUf: number;
  plazoAnos: number;
  tasaSeleccionada: number;
  uf: UfData;
}): BuyerCapacitySummary {
  const { rentaLiquidaClp, pieUf, plazoAnos, tasaSeleccionada, uf } = params;

  const escenarios: RateScenario[] = [
    calculateScenario({
      tasaAnualPct: 3.5,
      etiqueta: "Escenario Favorable (3,5%)",
      descripcion: "Referencia FOGAES / subsidio a la tasa",
      rentaLiquidaClp,
      pieUf,
      plazoAnos,
      ufClp: uf.valor,
    }),
    calculateScenario({
      tasaAnualPct: 4.0,
      etiqueta: "Escenario Referencial (4,0%)",
      descripcion: "Promedio mercado Banco Central",
      rentaLiquidaClp,
      pieUf,
      plazoAnos,
      ufClp: uf.valor,
    }),
    calculateScenario({
      tasaAnualPct: 4.5,
      etiqueta: "Escenario Conservador (4,5%)",
      descripcion: "Escenario de holgura bancaria",
      rentaLiquidaClp,
      pieUf,
      plazoAnos,
      ufClp: uf.valor,
    }),
  ];

  const escenarioSeleccionado =
    escenarios.find((e) => Math.abs(e.tasa - tasaSeleccionada) < 0.05) ??
    escenarios[1];

  const dividendoMaxClp = Math.round(rentaLiquidaClp * 0.25);

  return {
    uf,
    pieUf,
    rentaLiquidaClp,
    dividendoMaxClp,
    dividendoMaxUf: Number((dividendoMaxClp / uf.valor).toFixed(2)),
    plazoAnos,
    escenarios,
    escenarioSeleccionado,
  };
}

export function matchPropertiesForBuyer(params: {
  propiedades: PoolProperty[];
  comunaObjetivo: string;
  m2Min: number;
  capacidadCompraUf: number;
}): PropertyMatchCandidate[] {
  const { propiedades, comunaObjetivo, m2Min, capacidadCompraUf } = params;

  return propiedades
    .map((prop) => {
      const sameComuna =
        comunaObjetivo === "Todas" ||
        prop.comuna.toLowerCase() === comunaObjetivo.toLowerCase();
      const diferenciaUf = Math.round(capacidadCompraUf - prop.valor_estimado_uf);
      const calzaPresupuesto = prop.valor_estimado_uf <= capacidadCompraUf * 1.05;
      const calzaM2 = prop.m2 >= m2Min * 0.9;

      let score = 45;
      if (sameComuna) score += 25;
      if (calzaPresupuesto) score += 20;
      else if (prop.valor_estimado_uf <= capacidadCompraUf * 1.15) score += 8;
      if (calzaM2) score += 10;

      return {
        ...prop,
        compatibilidadPct: Math.min(99, score),
        diferenciaUf,
        calzaPresupuesto,
      };
    })
    .sort((a, b) => b.compatibilidadPct - a.compatibilidadPct);
}

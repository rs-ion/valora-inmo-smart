export type PropertyCondition =
  | "Nuevo / Remodelado"
  | "Muy Bueno"
  | "Bueno"
  | "A Remodelar";

export type PropertyType = "Departamento" | "Casa";

export interface UfData {
  valor: number;
  fecha: string;
  fuente: "mindicador.cl" | "supabase_cache" | "fallback";
}

export interface ComparableItem {
  id: string;
  comuna: string;
  sector: string;
  tipo_propiedad: PropertyType;
  m2: number;
  estado: PropertyCondition;
  valor_uf: number;
  uf_m2: number;
  fuente: string;
}

export interface PoolProperty {
  id: string;
  comuna: string;
  sector: string;
  tipo_propiedad: PropertyType;
  m2: number;
  dormitorios: number;
  banos: number;
  estacionamientos: number;
  estado: PropertyCondition;
  valor_estimado_uf: number;
  valor_min_uf: number;
  valor_max_uf: number;
  created_at?: string;
}

export interface ValuationResult {
  valorEstimadoUf: number;
  valorMinUf: number;
  valorMaxUf: number;
  valorEstimadoClp: number;
  valorMinClp: number;
  valorMaxClp: number;
  ufM2Estimado: number;
  ufM2BaseComuna: number;
  uf: UfData;
  comparablesUsados: ComparableItem[];
  demandaActiva: {
    compradoresCalificados: number;
    usuariosExplorando: number;
  };
}

export interface RateScenario {
  tasa: number;
  etiqueta: string;
  descripcion: string;
  creditoMaxUf: number;
  capacidadCompraUf: number;
  capacidadCompraClp: number;
  dividendoMensualUf: number;
  dividendoMensualClp: number;
}

export interface BuyerCapacitySummary {
  uf: UfData;
  pieUf: number;
  rentaLiquidaClp: number;
  dividendoMaxUf: number;
  dividendoMaxClp: number;
  plazoAnos: number;
  escenarios: RateScenario[];
  escenarioSeleccionado: RateScenario;
}

export interface PropertyMatchCandidate extends PoolProperty {
  compatibilidadPct: number;
  diferenciaUf: number;
  calzaPresupuesto: boolean;
}

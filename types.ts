export interface TrafficViolation {
  ID_REGISTRO: string;
  ACTA: string;
  FECHA: string;
  HORA_INFRACCION: string;
  ID_PERSONA_DNI: string;
  D_INFRACCION: string;
  UBIGEO: string;
  DEPARTAMENTO: string;
  COD_PROVINCIA: string;
  PROVINCIA: string;
  COD_DISTRITO: string;
  DISTRITO: string;
  ALTITUD: string;
  LATITUD: string;
  LONGITUD: string;
  FECHA_CORTE: string;
}

export interface DashboardData {
  total: number;
  byProvince: { name: string; count: number }[];
  byDistrict: { name: string; count: number }[];
  byViolation: { name: string; count: number }[];
  byDate: { date: string; count: number }[];
  locations: { lat: number; lng: number; description: string; acta: string }[];
}

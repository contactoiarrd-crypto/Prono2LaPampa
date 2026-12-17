export type RiskLevel = 'VERDE' | 'AMARILLO' | 'NARANJA' | 'ROJO';

export interface Municipality {
  id: string;
  nombre: string;
  lat: number;
  lon: number;
  zona:
    | 'Capital / Centro'
    | 'Norte'
    | 'Noreste'
    | 'Este y Sudeste'
    | 'Centro-Oeste'
    | 'Oeste'
    | 'Sur / Río Colorado';
  cuenca: string;
  cabecera: string; // Departamento en La Pampa
  habitantesAprox?: string;
}

export interface HourlyPoint {
  time: string; // ISO string or format
  precipitation: number;
  precipitationProbability: number;
  windGusts: number;
  soilMoisture0to7cm?: number | null; // m³/m³ (Open-Meteo)
  soilMoisture7to28cm?: number | null; // m³/m³ (Open-Meteo)
  isPast: boolean;
}

export interface WeatherMetrics {
  // Detección en Tiempo Real (Open-Meteo current + ventana inmediata)
  currentPrecipitation: number; // mm en intervalo actual en tiempo real
  currentWeatherCode: number | null; // Código WMO actual
  currentWeatherLabel: string; // Descripción legible del estado actual
  isRainingNow: boolean; // Verdadero si hay precipitación activa en tiempo real
  isStormNow: boolean; // Verdadero si el código WMO indica tormenta eléctrica
  rainLast3h: number; // Acumulado últimas 3 horas
  rainNext3h: number; // Pronóstico próximas 3 horas
  currentObservedAt?: string; // Hora local de la observación actual

  // Observación retrospectiva (Historial)
  rainPast24h: number;
  rainPast48h: number;
  peakPast24h: number;
  peakPast24hTime: string;
  maxWindPast24h: number;
  maxWindPast24hTime: string;
  past24hNarrative: string;
  soilMoisture0to7cm: number | null; // Humedad volumétrica superficial (m³/m³)
  soilMoisture7to28cm: number | null; // Humedad volumétrica subsuperficial (m³/m³)
  soilMoistureComposite: number | null; // Perfil ponderado 0–28 cm (m³/m³)
  soilSaturationLevel: 'Seco / Infiltración plena' | 'Humedad moderada' | 'Saturado / Riesgo de anegamiento';

  // Ventanas de Pronóstico Predictivo
  rainForecast24h: number;
  rainForecast48h: number;
  rainForecast72h: number;
  peakHourlyForecast: number;
  peakHourlyTime: string;
  maxWindGusts: number;
  maxWindTime: string;
  maxProbPct: number;
}

export type RiskTriggerType =
  | 'PLUVIOMÉTRICO'
  | 'EÓLICO (VIENTO)'
  | 'COMBINADO (LLUVIA + VIENTO)'
  | 'NORMAL';

export interface RiskEvaluation {
  level: RiskLevel;
  colorHex: string;
  severityRank: number; // 0=Verde, 1=Amarillo, 2=Naranja, 3=Rojo
  badge: string;
  riskTrigger: RiskTriggerType;
  impact: string;
  operationalAction: string;
}

export interface FieldReportOverride {
  municipalityId: string;
  rainPast24h: number;
  peakPast24h?: number;
  maxWindPast24h: number;
  source: string; // ej. "Defensa Civil Municipal / Pluviómetro Local"
  notes?: string;
  reportedAt: string;
  createdAtMs?: number; // Timestamp en ms de carga/medición
  expiresAtMs?: number; // Timestamp en ms de caducidad automática (createdAtMs + 24 hs)
  openMeteoRain24h?: number; // valor original del modelo satelital para contraste
  openMeteoWind24h?: number;
}

export interface MunicipalityStatus {
  municipality: Municipality;
  metrics: WeatherMetrics;
  risk: RiskEvaluation;
  hourlySeries: HourlyPoint[];
  updatedAt: string;
  isSimulated?: boolean;
  fieldReport?: FieldReportOverride;
}

export type MapLayerMode = 
  | 'forecast_24h' 
  | 'forecast_48h' 
  | 'forecast_72h' 
  | 'observed_24h' 
  | 'observed_48h'
  | 'soil_moisture'
  | 'wind_gusts';

export type ActiveTab = 'tablero' | 'riov' | 'ranking' | 'comunicacion' | 'matriz';

export type RioVStationSeverity = 'NORMAL' | 'PRECAUCION' | 'ALERTA' | 'EVACUACION';

export interface RioVStation {
  id: string;
  nombre: string;
  rio: string;
  distrito: string;
  lat: number;
  lon: number;
  basinOrder: number;
  nivelActual: number;
  nivelAnterior: number;
  variacionTexto: string;
  variacionNum: number;
  mediaHistorica: number | null;
  cotaAlerta: number;
  cotaEvac: number;
  margenAlerta: number;
  porcentajeAlerta: number;
  estado: string;
  severity: RioVStationSeverity;
  tendencia: string;
  colorHex: string;
  meteoCercana: string;
  lluvia24hMm: number;
  ventanaOndaLP: string;
  fechaMedicion: string;
  fuente: string;
}

export interface RioVSummary {
  stations: RioVStation[];
  overallStatus: RioVStationSeverity;
  overallLabel: string;
  bannerMessage: string;
  margaritaStation: RioVStation | null;
  retentionState: string;
  transitWindowDays: string;
  transitDatesEstimate: string;
  precautionCount: number;
  alertCount: number;
  growingStations: RioVStation[];
  maxRain24hMm: number;
  fetchedAt: string;
  sourceUrl: string;
  csvUrl: string;
  xlsxUrl: string;
  isLive: boolean;
  error?: string;
}

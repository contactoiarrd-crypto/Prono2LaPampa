import { Municipality, MunicipalityStatus, HourlyPoint, WeatherMetrics, RiskEvaluation, RiskTriggerType, FieldReportOverride } from '../types/satp';

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const FIELD_REPORTS_STORAGE_KEY = 'satp_lp_field_reports_v1';
const FIELD_REPORTS_SEEDED_KEY = 'satp_lp_default_seeded_v1';

// Vigencia máxima estricta de cualquier reporte local: 24 horas exactas (en milisegundos)
export const FIELD_REPORT_TTL_MS = 24 * 60 * 60 * 1000;

// Calcula el texto legible del tiempo restante antes de que el reporte local caduque a las 24h
export function formatRemainingValidity(
  report?: FieldReportOverride,
  nowMs: number = Date.now()
): string {
  if (!report) return '';
  const created = report.createdAtMs || nowMs;
  const expires = report.expiresAtMs || created + FIELD_REPORT_TTL_MS;
  const diffMs = expires - nowMs;

  if (diffMs <= 0) return 'Expirado (>24h)';

  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  if (hours > 0) {
    return `${hours}h ${mins.toString().padStart(2, '0')}m restantes`;
  }
  return `${mins} min restantes`;
}

// Verifica si un reporte local ya superó las 24 horas de vigencia
export function isFieldReportExpired(
  report?: FieldReportOverride,
  nowMs: number = Date.now()
): boolean {
  if (!report) return true;
  const created = report.createdAtMs;
  const expires = report.expiresAtMs ?? (created ? created + FIELD_REPORT_TTL_MS : undefined);
  if (!expires) return false;
  return nowMs >= expires;
}

// Normaliza un reporte asignándole su ventana de caducidad de 24 horas si no la tuviera
function withExpirationTimestamps(report: FieldReportOverride, nowMs: number = Date.now()): FieldReportOverride {
  const createdAtMs = report.createdAtMs ?? nowMs;
  const expiresAtMs = report.expiresAtMs ?? createdAtMs + FIELD_REPORT_TTL_MS;
  return {
    ...report,
    createdAtMs,
    expiresAtMs
  };
}

// Obtiene los reportes locales vigentes y ELIMINA AUTOMÁTICAMENTE los que hayan cumplido 24 horas
export function getFieldReports(): Record<string, FieldReportOverride> {
  const nowMs = Date.now();
  try {
    const raw = localStorage.getItem(FIELD_REPORTS_STORAGE_KEY);
    const alreadySeeded = localStorage.getItem(FIELD_REPORTS_SEEDED_KEY);

    if (!raw) {
      if (!alreadySeeded) {
        localStorage.setItem(FIELD_REPORTS_SEEDED_KEY, 'true');
      }
      return {};
    }

    const parsed: Record<string, FieldReportOverride> = JSON.parse(raw);
    const validReports: Record<string, FieldReportOverride> = {};
    let hadExpiredOrUpdated = false;

    Object.entries(parsed).forEach(([muniId, rep]) => {
      if (!rep) return;
      const normalized = withExpirationTimestamps(rep, nowMs);
      if (!isFieldReportExpired(normalized, nowMs)) {
        validReports[muniId] = normalized;
        if (!rep.expiresAtMs || !rep.createdAtMs) {
          hadExpiredOrUpdated = true;
        }
      } else {
        // Superó las 24 horas -> desaparece automáticamente por quedar fuera de ventana
        hadExpiredOrUpdated = true;
      }
    });

    if (hadExpiredOrUpdated) {
      localStorage.setItem(FIELD_REPORTS_STORAGE_KEY, JSON.stringify(validReports));
    }

    return validReports;
  } catch {
    return {};
  }
}

export function saveFieldReport(report: FieldReportOverride): Record<string, FieldReportOverride> {
  const nowMs = Date.now();
  const normalized = withExpirationTimestamps(report, nowMs);
  try {
    const current = getFieldReports();
    const updated: Record<string, FieldReportOverride> = { ...current };
    if (!isFieldReportExpired(normalized, nowMs)) {
      updated[normalized.municipalityId] = normalized;
    }
    localStorage.setItem(FIELD_REPORTS_STORAGE_KEY, JSON.stringify(updated));
    localStorage.setItem(FIELD_REPORTS_SEEDED_KEY, 'true');
    return updated;
  } catch {
    return { [normalized.municipalityId]: normalized };
  }
}

export function saveBulkFieldReports(
  reports: FieldReportOverride[],
  replaceExisting: boolean = false
): Record<string, FieldReportOverride> {
  const nowMs = Date.now();
  try {
    const current = replaceExisting ? {} : getFieldReports();
    const updated: Record<string, FieldReportOverride> = { ...current };
    reports.forEach((rep) => {
      const normalized = withExpirationTimestamps(rep, nowMs);
      if (!isFieldReportExpired(normalized, nowMs)) {
        updated[normalized.municipalityId] = normalized;
      }
    });
    localStorage.setItem(FIELD_REPORTS_STORAGE_KEY, JSON.stringify(updated));
    localStorage.setItem(FIELD_REPORTS_SEEDED_KEY, 'true');
    return updated;
  } catch {
    const fallback: Record<string, FieldReportOverride> = {};
    reports.forEach((rep) => {
      const normalized = withExpirationTimestamps(rep, nowMs);
      if (!isFieldReportExpired(normalized, nowMs)) {
        fallback[normalized.municipalityId] = normalized;
      }
    });
    return fallback;
  }
}

export function removeFieldReport(municipalityId: string): Record<string, FieldReportOverride> {
  try {
    const current = getFieldReports();
    delete current[municipalityId];
    localStorage.setItem(FIELD_REPORTS_STORAGE_KEY, JSON.stringify(current));
    localStorage.setItem(FIELD_REPORTS_SEEDED_KEY, 'true');
    return current;
  } catch {
    return {};
  }
}

export function clearAllFieldReports(): Record<string, FieldReportOverride> {
  try {
    localStorage.setItem(FIELD_REPORTS_STORAGE_KEY, JSON.stringify({}));
    localStorage.setItem(FIELD_REPORTS_SEEDED_KEY, 'true');
    return {};
  } catch {
    return {};
  }
}

// Normaliza texto para emparejar nombres de municipios desde archivos Excel (sin tildes, abreviaturas comunes, etc.)
export function normalizeMunicipalityString(str: string): string {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\bgral\.?\b/g, 'general')
    .replace(/\bcnel\.?\b/g, 'coronel')
    .replace(/\binte\.?\b/g, 'intendente')
    .replace(/\bing\.?\b/g, 'ingeniero')
    .replace(/\bgdor\.?\b/g, 'gobernador')
    .replace(/\bcol\.?\b/g, 'colonia')
    .replace(/\bsta\.?\b/g, 'santa')
    .replace(/\b25 de mayo\b/g, 'veinticinco de mayo')
    .replace(/[^a-z0-9]/g, '');
}

export function matchMunicipalityFromText(
  rawName: string,
  municipalities: Municipality[]
): Municipality | undefined {
  const norm = normalizeMunicipalityString(rawName);
  if (!norm) return undefined;

  // 1. Coincidencia exacta por nombre o ID normalizado
  const exact = municipalities.find(
    (m) =>
      normalizeMunicipalityString(m.nombre) === norm ||
      normalizeMunicipalityString(m.id) === norm ||
      normalizeMunicipalityString(m.cabecera) === norm
  );
  if (exact) return exact;

  // 2. Coincidencia parcial contenida
  return municipalities.find((m) => {
    const mNorm = normalizeMunicipalityString(m.nombre);
    return mNorm.includes(norm) || norm.includes(mNorm);
  });
}

// Evalúa la matriz integrada de umbrales hidrometeorológicos (Precipitación + Ráfagas de Viento)
export function evaluateRisk(metrics: WeatherMetrics): RiskEvaluation {
  const r24 = metrics.rainPast24h;
  const r72 = metrics.rainForecast72h;
  const peak = Math.max(metrics.peakHourlyForecast, metrics.peakPast24h);
  const windMax = Math.max(metrics.maxWindGusts, metrics.maxWindPast24h);

  // 1. Nivel de severidad por Lluvia (0=Verde, 1=Amarillo, 2=Naranja, 3=Rojo)
  let rainRank = 0;
  if (r24 >= 70 || r72 >= 100 || peak >= 50) {
    rainRank = 3;
  } else if ((r24 >= 40 && r24 < 70) || (r72 >= 60 && r72 < 100) || peak >= 35) {
    rainRank = 2;
  } else if ((r24 >= 15 && r24 < 40) || (r72 >= 20 && r72 < 60) || peak >= 20) {
    rainRank = 1;
  }

  // 2. Nivel de severidad por Viento / Ráfagas (0=Verde, 1=Amarillo, 2=Naranja, 3=Rojo)
  // Umbrales SMN / Defensa Civil La Pampa para ráfagas a 10m:
  // Amarillo: 50 a 69.9 km/h | Naranja: 70 a 89.9 km/h | Rojo: >= 90 km/h
  let windRank = 0;
  if (windMax >= 90) {
    windRank = 3;
  } else if (windMax >= 70) {
    windRank = 2;
  } else if (windMax >= 50) {
    windRank = 1;
  }

  const finalRank = Math.max(rainRank, windRank);

  let riskTrigger: RiskTriggerType = 'NORMAL';
  if (rainRank > 0 && windRank > 0) {
    riskTrigger = 'COMBINADO (LLUVIA + VIENTO)';
  } else if (rainRank > 0) {
    riskTrigger = 'PLUVIOMÉTRICO';
  } else if (windRank > 0) {
    riskTrigger = 'EÓLICO (VIENTO)';
  }

  // 1. Criterio ROJO (Peligro / Emergencia)
  if (finalRank === 3) {
    const impactDesc =
      riskTrigger === 'EÓLICO (VIENTO)'
        ? `Ráfagas destructivas superiores a 90 km/h (${windMax} km/h). Alto riesgo de voladura de techos, caída de árboles, postes y corte de suministro eléctrico.`
        : riskTrigger === 'COMBINADO (LLUVIA + VIENTO)'
        ? `Temporal severo combinado: lluvias críticas (${r24} mm en 24h) e intensas ráfagas (${windMax} km/h). Riesgo de inundación generalizada, caída de tendidos y anegamiento severo.`
        : 'Inundaciones generalizadas, colapso de sumideros urbanos y desborde inminente de arroyos. Evacuaciones preventivas necesarias.';

    return {
      level: 'ROJO',
      colorHex: '#DC2626',
      severityRank: 3,
      badge: 'Peligro / Emergencia',
      riskTrigger,
      impact: impactDesc,
      operationalAction: 'Activación inmediata del COE (Comité de Operaciones de Emergencia), alistamiento de centros de evacuados, cuadrillas eléctricas y rescate.'
    };
  }

  // 2. Criterio NARANJA (Preparación / Alerta)
  if (finalRank === 2) {
    const impactDesc =
      riskTrigger === 'EÓLICO (VIENTO)'
        ? `Ráfagas fuertes entre 70 y 90 km/h (máx. ${windMax} km/h). Posible caída de ramas de gran porte, cartelería, afectación de líneas de media tensión y polvo en suspensión en rutas.`
        : riskTrigger === 'COMBINADO (LLUVIA + VIENTO)'
        ? `Tormenta con lluvias fuertes (${r24} mm en 24h) y ráfagas severas (${windMax} km/h). Desborde pluvial, saturación del suelo y riesgo de caída de arbolado sobre calzada.`
        : 'Desborde pluvial de canales y zanjas, anegamientos severos en vías principales y saturación hídrica del suelo.';

    return {
      level: 'NARANJA',
      colorHex: '#EA580C',
      severityRank: 2,
      badge: 'Preparación / Alerta',
      riskTrigger,
      impact: impactDesc,
      operationalAction: 'Alistamiento de cuadrillas de Defensa Civil y Arbolado Urbano, inspección de compuertas/bombas pluviales y guardia activa.'
    };
  }

  // 3. Criterio AMARILLO (Atención / Vigilancia)
  if (finalRank === 1) {
    const impactDesc =
      riskTrigger === 'EÓLICO (VIENTO)'
        ? `Ráfagas intensas de ${windMax} km/h (umbral >= 50 km/h). Reducción de estabilidad vehicular en rutas, voladura de objetos sueltos y ramas menores.`
        : riskTrigger === 'COMBINADO (LLUVIA + VIENTO)'
        ? `Precipitaciones moderadas combinadas con ráfagas de ${windMax} km/h. Aniegos temporarios en zonas bajas y precaución por viento en vía pública.`
        : 'Aniegos temporarios en pasos bajo nivel y zonas bajas urbanas. Disminución de adherencia en calzadas.';

    return {
      level: 'AMARILLO',
      colorHex: '#EAB308',
      severityRank: 1,
      badge: 'Atención / Vigilancia',
      riskTrigger,
      impact: impactDesc,
      operationalAction: 'Vigilancia preventiva de ráfagas y radares meteorológicos, limpieza de bocas de tormenta y aseguramiento de objetos en altura.'
    };
  }

  // 4. Criterio VERDE (Sin riesgo / Normal)
  return {
    level: 'VERDE',
    colorHex: '#16A34A',
    severityRank: 0,
    badge: 'Normal / Sin Riesgo',
    riskTrigger: 'NORMAL',
    impact: 'Condiciones hidrometeorológicas y eólicas estables (lluvia < 15 mm y ráfagas < 50 km/h) sin riesgo operativo.',
    operationalAction: 'Régimen ordinario de vigilancia y mantenimiento regular de los sistemas de drenaje y arbolado.'
  };
}

// Calcula el perfil compuesto de humedad volumétrica (0–28 cm) en m³/m³
export function computeCompositeSoilMoisture(
  sm0to7: number | null,
  sm7to28: number | null
): number | null {
  if (sm0to7 !== null && sm7to28 !== null) {
    return Math.round((sm0to7 * 0.4 + sm7to28 * 0.6) * 1000) / 1000;
  }
  return sm0to7 ?? sm7to28 ?? null;
}

// Calcula el nivel de saturación del suelo combinando lluvia acumulada 48h + humedad volumétrica real (Open-Meteo)
export function calculateSoilSaturationLevel(
  rainPast48h: number,
  sm0to7: number | null,
  sm7to28: number | null
): 'Seco / Infiltración plena' | 'Humedad moderada' | 'Saturado / Riesgo de anegamiento' {
  const composite = computeCompositeSoilMoisture(sm0to7, sm7to28);

  if (
    rainPast48h >= 40 ||
    (sm0to7 !== null && sm0to7 >= 0.36) ||
    (composite !== null && composite >= 0.34) ||
    (rainPast48h >= 25 && composite !== null && composite >= 0.28)
  ) {
    return 'Saturado / Riesgo de anegamiento';
  }

  if (
    rainPast48h >= 15 ||
    (composite !== null && composite >= 0.20) ||
    (sm0to7 !== null && sm0to7 >= 0.22)
  ) {
    return 'Humedad moderada';
  }

  return 'Seco / Infiltración plena';
}

// Decodificador oficial de códigos meteorológicos WMO (Open-Meteo current.weather_code)
export function decodeWmoWeatherCode(code: number | null | undefined): {
  label: string;
  isPrecipitating: boolean;
  isStorm: boolean;
} {
  if (code === null || code === undefined || Number.isNaN(Number(code))) {
    return { label: 'Sin dato actual', isPrecipitating: false, isStorm: false };
  }
  const c = Number(code);
  if (c === 0) return { label: 'Despejado', isPrecipitating: false, isStorm: false };
  if (c === 1) return { label: 'Mayormente despejado', isPrecipitating: false, isStorm: false };
  if (c === 2) return { label: 'Parcialmente nublado', isPrecipitating: false, isStorm: false };
  if (c === 3) return { label: 'Cubierto', isPrecipitating: false, isStorm: false };
  if (c === 45 || c === 48) return { label: 'Niebla / neblina', isPrecipitating: false, isStorm: false };
  if (c >= 51 && c <= 55) return { label: 'Llovizna activa', isPrecipitating: true, isStorm: false };
  if (c === 56 || c === 57) return { label: 'Llovizna engelante', isPrecipitating: true, isStorm: false };
  if (c === 61) return { label: 'Lluvia débil', isPrecipitating: true, isStorm: false };
  if (c === 63) return { label: 'Lluvia moderada', isPrecipitating: true, isStorm: false };
  if (c === 65) return { label: 'Lluvia fuerte', isPrecipitating: true, isStorm: false };
  if (c === 66 || c === 67) return { label: 'Lluvia engelante', isPrecipitating: true, isStorm: false };
  if (c >= 71 && c <= 77) return { label: 'Precipitación invernal', isPrecipitating: true, isStorm: false };
  if (c === 80) return { label: 'Chaparrones débiles', isPrecipitating: true, isStorm: false };
  if (c === 81) return { label: 'Chaparrones moderados', isPrecipitating: true, isStorm: false };
  if (c === 82) return { label: 'Chaparrones intensos', isPrecipitating: true, isStorm: false };
  if (c === 85 || c === 86) return { label: 'Chaparrones invernales', isPrecipitating: true, isStorm: false };
  if (c === 95) return { label: 'Tormenta eléctrica', isPrecipitating: true, isStorm: true };
  if (c === 96 || c === 99) return { label: 'Tormenta con granizo', isPrecipitating: true, isStorm: true };
  return { label: 'Condición variable', isPrecipitating: false, isStorm: false };
}

// Procesa respuesta cruda de Open-Meteo
export function processOpenMeteoResponse(municipality: Municipality, raw: any): MunicipalityStatus {
  const hourly = raw?.hourly;
  const current = raw?.current;
  const times: string[] = hourly?.time || [];
  const precip: number[] = hourly?.precipitation || [];
  const probs: number[] = hourly?.precipitation_probability || [];
  const gusts: number[] = hourly?.wind_gusts_10m || [];
  const soil0to7Arr: (number | null)[] = hourly?.soil_moisture_0_to_7cm || [];
  const soil7to28Arr: (number | null)[] = hourly?.soil_moisture_7_to_28cm || [];

  const hourlyPoints: HourlyPoint[] = [];

  for (let i = 0; i < times.length; i++) {
    // Las primeras 48 horas corresponden a past_hours=48
    const isPast = i < 48;
    const rawSm0 = soil0to7Arr[i];
    const rawSm7 = soil7to28Arr[i];
    hourlyPoints.push({
      time: times[i],
      precipitation: Number(precip[i] || 0),
      precipitationProbability: Number(probs[i] || 0),
      windGusts: Number(gusts[i] || 0),
      soilMoisture0to7cm: rawSm0 !== null && rawSm0 !== undefined && !isNaN(Number(rawSm0)) ? Math.round(Number(rawSm0) * 1000) / 1000 : null,
      soilMoisture7to28cm: rawSm7 !== null && rawSm7 !== undefined && !isNaN(Number(rawSm7)) ? Math.round(Number(rawSm7) * 1000) / 1000 : null,
      isPast
    });
  }

  const pastSlice = hourlyPoints.slice(0, 48);
  const futureSlice = hourlyPoints.slice(48, 48 + 72);

  // Último valor observado real de humedad volumétrica del suelo (m³/m³)
  const latestPastSm0 = [...pastSlice].reverse().find((pt) => pt.soilMoisture0to7cm !== null && pt.soilMoisture0to7cm !== undefined)?.soilMoisture0to7cm ?? null;
  const latestPastSm7 = [...pastSlice].reverse().find((pt) => pt.soilMoisture7to28cm !== null && pt.soilMoisture7to28cm !== undefined)?.soilMoisture7to28cm ?? null;
  const soilMoisture0to7cm = latestPastSm0;
  const soilMoisture7to28cm = latestPastSm7;
  const soilMoistureComposite = computeCompositeSoilMoisture(soilMoisture0to7cm, soilMoisture7to28cm);

  // --- ANÁLISIS HISTÓRICO OBSERVADO (Últimas 24h y 48h) ---
  const past24Slice = pastSlice.slice(-24);
  const rainPast24h = Math.round(past24Slice.reduce((acc, curr) => acc + curr.precipitation, 0) * 10) / 10;
  const rainPast48h = Math.round(pastSlice.reduce((acc, curr) => acc + curr.precipitation, 0) * 10) / 10;

  // Pico máximo de lluvia y de viento ocurrido en las últimas 24 horas
  let peakPast24h = 0;
  let peakPast24hTime = 'Sin registros de lluvia';
  let maxWindPast24h = 0;
  let maxWindPast24hTime = 'S/D';

  past24Slice.forEach((pt) => {
    if (pt.precipitation > peakPast24h) {
      peakPast24h = pt.precipitation;
      try {
        const d = new Date(pt.time);
        peakPast24hTime = `${d.getHours().toString().padStart(2, '0')}:00 hs`;
      } catch {
        peakPast24hTime = pt.time;
      }
    }
    if (pt.windGusts > maxWindPast24h) {
      maxWindPast24h = pt.windGusts;
      try {
        const d = new Date(pt.time);
        maxWindPast24hTime = `${d.getHours().toString().padStart(2, '0')}:00 hs`;
      } catch {
        maxWindPast24hTime = pt.time;
      }
    }
  });

  // Nivel de Saturación del Suelo (combinando lluvia 48h + humedad volumétrica real Open-Meteo)
  const soilSaturationLevel = calculateSoilSaturationLevel(
    rainPast48h,
    soilMoisture0to7cm,
    soilMoisture7to28cm
  );

  const soilNote =
    soilMoisture0to7cm !== null && soilMoisture7to28cm !== null
      ? ` Humedad real del suelo: ${soilMoisture0to7cm.toFixed(3)} m³/m³ (0–7 cm) y ${soilMoisture7to28cm.toFixed(3)} m³/m³ (7–28 cm).`
      : '';

  const windPastNote =
    maxWindPast24h >= 50
      ? ` Se registraron ráfagas intensas de hasta ${Math.round(maxWindPast24h * 10) / 10} km/h (${maxWindPast24hTime}).`
      : ` Viento máximo observado en 24h: ${Math.round(maxWindPast24h * 10) / 10} km/h.`;

  // Narrativa técnica clara y comprensible sobre lo que sucedió en las últimas 24 horas
  let past24hNarrative = '';
  if (rainPast24h === 0) {
    const soilSummary =
      soilSaturationLevel === 'Saturado / Riesgo de anegamiento'
        ? 'El perfil del suelo aún presenta alta carga hídrica superficial/subsuperficial.'
        : soilSaturationLevel === 'Humedad moderada'
        ? 'El perfil del suelo conserva humedad antecedente moderada.'
        : 'El perfil del suelo mantiene óptima capacidad de absorción e infiltración.';
    past24hNarrative = `Sin precipitaciones en las últimas 24 horas. ${soilSummary}${soilNote}${windPastNote}`;
  } else if (rainPast24h < 15) {
    past24hNarrative = `Precipitaciones leves acumuladas de ${rainPast24h} mm (pico de ${peakPast24h} mm/h a las ${peakPast24hTime}).${soilNote}${windPastNote}`;
  } else if (rainPast24h < 40) {
    past24hNarrative = `Lluvias moderadas acumuladas de ${rainPast24h} mm con intensidad máxima de ${peakPast24h} mm/h a las ${peakPast24hTime}.${soilNote}${windPastNote}`;
  } else {
    past24hNarrative = `Precipitaciones intensas con ${rainPast24h} mm acumulados y pico de ${peakPast24h} mm/h a las ${peakPast24hTime}. Suelo en saturación hídrica crítica.${soilNote}${windPastNote}`;
  }

  // --- VENTANAS DE PRONÓSTICO PREDICTIVO (24h, 48h y 72h) ---
  const future24Slice = futureSlice.slice(0, 24);
  const future48Slice = futureSlice.slice(0, 48);
  const future72Slice = futureSlice.slice(0, 72);

  const rainForecast24h = Math.round(future24Slice.reduce((acc, curr) => acc + curr.precipitation, 0) * 10) / 10;
  const rainForecast48h = Math.round(future48Slice.reduce((acc, curr) => acc + curr.precipitation, 0) * 10) / 10;
  const rainForecast72h = Math.round(future72Slice.reduce((acc, curr) => acc + curr.precipitation, 0) * 10) / 10;

  // Pico previsto en las 72h y ráfagas máximas asociadas
  let peakVal = 0;
  let peakTimeStr = 'Sin picos previstos';
  let maxGust = 0;
  let maxGustTimeStr = 'S/D';
  let maxProb = 0;

  future72Slice.forEach((pt) => {
    if (pt.precipitation > peakVal) {
      peakVal = pt.precipitation;
      try {
        const d = new Date(pt.time);
        peakTimeStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')} ${d.getHours().toString().padStart(2, '0')}:00 hs`;
      } catch {
        peakTimeStr = pt.time;
      }
    }
    if (pt.windGusts > maxGust) {
      maxGust = pt.windGusts;
      try {
        const d = new Date(pt.time);
        maxGustTimeStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')} ${d.getHours().toString().padStart(2, '0')}:00 hs`;
      } catch {
        maxGustTimeStr = pt.time;
      }
    }
    if (pt.precipitationProbability > maxProb) maxProb = pt.precipitationProbability;
  });

  // --- DETECCIÓN DE PRECIPITACIONES EN TIEMPO REAL (current + ventanas 3h) ---
  const rawCurrentPrecip =
    current?.precipitation !== undefined && current?.precipitation !== null
      ? Number(current.precipitation)
      : (pastSlice[pastSlice.length - 1]?.precipitation ?? 0);
  const rawCurrentRain = Number(current?.rain || 0);
  const rawCurrentShowers = Number(current?.showers || 0);
  const currentPrecipitation =
    Math.round(Math.max(rawCurrentPrecip, rawCurrentRain + rawCurrentShowers, 0) * 10) / 10;

  const currentWeatherCode =
    current?.weather_code !== undefined && current?.weather_code !== null && !Number.isNaN(Number(current.weather_code))
      ? Number(current.weather_code)
      : null;
  const decodedWmo = decodeWmoWeatherCode(currentWeatherCode);
  const isStormNow = decodedWmo.isStorm;
  const isRainingNow = currentPrecipitation > 0 || decodedWmo.isPrecipitating;
  const currentWeatherLabel =
    currentPrecipitation > 0 && !decodedWmo.isPrecipitating
      ? currentPrecipitation >= 5
        ? 'Lluvia intensa'
        : 'Precipitación activa'
      : decodedWmo.label;

  let currentObservedAt: string | undefined;
  if (current?.time) {
    try {
      const d = new Date(current.time);
      currentObservedAt = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')} hs`;
    } catch {
      currentObservedAt = String(current.time);
    }
  }

  const rainLast3h =
    Math.round(pastSlice.slice(-3).reduce((acc, curr) => acc + curr.precipitation, 0) * 10) / 10;
  const rainNext3h =
    Math.round(futureSlice.slice(0, 3).reduce((acc, curr) => acc + curr.precipitation, 0) * 10) / 10;

  const metrics: WeatherMetrics = {
    currentPrecipitation,
    currentWeatherCode,
    currentWeatherLabel,
    isRainingNow,
    isStormNow,
    rainLast3h,
    rainNext3h,
    currentObservedAt,
    rainPast24h,
    rainPast48h,
    peakPast24h: Math.round(peakPast24h * 10) / 10,
    peakPast24hTime,
    maxWindPast24h: Math.round(maxWindPast24h * 10) / 10,
    maxWindPast24hTime,
    past24hNarrative,
    soilMoisture0to7cm,
    soilMoisture7to28cm,
    soilMoistureComposite,
    soilSaturationLevel,
    rainForecast24h,
    rainForecast48h,
    rainForecast72h,
    peakHourlyForecast: Math.round(peakVal * 10) / 10,
    peakHourlyTime: peakTimeStr,
    maxWindGusts: Math.round(maxGust * 10) / 10,
    maxWindTime: maxGustTimeStr,
    maxProbPct: Math.round(maxProb)
  };

  const risk = evaluateRisk(metrics);

  return {
    municipality,
    metrics,
    risk,
    hourlySeries: hourlyPoints,
    updatedAt: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    isSimulated: false
  };
}

// Aplica un reporte oficial en terreno (Pluviómetro Municipal / Defensa Civil) sobre el estado del municipio
export function applyFieldReportToStatus(
  status: MunicipalityStatus,
  report?: FieldReportOverride
): MunicipalityStatus {
  if (!report || isFieldReportExpired(report)) return status;

  const normalizedReport = withExpirationTimestamps(report);
  const openMeteoRain24h = status.fieldReport?.openMeteoRain24h ?? status.metrics.rainPast24h;
  const openMeteoWind24h = status.fieldReport?.openMeteoWind24h ?? status.metrics.maxWindPast24h;

  const rainPast24h = normalizedReport.rainPast24h;
  const rainPast48h = Math.round(Math.max(status.metrics.rainPast48h, rainPast24h) * 10) / 10;
  const peakPast24h = normalizedReport.peakPast24h ?? Math.round(Math.max(status.metrics.peakPast24h, rainPast24h * 0.45) * 10) / 10;
  const maxWindPast24h = normalizedReport.maxWindPast24h;

  const soilSaturationLevel = calculateSoilSaturationLevel(
    rainPast48h,
    status.metrics.soilMoisture0to7cm,
    status.metrics.soilMoisture7to28cm
  );

  const past24hNarrative = `[REPORTE OFICIAL EN TERRENO - ${normalizedReport.source}]: Se registraron ${rainPast24h} mm en las últimas 24h (pico estimado de ${peakPast24h} mm/h) y ráfagas de hasta ${maxWindPast24h} km/h. ${
    normalizedReport.notes || ''
  } (Vigencia automática de 24h; la grilla satelital Open-Meteo estimaba ${openMeteoRain24h} mm).`;

  const updatedMetrics: WeatherMetrics = {
    ...status.metrics,
    rainPast24h,
    rainPast48h,
    peakPast24h,
    peakPast24hTime: 'Pluviómetro Local',
    maxWindPast24h,
    maxWindPast24hTime: 'Anemómetro Local',
    soilSaturationLevel,
    past24hNarrative
  };

  // Ajustar las últimas horas de la serie temporal para que el gráfico refleje el núcleo convectivo real medido en tierra
  const updatedSeries = status.hourlySeries.map((pt, idx) => {
    if (idx === 45) {
      return { ...pt, precipitation: Math.round(rainPast24h * 0.25 * 10) / 10, windGusts: Math.max(pt.windGusts, Math.round(maxWindPast24h * 0.85)) };
    }
    if (idx === 46) {
      return { ...pt, precipitation: peakPast24h, windGusts: Math.max(pt.windGusts, maxWindPast24h) };
    }
    if (idx === 47) {
      const rem = Math.max(0, rainPast24h - Math.round(rainPast24h * 0.25 * 10) / 10 - peakPast24h);
      return { ...pt, precipitation: Math.round(rem * 10) / 10, windGusts: Math.max(pt.windGusts, Math.round(maxWindPast24h * 0.75)) };
    }
    return pt;
  });

  const updatedRisk = evaluateRisk(updatedMetrics);

  return {
    ...status,
    metrics: updatedMetrics,
    risk: updatedRisk,
    hourlySeries: updatedSeries,
    fieldReport: {
      ...normalizedReport,
      openMeteoRain24h,
      openMeteoWind24h
    }
  };
}

// Consulta multicoordenada a Open-Meteo en tiempo real para las localidades de La Pampa + fusión con Reportes de Campo
export async function fetchAllLiveMunicipalities(
  municipalities: Municipality[]
): Promise<{ statuses: MunicipalityStatus[]; responseTimeMs: number }> {
  const t0 = performance.now();
  const batchSize = 40; // 2 lotes de 40 cubren la totalidad de las 80 localidades de La Pampa
  const allResults: MunicipalityStatus[] = [];
  const fieldReports = getFieldReports();

  const batchPromises: Promise<MunicipalityStatus[]>[] = [];

  for (let i = 0; i < municipalities.length; i += batchSize) {
    const chunk = municipalities.slice(i, i + batchSize);
    const lats = chunk.map(m => m.lat).join(',');
    const lons = chunk.map(m => m.lon).join(',');
    const url = `${OPEN_METEO_URL}?latitude=${lats}&longitude=${lons}&current=precipitation,rain,showers,weather_code,wind_gusts_10m&hourly=precipitation,precipitation_probability,wind_gusts_10m,soil_moisture_0_to_7cm,soil_moisture_7_to_28cm&past_hours=48&forecast_hours=72&timezone=America%2FArgentina%2FBuenos_Aires`;

    const promise = fetch(url)
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        const arrayData = Array.isArray(data) ? data : [data];
        return chunk.map((m, idx) => {
          const baseStatus = processOpenMeteoResponse(m, arrayData[idx]);
          return applyFieldReportToStatus(baseStatus, fieldReports[m.id]);
        });
      })
      .catch((err) => {
        console.warn(`Error en lote Open-Meteo (${i} a ${i + batchSize}):`, err);
        return chunk.map(m => {
          const baseStatus = processOpenMeteoResponse(m, {});
          return applyFieldReportToStatus(baseStatus, fieldReports[m.id]);
        });
      });

    batchPromises.push(promise);
  }

  const settledBatches = await Promise.all(batchPromises);
  settledBatches.forEach(batch => {
    allResults.push(...batch);
  });

  const responseTimeMs = Math.round(performance.now() - t0);
  return { statuses: allResults, responseTimeMs };
}

// Consulta directa individual
export async function fetchMunicipalityWeather(municipality: Municipality): Promise<MunicipalityStatus> {
  const url = `${OPEN_METEO_URL}?latitude=${municipality.lat}&longitude=${municipality.lon}&current=precipitation,rain,showers,weather_code,wind_gusts_10m&hourly=precipitation,precipitation_probability,wind_gusts_10m,soil_moisture_0_to_7cm,soil_moisture_7_to_28cm&past_hours=48&forecast_hours=72&timezone=America%2FArgentina%2FBuenos_Aires`;

  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Error en API Open-Meteo HTTP ${resp.status}`);
  }
  const data = await resp.json();
  return processOpenMeteoResponse(municipality, data);
}

// Formateador oficial de comunicados para redes y mensajería
export function generateCommunicationText(
  status: MunicipalityStatus,
  channel: 'whatsapp' | 'telegram'
): string {
  const { municipality, metrics, risk } = status;
  const level = risk.level;

  const headerEmoji = {
    ROJO: '🚨🔴 [ALERTA ROJA - MÁXIMA GRAVEDAD] 🔴🚨',
    NARANJA: '⚠️🟠 [ALERTA NARANJA - PREPARACIÓN] 🟠⚠️',
    AMARILLO: '🟡 [ALERTA AMARILLA - ATENCIÓN] 🟡',
    VERDE: '🟢 [CONDICIÓN VERDE - NORMALIDAD] 🟢'
  }[level];

  const nowStr = new Date().toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  let recs: string[] = [];
  if (level === 'ROJO') {
    recs = [
      '⛔ PERMANEZCA EN LUGAR SEGURO. Prohibido transitar en vehículos o a pie.',
      '🚫 NO cruzar arroyos crecidos, pasos bajo nivel ni calles anegadas.',
      '🔌 Corte el suministro eléctrico y gas si el agua ingresa a la vivienda.',
      '📦 Prepare mochila de emergencia (documentación, linterna, radio, botiquín).',
      '📞 Respete estrictamente las indicaciones de evacuación de Defensa Civil.'
    ];
  } else if (level === 'NARANJA') {
    recs = [
      '🏠 Evite salir a la vía pública durante el pico de precipitación.',
      '🗑️ NO sacar residuos ni depositar ramas sobre conductos pluviales.',
      '🚗 Desplace vehículos de áreas bajas a zonas altas y seguras.',
      '🪟 Asegure chapas, macetas, toldos y elementos sueltos en balcones/techos.',
      '⚠️ Mantenga distancia prudencial de frenado si debe circular obligatoriamente.'
    ];
  } else if (level === 'AMARILLO') {
    recs = [
      '👀 Manténgase informado a través de los canales oficiales de Defensa Civil.',
      '🧹 Verifique y limpie canaletas, bajantes y rejillas de patios.',
      '⚡ Evite transitar por sectores con antecedentes de aniegos menores.',
      '🌳 No guarecerse bajo árboles añosos o tendido eléctrico durante tormentas.'
    ];
  } else {
    recs = [
      '✅ Sistema pluvial funcionando normalmente.',
      '♻️ Respete los horarios reglamentarios de recolección de residuos.'
    ];
  }

  const recsFormatted = recs.map(r => `• ${r}`).join('\n');

  const sourceLabel = status.fieldReport
    ? `REPORTE LOCAL (${status.fieldReport.source})`
    : 'OPEN-METEO (Telemetría Satelital + Pronóstico)';

  const soilTelemetryLine =
    metrics.soilMoisture0to7cm !== null && metrics.soilMoisture7to28cm !== null
      ? ` (${metrics.soilMoisture0to7cm.toFixed(3)} m³/m³ en 0–7 cm · ${metrics.soilMoisture7to28cm.toFixed(3)} m³/m³ en 7–28 cm)`
      : '';

  if (channel === 'telegram') {
    return `<b>${headerEmoji}</b>
<b>SISTEMA DE ALERTA TEMPRANA PLUVIOMÉTRICA Y EÓLICA (SATP-LP)</b>
<i>Provincia de La Pampa · Reporte Oficial en Tiempo Real</i>
━━━━━━━━━━━━━━━━━━━━━
📍 <b>Localidad:</b> ${municipality.nombre} (${municipality.zona} · ${municipality.cabecera})
💧 <b>Cuenca Hidrológica:</b> ${municipality.cuenca}
📡 <b>Fuente Datos 24h:</b> ${sourceLabel}
⚡ <b>Factor de Riesgo:</b> ${risk.riskTrigger}
🕒 <b>Emisión:</b> ${nowStr} hs

📊 <b>HISTORIAL OBSERVADO (Últimas 24h):</b>
• Lluvia caída en 24h: <b>${metrics.rainPast24h} mm</b> (Acumulado 48h: ${metrics.rainPast48h} mm)
• Pico máximo de lluvia: <b>${metrics.peakPast24h} mm/h</b> (${metrics.peakPast24hTime})
• Ráfaga máxima registrada (24h): <b>${metrics.maxWindPast24h} km/h</b> (${metrics.maxWindPast24hTime})
• Estado del suelo: <b>${metrics.soilSaturationLevel}</b>${soilTelemetryLine}
ℹ️ <i>${metrics.past24hNarrative}</i>

🔮 <b>VENTANAS DE PRONÓSTICO PREDICTIVO (Open-Meteo):</b>
• Pronóstico próximas 24 horas: <b>${metrics.rainForecast24h} mm</b>
• Pronóstico acumulado a 48 horas: <b>${metrics.rainForecast48h} mm</b>
• Pronóstico acumulado a 72 horas: <b>${metrics.rainForecast72h} mm</b>
• Pico horario máximo previsto: <b>${metrics.peakHourlyForecast} mm/h</b> (${metrics.peakHourlyTime})
• Ráfagas máximas previstas (72h): <b>${metrics.maxWindGusts} km/h</b> (${metrics.maxWindTime})
• Probabilidad de lluvias: <b>${metrics.maxProbPct}%</b>

⚠️ <b>IMPACTO ESTIMADO EN TERRITORIO:</b>
${risk.impact}

📋 <b>RECOMENDACIONES OFICIALES A LA POBLACIÓN:</b>
${recsFormatted}

🚨 <b>LÍNEAS DE ASISTENCIA Y CONTACTO DIRECTO (LA PAMPA):</b>
☎️ <b>Defensa Civil:</b> 103
🚑 <b>SEM (Emergencias Médicas):</b> 107
🚒 <b>Bomberos:</b> 100
👮 <b>Policía de La Pampa:</b> 101
━━━━━━━━━━━━━━━━━━━━━
<i>Dirección General de Defensa Civil · Provincia de La Pampa · SATP-LP</i>`;
  }

  return `*${headerEmoji}*
*SISTEMA DE ALERTA TEMPRANA PLUVIOMÉTRICA Y EÓLICA (SATP-LP)*
_Provincia de La Pampa · Reporte Oficial en Tiempo Real_
─────────────────────
📍 *Localidad:* ${municipality.nombre} (${municipality.zona} · ${municipality.cabecera})
💧 *Cuenca:* ${municipality.cuenca}
📡 *Fuente Datos 24h:* *${sourceLabel}*
⚡ *Factor Disparador:* *${risk.riskTrigger}*
🕒 *Fecha/Hora:* ${nowStr} hs

📊 *DIAGNÓSTICO OBSERVADO (ÚLTIMAS 24 HORAS):*
• Lluvia caída (24h): *${metrics.rainPast24h} mm* (Acumulado 48h: ${metrics.rainPast48h} mm)
• Pico de lluvia observado: *${metrics.peakPast24h} mm/h* (${metrics.peakPast24hTime})
• Ráfagas registradas (24h): *${metrics.maxWindPast24h} km/h* (${metrics.maxWindPast24hTime})
• Saturación del suelo: *${metrics.soilSaturationLevel}*${soilTelemetryLine}
ℹ️ _${metrics.past24hNarrative}_

🔮 *VENTANAS DE PRONÓSTICO PREDICTIVO (Open-Meteo):*
• Pronóstico próximas 24 horas: *${metrics.rainForecast24h} mm*
• Pronóstico acumulado a 48 horas: *${metrics.rainForecast48h} mm*
• Pronóstico acumulado a 72 horas: *${metrics.rainForecast72h} mm*
• Pico horario previsto: *${metrics.peakHourlyForecast} mm/h* (${metrics.peakHourlyTime})
• Ráfagas máximas previstas (72h): *${metrics.maxWindGusts} km/h* (${metrics.maxWindTime})
• Probabilidad: *${metrics.maxProbPct}%*

⚠️ *IMPACTO ESPERADO:*
${risk.impact}

🛡️ *ACCIÓN OPERATIVA RECOMENDADA:*
${risk.operationalAction}

📋 *MEDIDAS DE AUTOPROTECCIÓN A LA POBLACIÓN:*
${recsFormatted}

🚨 *LÍNEAS DE EMERGENCIA EN LA PAMPA (Gratuitas):*
📞 Defensa Civil: *103*
🚑 SEM (Emergencias Médicas): *107*
🚒 Bomberos: *100*
👮 Policía de La Pampa: *101*
─────────────────────
_Difundir exclusivamente por canales oficiales de Defensa Civil La Pampa._`;
}

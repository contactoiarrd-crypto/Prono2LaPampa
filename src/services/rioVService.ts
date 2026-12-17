import { RioVStation, RioVStationSeverity, RioVSummary } from '../types/satp';

export const RIO_V_BASE_URL = 'https://contactoiarrd-crypto.github.io/sat-cuenca-rio-v/';
export const RIO_V_CSV_URL = `${RIO_V_BASE_URL}resumen_cruce_rio_v_triprovincial.csv`;
export const RIO_V_XLSX_URL = `${RIO_V_BASE_URL}sat_unificado_rio_v_triprovincial.xlsx`;

interface StationGeoMeta {
  lat: number;
  lon: number;
  distrito: string;
  basinOrder: number;
}

// Catálogo georreferenciado de respaldo (coordenadas oficiales INA de la Cuenca del Río V)
const STATION_GEO_CATALOG: Record<string, StationGeoMeta> = {
  'trapiche - hosteria el trapiche': { lat: -33.105833, lon: -66.063333, distrito: 'San Luis (Nacientes)', basinOrder: 1 },
  'quinto - dique villa mercedes': { lat: -33.653889, lon: -65.533611, distrito: 'San Luis (Cuenca Alta)', basinOrder: 2 },
  'quinto - av circunvalacion': { lat: -33.739167, lon: -65.376944, distrito: 'San Luis (Cuenca Alta)', basinOrder: 3 },
  'quinto - justo daract': { lat: -33.918611, lon: -65.151667, distrito: 'San Luis (Límite Cba)', basinOrder: 4 },
  'ao el aji - rn no35 y rn no7': { lat: -33.931111, lon: -64.396389, distrito: 'Córdoba (Afluente)', basinOrder: 5 },
  'quinto - r.n. 35': { lat: -34.216389, lon: -64.386111, distrito: 'Córdoba (Cuenca Media)', basinOrder: 6 },
  'quinto - canal devoto rp 4': { lat: -33.933056, lon: -63.449167, distrito: 'Córdoba (Derivación)', basinOrder: 7 },
  'laguna la margarita': { lat: -34.653333, lon: -63.723056, distrito: 'Córdoba / Límite LP', basinOrder: 8 },
  'quinto - rp no26': { lat: -34.762778, lon: -63.645, distrito: 'Córdoba / Ingreso LP', basinOrder: 9 }
};

function normalizeKey(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[º°]/g, 'o')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(str: string): string {
  return normalizeKey(str)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function parseNumber(val: string | number | undefined | null, fallback = 0): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (!val) return fallback;
  const cleaned = String(val).replace(',', '.').match(/-?\d+(\.\d+)?/);
  if (!cleaned) return fallback;
  const n = Number(cleaned[0]);
  return Number.isFinite(n) ? n : fallback;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function classifySeverity(
  estadoText: string,
  nivelActual: number,
  cotaAlerta: number,
  cotaEvac: number
): { severity: RioVStationSeverity; colorHex: string } {
  const norm = normalizeKey(estadoText);
  if (norm.includes('evac') || (cotaEvac > 0 && nivelActual >= cotaEvac)) {
    return { severity: 'EVACUACION', colorHex: '#ef4444' };
  }
  if (norm.includes('alerta') || (cotaAlerta > 0 && nivelActual >= cotaAlerta)) {
    return { severity: 'ALERTA', colorHex: '#f97316' };
  }
  if (norm.includes('precauc') || (cotaAlerta > 0 && nivelActual >= cotaAlerta * 0.72)) {
    return { severity: 'PRECAUCION', colorHex: '#f59e0b' };
  }
  return { severity: 'NORMAL', colorHex: '#10b981' };
}

interface RawHtmlHidroItem {
  nombre: string;
  rio?: string;
  distrito?: string;
  lat?: number;
  lon?: number;
  nivel_actual?: number;
  nivel_anterior?: number;
  variacion?: string;
  media_hist?: number;
  cota_alerta?: number;
  cota_evac?: number;
  margen_alerta?: number;
  tendencia?: string;
  estado?: string;
  fecha?: string;
  fuente?: string;
}

interface ExtractedHtmlMeta {
  bannerMessage: string;
  retentionState: string;
  transitWindowDays: string;
  transitDatesEstimate: string;
  hidroByKey: Record<string, RawHtmlHidroItem>;
}

function extractMetadataFromHtml(html: string): ExtractedHtmlMeta {
  const hidroByKey: Record<string, RawHtmlHidroItem> = {};

  // Extraer var datosHidro = [...];
  const hidroMatch = html.match(/var\s+datosHidro\s*=\s*(\[[\s\S]*?\]);/);
  if (hidroMatch && hidroMatch[1]) {
    try {
      const sanitized = hidroMatch[1].replace(/\bNaN\b/g, 'null');
      const parsed = JSON.parse(sanitized) as RawHtmlHidroItem[];
      for (const item of parsed) {
        if (item && item.nombre) {
          hidroByKey[normalizeKey(item.nombre)] = item;
        }
      }
    } catch {
      // Silencioso si el formato HTML cambia; el CSV sigue siendo la fuente principal
    }
  }

  // Extraer texto del banner superior
  const bannerMatch = html.match(/<div\s+class="banner"[^>]*>([\s\S]*?)<\/div>/i);
  const bannerMessage = bannerMatch
    ? bannerMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    : '';

  // Extraer estado de retención de Laguna La Margarita
  const retentionMatch = html.match(/RETENCI[ÓO]N[^<"]+/i);
  const retentionState = retentionMatch ? retentionMatch[0].trim() : '';

  // Extraer tiempo de tránsito y fechas estimadas
  const transitMatch = html.match(/(\d+\s*a\s*\d+\s*d[ií]as)/i);
  const transitWindowDays = transitMatch ? transitMatch[1] : '7 a 10 días';

  const datesMatch = html.match(/Ventana(?:\s+prevista)?[^:]*:\s*([0-9/]+\s+al\s+[0-9/]+)/i);
  const transitDatesEstimate = datesMatch ? datesMatch[1].trim() : '';

  return {
    bannerMessage,
    retentionState,
    transitWindowDays,
    transitDatesEstimate,
    hidroByKey
  };
}

function inferRetentionState(margaritaLevel: number): string {
  if (margaritaLevel >= 3.0) return 'DESBORDE / EVACUACIÓN ACTIVA';
  if (margaritaLevel >= 2.4) return 'RETENCIÓN CRÍTICA / DERRAME ACTIVO';
  if (margaritaLevel >= 1.65) return 'RETENCIÓN MEDIA ORDINARIA';
  return 'CAPACIDAD DE AMORTIGUACIÓN ALTA';
}

function inferTransitWindow(margaritaLevel: number): string {
  if (margaritaLevel >= 2.4) return '4 a 6 días';
  if (margaritaLevel >= 1.65) return '7 a 10 días';
  return '10 a 14 días';
}

export async function fetchRioVLiveData(): Promise<RioVSummary> {
  const cacheBust = `t=${Date.now()}`;

  const [csvRes, htmlRes] = await Promise.allSettled([
    fetch(`${RIO_V_CSV_URL}?${cacheBust}`),
    fetch(`${RIO_V_BASE_URL}?${cacheBust}`)
  ]);

  let csvText = '';
  if (csvRes.status === 'fulfilled' && csvRes.value.ok) {
    csvText = await csvRes.value.text();
  }

  let htmlMeta: ExtractedHtmlMeta = {
    bannerMessage: '',
    retentionState: '',
    transitWindowDays: '7 a 10 días',
    transitDatesEstimate: '',
    hidroByKey: {}
  };

  if (htmlRes.status === 'fulfilled' && htmlRes.value.ok) {
    const htmlText = await htmlRes.value.text();
    htmlMeta = extractMetadataFromHtml(htmlText);
  }

  if (!csvText && Object.keys(htmlMeta.hidroByKey).length === 0) {
    throw new Error('No se pudo conectar con la plataforma SAT Cuenca del Río V (GitHub Pages).');
  }

  const stations: RioVStation[] = [];
  const seenKeys = new Set<string>();

  if (csvText) {
    const cleanCsv = csvText.replace(/^\uFEFF/, '');
    const lines = cleanCsv.split(/\r?\n/).filter((l) => l.trim().length > 0);

    // Saltar cabecera (índice 0)
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      if (cols.length < 8) continue;

      const nombre = cols[0];
      const key = normalizeKey(nombre);
      seenKeys.add(key);

      const htmlItem = htmlMeta.hidroByKey[key];
      const geo = STATION_GEO_CATALOG[key];

      const nivelActual = parseNumber(cols[2], htmlItem?.nivel_actual ?? 0);
      const nivelAnterior = parseNumber(cols[3], htmlItem?.nivel_anterior ?? nivelActual);
      const variacionTexto = cols[4] || htmlItem?.variacion || '▬ +0.00 m';
      const variacionNum = Number((nivelActual - nivelAnterior).toFixed(2));
      const cotaAlerta = parseNumber(cols[5], htmlItem?.cota_alerta ?? 2.5);
      const cotaEvac = parseNumber(cols[6], htmlItem?.cota_evac ?? 3.2);
      const estado = cols[7] || htmlItem?.estado || 'Normal / Seguro';
      const meteoCercana = cols[8] || 'Sin estación asociada';
      const lluvia24hMm = parseNumber(cols[9], 0);
      const ventanaOndaLP = cols[10] || '7-10 d';

      const { severity, colorHex } = classifySeverity(estado, nivelActual, cotaAlerta, cotaEvac);
      const margenAlerta = Number((cotaAlerta - nivelActual).toFixed(2));
      const porcentajeAlerta = cotaAlerta > 0 ? Math.min(130, Math.round((nivelActual / cotaAlerta) * 100)) : 0;

      const tendencia =
        htmlItem?.tendencia ||
        (variacionNum > 0.05 ? 'Creciendo ▲' : variacionNum < -0.05 ? 'Bajando ▼' : 'Estable ▬');

      stations.push({
        id: slugify(nombre),
        nombre,
        rio: cols[1] || htmlItem?.rio || 'Río Quinto',
        distrito: htmlItem?.distrito || geo?.distrito || 'Cuenca Río V',
        lat: htmlItem?.lat ?? geo?.lat ?? -34.3,
        lon: htmlItem?.lon ?? geo?.lon ?? -64.2,
        basinOrder: geo?.basinOrder ?? 50 + i,
        nivelActual,
        nivelAnterior,
        variacionTexto,
        variacionNum,
        mediaHistorica: typeof htmlItem?.media_hist === 'number' ? htmlItem.media_hist : null,
        cotaAlerta,
        cotaEvac,
        margenAlerta,
        porcentajeAlerta,
        estado,
        severity,
        tendencia,
        colorHex,
        meteoCercana,
        lluvia24hMm,
        ventanaOndaLP,
        fechaMedicion: htmlItem?.fecha || 'Actualización diaria SAT Río V',
        fuente: htmlItem?.fuente || 'INA'
      });
    }
  }

  // Si hubo estaciones en HTML que no aparecieron en CSV (por ejemplo, si el CSV falla temporalmente)
  for (const [key, item] of Object.entries(htmlMeta.hidroByKey)) {
    if (seenKeys.has(key)) continue;
    const geo = STATION_GEO_CATALOG[key];
    const nivelActual = parseNumber(item.nivel_actual, 0);
    const nivelAnterior = parseNumber(item.nivel_anterior, nivelActual);
    const cotaAlerta = parseNumber(item.cota_alerta, 2.5);
    const cotaEvac = parseNumber(item.cota_evac, 3.2);
    const estado = item.estado || 'Normal / Seguro';
    const { severity, colorHex } = classifySeverity(estado, nivelActual, cotaAlerta, cotaEvac);
    const variacionNum = Number((nivelActual - nivelAnterior).toFixed(2));

    stations.push({
      id: slugify(item.nombre),
      nombre: item.nombre,
      rio: item.rio || 'Río Quinto',
      distrito: item.distrito || geo?.distrito || 'Cuenca Río V',
      lat: item.lat ?? geo?.lat ?? -34.3,
      lon: item.lon ?? geo?.lon ?? -64.2,
      basinOrder: geo?.basinOrder ?? 99,
      nivelActual,
      nivelAnterior,
      variacionTexto: item.variacion || '▬ +0.00 m',
      variacionNum,
      mediaHistorica: typeof item.media_hist === 'number' ? item.media_hist : null,
      cotaAlerta,
      cotaEvac,
      margenAlerta: Number((cotaAlerta - nivelActual).toFixed(2)),
      porcentajeAlerta: cotaAlerta > 0 ? Math.min(130, Math.round((nivelActual / cotaAlerta) * 100)) : 0,
      estado,
      severity,
      tendencia: item.tendencia || 'Estable ▬',
      colorHex,
      meteoCercana: 'Red Triprovincial',
      lluvia24hMm: 0,
      ventanaOndaLP: '7-10 d',
      fechaMedicion: item.fecha || 'Actualización SAT Río V',
      fuente: item.fuente || 'INA'
    });
  }

  // Ordenar desde nacientes (San Luis) hasta el ingreso al norte de La Pampa
  stations.sort((a, b) => a.basinOrder - b.basinOrder);

  const margaritaStation =
    stations.find((s) => normalizeKey(s.nombre).includes('margarita')) || null;

  const alertCount = stations.filter((s) => s.severity === 'ALERTA' || s.severity === 'EVACUACION').length;
  const precautionCount = stations.filter((s) => s.severity === 'PRECAUCION').length;
  const growingStations = stations.filter((s) => s.variacionNum >= 0.15 || s.tendencia.toLowerCase().includes('creciendo'));

  let overallStatus: RioVStationSeverity = 'NORMAL';
  let overallLabel = 'NORMAL / SEGURO';
  if (stations.some((s) => s.severity === 'EVACUACION')) {
    overallStatus = 'EVACUACION';
    overallLabel = 'EVACUACIÓN ACTIVA';
  } else if (stations.some((s) => s.severity === 'ALERTA')) {
    overallStatus = 'ALERTA';
    overallLabel = 'ALERTA HIDROLÓGICA';
  } else if (precautionCount > 0 || growingStations.length > 0) {
    overallStatus = 'PRECAUCION';
    overallLabel = 'PRECAUCIÓN EN CUENCA';
  }

  const retentionState =
    htmlMeta.retentionState ||
    (margaritaStation ? inferRetentionState(margaritaStation.nivelActual) : 'SEGUIMIENTO ACTIVO');

  const transitWindowDays =
    htmlMeta.transitWindowDays ||
    (margaritaStation ? inferTransitWindow(margaritaStation.nivelActual) : '7 a 10 días');

  const fallbackBanner = margaritaStation
    ? `Laguna La Margarita en ${margaritaStation.nivelActual.toFixed(2)} m (${margaritaStation.estado}). Ventana de onda hacia el norte de La Pampa: ${transitWindowDays}.`
    : `Monitoreo en vivo de ${stations.length} estaciones hidrológicas INA de la Cuenca del Río V.`;

  const maxRain24hMm = stations.reduce((acc, s) => Math.max(acc, s.lluvia24hMm), 0);

  return {
    stations,
    overallStatus,
    overallLabel,
    bannerMessage: htmlMeta.bannerMessage || fallbackBanner,
    margaritaStation,
    retentionState,
    transitWindowDays,
    transitDatesEstimate: htmlMeta.transitDatesEstimate,
    precautionCount,
    alertCount,
    growingStations,
    maxRain24hMm,
    fetchedAt: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    sourceUrl: RIO_V_BASE_URL,
    csvUrl: RIO_V_CSV_URL,
    xlsxUrl: RIO_V_XLSX_URL,
    isLive: true
  };
}

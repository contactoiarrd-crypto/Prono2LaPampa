import React, { useMemo, useState } from 'react';
import { MunicipalityStatus, RioVSummary } from '../types/satp';
import {
  FileText,
  Download,
  FileSpreadsheet,
  Copy,
  Check,
  X,
  ShieldAlert,
  MapPin,
  TrendingUp,
  History,
  Waves,
  ExternalLink
} from 'lucide-react';

interface ProvincialExecutiveReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  statuses: MunicipalityStatus[];
  lastFetchTime: string;
  rioVData?: RioVSummary | null;
}

export const ProvincialExecutiveReportModal: React.FC<ProvincialExecutiveReportModalProps> = ({
  isOpen,
  onClose,
  statuses,
  lastFetchTime,
  rioVData
}) => {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [exportedHtml, setExportedHtml] = useState(false);
  const [exportedCsv, setExportedCsv] = useState(false);

  const reportData = useMemo(() => {
    const total = statuses.length;
    const rojos = statuses.filter((s) => s.risk.level === 'ROJO');
    const naranjas = statuses.filter((s) => s.risk.level === 'NARANJA');
    const amarillos = statuses.filter((s) => s.risk.level === 'AMARILLO');
    const verdes = statuses.filter((s) => s.risk.level === 'VERDE');

    const byRainTrigger = statuses.filter((s) => s.risk.riskTrigger === 'PLUVIOMÉTRICO');
    const byWindTrigger = statuses.filter((s) => s.risk.riskTrigger === 'EÓLICO (VIENTO)');
    const byCombinedTrigger = statuses.filter((s) => s.risk.riskTrigger === 'COMBINADO (LLUVIA + VIENTO)');

    // Últimas 24h
    const withRain24h = statuses
      .filter((s) => s.metrics.rainPast24h > 0)
      .sort((a, b) => b.metrics.rainPast24h - a.metrics.rainPast24h);

    const withWindPast24h = [...statuses]
      .filter((s) => s.metrics.maxWindPast24h >= 45)
      .sort((a, b) => b.metrics.maxWindPast24h - a.metrics.maxWindPast24h);

    const criticalSaturatedSoils = statuses
      .filter((s) => s.metrics.soilSaturationLevel === 'Saturado / Riesgo de anegamiento')
      .sort(
        (a, b) =>
          (b.metrics.soilMoistureComposite ?? b.metrics.soilMoisture0to7cm ?? 0) -
          (a.metrics.soilMoistureComposite ?? a.metrics.soilMoisture0to7cm ?? 0)
      );
    const moderateMoistureSoils = statuses.filter(
      (s) => s.metrics.soilSaturationLevel === 'Humedad moderada'
    );

    // Pronósticos 24h, 48h, 72h
    const topForecast72h = [...statuses]
      .filter((s) => s.metrics.rainForecast72h > 0)
      .sort((a, b) => b.metrics.rainForecast72h - a.metrics.rainForecast72h);

    const topWindForecast72h = [...statuses]
      .sort((a, b) => b.metrics.maxWindGusts - a.metrics.maxWindGusts);

    const inAlertSorted = [...statuses]
      .filter((s) => s.risk.level !== 'VERDE')
      .sort((a, b) => {
        if (b.risk.severityRank !== a.risk.severityRank) {
          return b.risk.severityRank - a.risk.severityRank;
        }
        if (b.metrics.rainForecast72h !== a.metrics.rainForecast72h) {
          return b.metrics.rainForecast72h - a.metrics.rainForecast72h;
        }
        return b.metrics.maxWindGusts - a.metrics.maxWindGusts;
      });

    // Resumen por Región / Zona Operativa
    const zonesMap = new Map<
      string,
      {
        zona: string;
        count: number;
        alertsCount: number;
        maxRain24h: number;
        maxRain24hMuni: string;
        maxForecast72h: number;
        maxForecast72hMuni: string;
        maxWind72h: number;
        maxWind72hMuni: string;
      }
    >();

    statuses.forEach((s) => {
      const z = s.municipality.zona;
      const current = zonesMap.get(z) || {
        zona: z,
        count: 0,
        alertsCount: 0,
        maxRain24h: 0,
        maxRain24hMuni: '-',
        maxForecast72h: 0,
        maxForecast72hMuni: '-',
        maxWind72h: 0,
        maxWind72hMuni: '-'
      };

      current.count += 1;
      if (s.risk.level !== 'VERDE') current.alertsCount += 1;

      if (s.metrics.rainPast24h > current.maxRain24h) {
        current.maxRain24h = s.metrics.rainPast24h;
        current.maxRain24hMuni = s.municipality.nombre;
      }
      if (s.metrics.rainForecast72h > current.maxForecast72h) {
        current.maxForecast72h = s.metrics.rainForecast72h;
        current.maxForecast72hMuni = s.municipality.nombre;
      }
      if (s.metrics.maxWindGusts > current.maxWind72h) {
        current.maxWind72h = s.metrics.maxWindGusts;
        current.maxWind72hMuni = s.municipality.nombre;
      }

      zonesMap.set(z, current);
    });

    const regionalSummary = Array.from(zonesMap.values()).sort(
      (a, b) => b.alertsCount - a.alertsCount || b.maxWind72h - a.maxWind72h
    );

    const localReports = statuses.filter((s) => Boolean(s.fieldReport));
    const openMeteoCount = total - localReports.length;

    return {
      total,
      rojos,
      naranjas,
      amarillos,
      verdes,
      byRainTrigger,
      byWindTrigger,
      byCombinedTrigger,
      withRain24h,
      withWindPast24h,
      criticalSaturatedSoils,
      moderateMoistureSoils,
      topForecast72h,
      topWindForecast72h,
      inAlertSorted,
      regionalSummary,
      localReports,
      openMeteoCount
    };
  }, [statuses]);

  if (!isOpen) return null;

  const nowFormatted = new Date().toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  // 1. Generar resumen ejecutivo en texto plano para WhatsApp / Autoridades
  const generateExecutiveBriefText = () => {
    const topRainPast =
      reportData.withRain24h.length > 0
        ? reportData.withRain24h
            .slice(0, 5)
            .map(
              (s) =>
                `${s.municipality.nombre} (${s.metrics.rainPast24h} mm - ${
                  s.fieldReport ? 'REPORTE LOCAL' : 'OPEN-METEO'
                })`
            )
            .join(', ')
        : 'Sin lluvias registradas (0.0 mm)';

    const topRainFut =
      reportData.topForecast72h.length > 0
        ? reportData.topForecast72h
            .slice(0, 5)
            .map((s) => `${s.municipality.nombre} (${s.metrics.rainForecast72h} mm)`)
            .join(', ')
        : 'Sin acumulados significativos previstos';

    const topWindFut = reportData.topWindForecast72h
      .slice(0, 5)
      .map((s) => `${s.municipality.nombre} (${s.metrics.maxWindGusts} km/h)`)
      .join(', ');

    const rioVSectionText = rioVData
      ? (() => {
          const margaritaLine = rioVData.margaritaStation
            ? `• Estación clave Margarita: *${rioVData.margaritaStation.nivelActual.toFixed(2)} m* (${rioVData.margaritaStation.variacionTexto}, Alerta: ${rioVData.margaritaStation.cotaAlerta.toFixed(2)} m · Estado: ${rioVData.margaritaStation.estado})`
            : '• Estación Margarita: sin lectura disponible';
          const growingLine =
            rioVData.growingStations.length > 0
              ? rioVData.growingStations
                  .map((st) => `${st.nombre} (${st.nivelActual.toFixed(2)} m, ${st.variacionTexto})`)
                  .join(', ')
              : 'Ninguna estación en crecida';
          return `🌊 *4. MONITOREO HIDROLÓGICO · CUENCA DEL RÍO V (SAT TRIPROVINCIAL):*
• Estado general de cuenca: *${rioVData.overallLabel}* (${rioVData.precautionCount} en precaución · ${rioVData.alertCount} en alerta/evacuación)
${margaritaLine}
• Retención / Derrame hacia LP: *${rioVData.retentionState}*
• Ventana tránsito de onda al Norte LP: *${rioVData.transitWindowDays}* (${rioVData.transitDatesEstimate})
• Estaciones en tendencia creciente: ${growingLine}
• Lluvia máx. 24h en red Río V: *${rioVData.maxRain24hMm} mm*`;
        })()
      : `🌊 *4. MONITOREO HIDROLÓGICO · CUENCA DEL RÍO V (SAT TRIPROVINCIAL):*
• Datos en vivo del SAT Cuenca Río V no disponibles en esta emisión.`;

    return `📋 *INFORME EJECUTIVO PROVINCIAL - SATP-LP*
_Provincia de La Pampa · Situación Hidrometeorológica, Eólica y Cuenca del Río V (${reportData.total} Localidades)_
🕒 *Emisión:* ${nowFormatted} hs (Sincronización Open-Meteo: ${lastFetchTime})
📡 *Fuentes de Datos 24h:* *${reportData.localReports.length}* localidades con *REPORTE LOCAL* (Pluviómetro/Excel) y *${reportData.openMeteoCount}* localidades con *OPEN-METEO* (Satelital)
─────────────────────
🚨 *1. CUADRO DE SITUACIÓN DE ALERTAS (${reportData.total} LOCALIDADES):*
• 🔴 Alerta Roja (Emergencia): *${reportData.rojos.length}* localidades
• 🟠 Alerta Naranja (Preparación): *${reportData.naranjas.length}* localidades
• 🟡 Alerta Amarilla (Vigilancia): *${reportData.amarillos.length}* localidades
• 🟢 Condición Verde (Normal): *${reportData.verdes.length}* localidades
_(Disparadores activos: ${reportData.byRainTrigger.length} por Lluvia · ${reportData.byWindTrigger.length} por Viento · ${reportData.byCombinedTrigger.length} Combinados)_

⏱️ *2. BALANCE ÚLTIMAS 24 HORAS (OBSERVADO):*
• Localidades con precipitación registrada: *${reportData.withRain24h.length} de ${reportData.total}*
• Mayores acumulados 24h: ${topRainPast}
• Localidades con ráfagas >= 45 km/h (24h): *${reportData.withWindPast24h.length}*
• Humedad del suelo (0–28 cm, Open-Meteo): *${reportData.criticalSaturatedSoils.length}* localidades saturadas y *${reportData.moderateMoistureSoils.length}* con humedad moderada (sobre ${reportData.total})
  _(Mide el agua retenida en los primeros 28 cm del perfil del suelo: "saturado" indica baja absorción y mayor riesgo de anegamiento ante nuevas lluvias; "humedad moderada" refleja humedad normal sin saturación crítica.)_
• Localidades con suelo saturado: ${
  reportData.criticalSaturatedSoils.length > 0
    ? reportData.criticalSaturatedSoils
        .map((s) =>
          s.metrics.soilMoistureComposite !== null
            ? `${s.municipality.nombre} (${s.metrics.soilMoistureComposite.toFixed(3)} m³/m³)`
            : s.municipality.nombre
        )
        .join(', ')
    : 'Ninguna localidad presenta saturación crítica.'
}

🔮 *3. PRONÓSTICO ESTRATÉGICO A 72 HORAS (Open-Meteo):*
• Localidades con lluvia prevista (72h): *${reportData.topForecast72h.length} de ${reportData.total}*
• Mayores acumulados proyectados (72h): ${topRainFut}
• Mayores ráfagas de viento previstas (72h): ${topWindFut}

${rioVSectionText}

🛡️ *5. RECOMENDACIÓN EJECUTIVA COE PROVINCIAL:*
${
  reportData.rojos.length > 0 || reportData.naranjas.length > 0 || rioVData?.overallStatus === 'ALERTA' || rioVData?.overallStatus === 'EVACUACION'
    ? 'Se recomienda activar protocolo de alistamiento preventivo en las regiones con alerta Naranja/Roja y en el corredor norte vinculado a la Cuenca del Río V, priorizando guardia de Defensa Civil, monitoreo de estaciones INA/rutas y cuadrillas de servicio eléctrico.'
    : reportData.amarillos.length > 0 || rioVData?.overallStatus === 'PRECAUCION'
    ? 'Se recomienda mantener vigilancia meteorológica, eólica e hidrológica activa en las localidades bajo nivel Amarillo y en las estaciones en precaución de la Cuenca del Río V.'
    : 'Condiciones meteorológicas e hídricas bajo parámetros normales de operación en todo el territorio pampeano y en la Cuenca del Río V.'
}
─────────────────────
_Dirección General de Defensa Civil · Provincia de La Pampa · Sistema SATP-LP + SAT Río V_`;
  };

  const handleCopyExecutiveText = async () => {
    try {
      await navigator.clipboard.writeText(generateExecutiveBriefText());
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  // 2. Exportar CSV completo de todas las localidades de La Pampa (aclarando Reporte Local vs Open-Meteo)
  const handleDownloadCSV = () => {
    const headers = [
      'Localidad',
      'Region_Operativa',
      'Departamento',
      'Cuenca_Hidrologica',
      'Fuente_Datos_24h',
      'Detalle_Fuente_Local',
      'Nivel_Alerta',
      'Factor_Disparador',
      'Lluvia_Ult_24h_mm',
      'Lluvia_Ult_48h_mm',
      'Pico_Lluvia_24h_mm_h',
      'Hora_Pico_24h',
      'Viento_Max_Ult_24h_kmh',
      'Humedad_Suelo_0_7cm_m3m3',
      'Humedad_Suelo_7_28cm_m3m3',
      'Saturacion_Suelo',
      'Pronostico_24h_mm',
      'Pronostico_48h_mm',
      'Pronostico_72h_mm',
      'Pico_Previsto_72h_mm_h',
      'Fecha_Pico_Previsto',
      'Rafagas_Previstas_72h_kmh',
      'Fecha_Rafaga_Max',
      'Probabilidad_Lluvia_Pct'
    ];

    const sortedAll = [...statuses].sort(
      (a, b) =>
        b.risk.severityRank - a.risk.severityRank ||
        b.metrics.rainForecast72h - a.metrics.rainForecast72h ||
        b.metrics.maxWindGusts - a.metrics.maxWindGusts
    );

    const rows = sortedAll.map((s) => [
      `"${s.municipality.nombre}"`,
      `"${s.municipality.zona}"`,
      `"${s.municipality.cabecera}"`,
      `"${s.municipality.cuenca}"`,
      `"${s.fieldReport ? 'REPORTE LOCAL' : 'OPEN-METEO'}"`,
      `"${s.fieldReport ? s.fieldReport.source : 'Telemetría Satelital Open-Meteo'}"`,
      s.risk.level,
      `"${s.risk.riskTrigger}"`,
      s.metrics.rainPast24h,
      s.metrics.rainPast48h,
      s.metrics.peakPast24h,
      `"${s.metrics.peakPast24hTime}"`,
      s.metrics.maxWindPast24h,
      s.metrics.soilMoisture0to7cm ?? '',
      s.metrics.soilMoisture7to28cm ?? '',
      `"${s.metrics.soilSaturationLevel}"`,
      s.metrics.rainForecast24h,
      s.metrics.rainForecast48h,
      s.metrics.rainForecast72h,
      s.metrics.peakHourlyForecast,
      `"${s.metrics.peakHourlyTime}"`,
      s.metrics.maxWindGusts,
      `"${s.metrics.maxWindTime}"`,
      s.metrics.maxProbPct
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SATP_LP_Informe_${reportData.total}_Localidades_LaPampa_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setExportedCsv(true);
    setTimeout(() => setExportedCsv(false), 3000);
  };

  // 3. Exportar Documento Ejecutivo Oficial HTML/PDF Imprimible A4
  const handleDownloadPrintableReport = () => {
    const htmlDoc = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Informe Ejecutivo Provincial SATP-LP (La Pampa) - ${nowFormatted}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    body { margin: 0; padding: 24px; color: #0f172a; background: #ffffff; font-size: 12px; line-height: 1.45; }
    .container { max-width: 960px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
    .title { font-size: 20px; font-weight: 900; color: #0f172a; margin: 0; letter-spacing: -0.3px; }
    .subtitle { font-size: 11px; font-weight: 700; color: #0284c7; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 4px; }
    .meta { text-align: right; font-size: 11px; color: #475569; }
    .section-title { font-size: 13px; font-weight: 800; text-transform: uppercase; color: #0f172a; background: #f1f5f9; padding: 7px 10px; border-left: 4px solid #0284c7; margin: 18px 0 10px 0; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .kpi-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; background: #f8fafc; }
    .kpi-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #475569; }
    .kpi-val { font-size: 22px; font-weight: 900; margin: 2px 0; }
    .kpi-sub { font-size: 10px; color: #64748b; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 11px; }
    th { background: #0f172a; color: #ffffff; text-align: left; padding: 6px 8px; font-size: 10px; text-transform: uppercase; }
    td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
    tr:nth-child(even) { background: #f8fafc; }
    .badge { padding: 2px 6px; border-radius: 4px; font-weight: 800; font-size: 9px; display: inline-block; color: #fff; }
    .ROJO { background: #dc2626; }
    .NARANJA { background: #ea580c; }
    .AMARILLO { background: #eab308; color: #0f172a; }
    .VERDE { background: #16a34a; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .footer { margin-top: 24px; border-top: 1px solid #cbd5e1; padding-top: 10px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
    .print-bar { background: #0f172a; color: #fff; padding: 10px 16px; border-radius: 6px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
    .print-btn { background: #0284c7; color: #fff; border: none; padding: 6px 14px; border-radius: 4px; font-weight: 700; cursor: pointer; }
    @media print { .print-bar { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="print-bar">
      <span><strong>SATP-LP · Informe Ejecutivo Provincial (La Pampa)</strong> — Presione "Imprimir / Guardar PDF" para archivar en A4.</span>
      <button class="print-btn" onclick="window.print()">Imprimir / Guardar como PDF</button>
    </div>

    <div class="header">
      <div>
        <div class="subtitle">Provincia de La Pampa · Dirección General de Defensa Civil</div>
        <h1 class="title">INFORME EJECUTIVO DE SITUACIÓN HIDROMETEOROLÓGICA, EÓLICA Y RÍO V</h1>
        <div style="font-size: 11px; color: #475569; margin-top: 3px;">
          Balance Observado (Últimas 24h), Pronóstico Estratégico a 72 Horas y Monitoreo Cuenca del Río V · Cobertura: ${reportData.total} Localidades (22 Departamentos)
        </div>
      </div>
      <div class="meta">
        <div><strong>Emisión:</strong> ${nowFormatted} hs</div>
        <div><strong>Sincronización Open-Meteo:</strong> ${lastFetchTime}</div>
        <div><strong>Variables integradas:</strong> Precipitación + Viento + Suelo + Río V</div>
      </div>
    </div>

    <div class="section-title">1. Resumen Ejecutivo para Toma de Decisiones (${reportData.total} Localidades)</div>
    <div class="kpi-grid">
      <div class="kpi-box" style="border-left: 4px solid #dc2626;">
        <div class="kpi-label">Alerta Roja (Emergencia)</div>
        <div class="kpi-val" style="color: #dc2626;">${reportData.rojos.length}</div>
        <div class="kpi-sub">>70mm/24h, >100mm/72h o ráfagas >=90 km/h</div>
      </div>
      <div class="kpi-box" style="border-left: 4px solid #ea580c;">
        <div class="kpi-label">Alerta Naranja (Alerta)</div>
        <div class="kpi-val" style="color: #ea580c;">${reportData.naranjas.length}</div>
        <div class="kpi-sub">40-70mm/24h o ráfagas 70-89 km/h</div>
      </div>
      <div class="kpi-box" style="border-left: 4px solid #eab308;">
        <div class="kpi-label">Alerta Amarilla (Vigilancia)</div>
        <div class="kpi-val" style="color: #ca8a04;">${reportData.amarillos.length}</div>
        <div class="kpi-sub">15-40mm/24h o ráfagas 50-69 km/h</div>
      </div>
      <div class="kpi-box" style="border-left: 4px solid #16a34a;">
        <div class="kpi-label">Condición Verde (Normal)</div>
        <div class="kpi-val" style="color: #16a34a;">${reportData.verdes.length}</div>
        <div class="kpi-sub">Lluvia <15mm y ráfagas <50 km/h</div>
      </div>
    </div>

    <p style="margin: 6px 0 12px 0; font-size: 11.5px;">
      <strong>Fuentes de Datos (${reportData.total} Localidades):</strong>
      <strong>${reportData.localReports.length} localidades</strong> con <strong>REPORTE LOCAL (Pluviómetro / Excel)</strong> y
      <strong>${reportData.openMeteoCount} localidades</strong> completadas con <strong>OPEN-METEO (Telemetría Satelital y Pronóstico)</strong>.<br/>
      <strong>Distribución por Factor Disparador de Riesgo:</strong>
      Riesgo Pluviométrico: <strong>${reportData.byRainTrigger.length}</strong> loc. ·
      Riesgo Eólico (Viento): <strong>${reportData.byWindTrigger.length}</strong> loc. ·
      Riesgo Combinado (Lluvia + Viento): <strong>${reportData.byCombinedTrigger.length}</strong> loc. ·
      Con lluvia en las últimas 24h: <strong>${reportData.withRain24h.length} de ${reportData.total} localidades</strong>.
    </p>

    <div style="margin: 8px 0 14px 0; padding: 9px 11px; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 6px; font-size: 11px; color: #0f172a;">
      <div>
        <strong style="color: #0f766e;">Humedad del suelo (0–28 cm, Open-Meteo):</strong>
        <strong>${reportData.criticalSaturatedSoils.length} localidades saturadas</strong> y
        <strong>${reportData.moderateMoistureSoils.length} con humedad moderada</strong> (sobre ${reportData.total}).
      </div>
      <div style="margin-top: 3px; color: #334155;">
        <em>Qué significa:</em> mide el agua retenida en los primeros 28 cm del perfil del suelo. Un suelo <strong>saturado</strong> tiene baja capacidad de absorción y mayor riesgo de escurrimiento o anegamiento ante nuevas lluvias; <strong>humedad moderada</strong> refleja humedad habitual sin saturación crítica.
      </div>
      <div style="margin-top: 4px;">
        <strong>Localidades saturadas:</strong>
        ${
          reportData.criticalSaturatedSoils.length > 0
            ? reportData.criticalSaturatedSoils
                .map((s) =>
                  s.metrics.soilMoistureComposite !== null
                    ? `${s.municipality.nombre} (${s.metrics.soilMoistureComposite.toFixed(3)} m³/m³)`
                    : s.municipality.nombre
                )
                .join(' · ')
            : 'Ninguna localidad presenta saturación crítica.'
        }
      </div>
    </div>

    <div class="two-col">
      <div>
        <div class="section-title">2. ¿Qué sucedió en las últimas 24 horas? (Top Lluvias)</div>
        <table>
          <thead>
            <tr>
              <th>Municipio</th>
              <th>Fuente 24h</th>
              <th style="text-align:right;">Lluvia 24h</th>
              <th style="text-align:right;">Pico 24h</th>
              <th style="text-align:right;">Viento 24h</th>
            </tr>
          </thead>
          <tbody>
            ${
              reportData.withRain24h.length === 0
                ? '<tr><td colspan="5" style="text-align:center;">Sin precipitaciones registradas en las últimas 24 horas (0.0 mm).</td></tr>'
                : reportData.withRain24h
                    .slice(0, 12)
                    .map(
                      (s) => `<tr>
                    <td><strong>${s.municipality.nombre}</strong></td>
                    <td><strong>${s.fieldReport ? 'REPORTE LOCAL' : 'OPEN-METEO'}</strong></td>
                    <td style="text-align:right; font-weight:700;">${s.metrics.rainPast24h} mm</td>
                    <td style="text-align:right;">${s.metrics.peakPast24h} mm/h</td>
                    <td style="text-align:right;">${s.metrics.maxWindPast24h} km/h</td>
                  </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>

      <div>
        <div class="section-title">3. Pronóstico a 72 Horas (Mayores Ráfagas y Lluvias)</div>
        <table>
          <thead>
            <tr>
              <th>Municipio</th>
              <th>Nivel</th>
              <th style="text-align:right;">Pron. 24/48/72h</th>
              <th style="text-align:right;">Ráfaga Máx 72h</th>
              <th>Disparador</th>
            </tr>
          </thead>
          <tbody>
            ${[...statuses]
              .sort(
                (a, b) =>
                  b.risk.severityRank - a.risk.severityRank ||
                  b.metrics.maxWindGusts - a.metrics.maxWindGusts ||
                  b.metrics.rainForecast72h - a.metrics.rainForecast72h
              )
              .slice(0, 12)
              .map(
                (s) => `<tr>
                  <td><strong>${s.municipality.nombre}</strong></td>
                  <td><span class="badge ${s.risk.level}">${s.risk.level}</span></td>
                  <td style="text-align:right;">${s.metrics.rainForecast24h} / ${s.metrics.rainForecast48h} / <strong>${s.metrics.rainForecast72h} mm</strong></td>
                  <td style="text-align:right; font-weight:700;">${s.metrics.maxWindGusts} km/h</td>
                  <td>${s.risk.riskTrigger}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="section-title">4. Estado Situacional por Región Operativa de La Pampa</div>
    <table>
      <thead>
        <tr>
          <th>Región Operativa</th>
          <th style="text-align:center;">Localidades</th>
          <th style="text-align:center;">En Alerta</th>
          <th>Máx. Lluvia Observada (24h)</th>
          <th>Máx. Lluvia Pronosticada (72h)</th>
          <th>Máx. Ráfaga de Viento (72h)</th>
        </tr>
      </thead>
      <tbody>
        ${reportData.regionalSummary
          .map(
            (r) => `<tr>
            <td><strong>${r.zona}</strong></td>
            <td style="text-align:center;">${r.count}</td>
            <td style="text-align:center; font-weight:700;">${r.alertsCount}</td>
            <td>${r.maxRain24h > 0 ? `${r.maxRain24h} mm (${r.maxRain24hMuni})` : '0.0 mm'}</td>
            <td>${r.maxForecast72h > 0 ? `${r.maxForecast72h} mm (${r.maxForecast72hMuni})` : '0.0 mm'}</td>
            <td><strong>${r.maxWind72h} km/h</strong> (${r.maxWind72hMuni})</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <div class="section-title">5. Monitoreo Hidrológico — Cuenca del Río V (SAT Triprovincial)</div>
    ${
      rioVData
        ? `
    <div class="kpi-grid">
      <div class="kpi-box" style="border-left: 4px solid ${
        rioVData.overallStatus === 'EVACUACION' || rioVData.overallStatus === 'ALERTA'
          ? '#dc2626'
          : rioVData.overallStatus === 'PRECAUCION'
          ? '#ea580c'
          : '#16a34a'
      };">
        <div class="kpi-label">Estado General Cuenca</div>
        <div class="kpi-val" style="font-size: 16px; color: ${
          rioVData.overallStatus === 'EVACUACION' || rioVData.overallStatus === 'ALERTA'
            ? '#dc2626'
            : rioVData.overallStatus === 'PRECAUCION'
            ? '#ea580c'
            : '#16a34a'
        };">${rioVData.overallLabel}</div>
        <div class="kpi-sub">${rioVData.precautionCount} precaución · ${rioVData.alertCount} alerta/evac.</div>
      </div>
      <div class="kpi-box" style="border-left: 4px solid #0284c7;">
        <div class="kpi-label">Estación Margarita (Control)</div>
        <div class="kpi-val" style="font-size: 18px; color: #0369a1;">${
          rioVData.margaritaStation ? `${rioVData.margaritaStation.nivelActual.toFixed(2)} m` : 'S/D'
        }</div>
        <div class="kpi-sub">${
          rioVData.margaritaStation
            ? `${rioVData.margaritaStation.variacionTexto} · Alerta ${rioVData.margaritaStation.cotaAlerta.toFixed(2)} m`
            : 'Sin lectura'
        }</div>
      </div>
      <div class="kpi-box" style="border-left: 4px solid #1e3a8a;">
        <div class="kpi-label">Retención / Tránsito a LP</div>
        <div class="kpi-val" style="font-size: 15px; color: #1e3a8a;">${rioVData.transitWindowDays}</div>
        <div class="kpi-sub">${rioVData.retentionState} (${rioVData.transitDatesEstimate})</div>
      </div>
      <div class="kpi-box" style="border-left: 4px solid #0f766e;">
        <div class="kpi-label">Crecidas y Lluvia Cuenca Alta</div>
        <div class="kpi-val" style="font-size: 18px; color: #0f766e;">${rioVData.growingStations.length} est.</div>
        <div class="kpi-sub">En tendencia creciente · Lluvia máx. 24h: ${rioVData.maxRain24hMm} mm</div>
      </div>
    </div>
    <p style="margin: 4px 0 10px 0; font-size: 11px; color: #334155;">
      <strong>Diagnóstico operativo Río V:</strong> ${rioVData.bannerMessage}
    </p>
    <table>
      <thead>
        <tr>
          <th>Estación (Orden Cuenca)</th>
          <th>Río / Distrito</th>
          <th style="text-align:right;">Nivel Actual</th>
          <th style="text-align:right;">Variación</th>
          <th style="text-align:right;">Alerta / Evac.</th>
          <th style="text-align:right;">Lluvia 24h</th>
          <th>Ventana Onda LP</th>
          <th>Estado</th>
        </tr>
      </thead>
      <tbody>
        ${rioVData.stations
          .map((st) => {
            const badgeClass =
              st.severity === 'EVACUACION' || st.severity === 'ALERTA'
                ? 'ROJO'
                : st.severity === 'PRECAUCION'
                ? 'NARANJA'
                : 'VERDE';
            return `<tr>
              <td><strong>${st.nombre}</strong></td>
              <td>${st.rio} · ${st.distrito}</td>
              <td style="text-align:right; font-weight:700;">${st.nivelActual.toFixed(2)} m</td>
              <td style="text-align:right;">${st.variacionTexto}</td>
              <td style="text-align:right;">${st.cotaAlerta.toFixed(2)} / ${st.cotaEvac.toFixed(2)} m</td>
              <td style="text-align:right;">${st.lluvia24hMm} mm</td>
              <td>${st.ventanaOndaLP}</td>
              <td><span class="badge ${badgeClass}">${st.estado}</span></td>
            </tr>`;
          })
          .join('')}
      </tbody>
    </table>`
        : '<p style="font-size: 11px; color: #64748b;">Datos en vivo del SAT Triprovincial Cuenca del Río V no disponibles al momento de generar este documento.</p>'
    }

    <div class="section-title">6. Listado de Localidades en Vigilancia o Alerta Activa (${reportData.inAlertSorted.length} Localidades)</div>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Municipio</th>
          <th>Zona</th>
          <th>Alerta</th>
          <th>Factor</th>
          <th style="text-align:right;">Obs. 24h</th>
          <th style="text-align:right;">Pron. 24h</th>
          <th style="text-align:right;">Pron. 48h</th>
          <th style="text-align:right;">Pron. 72h</th>
          <th style="text-align:right;">Viento 24h</th>
          <th style="text-align:right;">Viento 72h</th>
        </tr>
      </thead>
      <tbody>
        ${
          reportData.inAlertSorted.length === 0
            ? '<tr><td colspan="11" style="text-align:center;">Todos los municipios se encuentran en Condición Verde (Sin riesgo operativo).</td></tr>'
            : reportData.inAlertSorted
                .map(
                  (s, i) => `<tr>
                <td>${i + 1}</td>
                <td><strong>${s.municipality.nombre}</strong></td>
                <td>${s.municipality.zona}</td>
                <td><span class="badge ${s.risk.level}">${s.risk.level}</span></td>
                <td>${s.risk.riskTrigger}</td>
                <td style="text-align:right;">${s.metrics.rainPast24h} mm</td>
                <td style="text-align:right;">${s.metrics.rainForecast24h} mm</td>
                <td style="text-align:right;">${s.metrics.rainForecast48h} mm</td>
                <td style="text-align:right; font-weight:700;">${s.metrics.rainForecast72h} mm</td>
                <td style="text-align:right;">${s.metrics.maxWindPast24h} km/h</td>
                <td style="text-align:right; font-weight:700;">${s.metrics.maxWindGusts} km/h</td>
              </tr>`
                )
                .join('')
        }
      </tbody>
    </table>

    <div class="footer">
      <span>SATP-LP · Sistema de Alerta Temprana Pluviométrica, Eólica y Cuenca del Río V · Provincia de La Pampa</span>
      <span>Fuentes: Red Open-Meteo API (${reportData.total} Localidades) + SAT Triprovincial Cuenca del Río V (INA)</span>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Informe_Ejecutivo_Provincial_LaPampa_${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setExportedHtml(true);
    setTimeout(() => setExportedHtml(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-[2500] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-6xl bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Encabezado Ejecutivo Fijo */}
        <div className="p-4 sm:p-5 bg-[#1e3a8a] text-white border-b border-blue-950/30 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-mono text-sky-200 font-semibold">
                Sala de Situación Provincial · La Pampa ({reportData.total} Localidades) · Lluvia + Viento + Cuenca Río V
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                Informe Ejecutivo Provincial para Toma de Decisiones
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadPrintableReport}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
            >
              {exportedHtml ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>{exportedHtml ? 'Informe Descargado' : 'Descargar Informe PDF/HTML'}</span>
            </button>

            <button
              onClick={handleDownloadCSV}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
            >
              {exportedCsv ? <Check className="w-4 h-4" /> : <FileSpreadsheet className="w-4 h-4" />}
              <span>{exportedCsv ? 'CSV Descargado' : `Exportar ${reportData.total} Loc. (.CSV)`}</span>
            </button>

            <button
              onClick={handleCopyExecutiveText}
              className="px-3 py-2 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedSummary ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copiedSummary ? 'Parte Copiado' : 'Copiar WhatsApp'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-blue-100 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cuerpo Scrollable */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1 bg-[#f1f5f9]">
          {/* SECCIÓN 1 */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#1e3a8a] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#0284c7]" />
                <span>1. Cuadro de Situación de Riesgo Provincial (Lluvia + Viento)</span>
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-mono">
                <span>Por lluvia: <strong className="text-sky-700">{reportData.byRainTrigger.length}</strong></span>
                <span>·</span>
                <span>Por viento: <strong className="text-amber-700">{reportData.byWindTrigger.length}</strong></span>
                <span>·</span>
                <span>Combinado: <strong className="text-orange-700">{reportData.byCombinedTrigger.length}</strong></span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-red-50/70 border border-red-200 rounded-lg p-3.5">
                <span className="text-[11px] font-bold text-red-700 block">Alerta Roja</span>
                <div className="text-3xl font-extrabold font-mono tabular-nums text-red-700 mt-1">{reportData.rojos.length}</div>
                <span className="text-[10px] text-slate-600 block mt-1">
                  &gt;70mm/24h, &gt;100mm/72h o Ráfagas &ge;90 km/h
                </span>
              </div>

              <div className="bg-orange-50/70 border border-orange-200 rounded-lg p-3.5">
                <span className="text-[11px] font-bold text-orange-700 block">Alerta Naranja</span>
                <div className="text-3xl font-extrabold font-mono tabular-nums text-orange-700 mt-1">{reportData.naranjas.length}</div>
                <span className="text-[10px] text-slate-600 block mt-1">
                  40–70mm/24h o Ráfagas 70–89 km/h
                </span>
              </div>

              <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3.5">
                <span className="text-[11px] font-bold text-amber-800 block">Alerta Amarilla</span>
                <div className="text-3xl font-extrabold font-mono tabular-nums text-amber-700 mt-1">{reportData.amarillos.length}</div>
                <span className="text-[10px] text-slate-600 block mt-1">
                  15–40mm/24h o Ráfagas 50–69 km/h
                </span>
              </div>

              <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5">
                <span className="text-[11px] font-bold text-emerald-700 block">Condición Verde</span>
                <div className="text-3xl font-extrabold font-mono tabular-nums text-emerald-700 mt-1">{reportData.verdes.length}</div>
                <span className="text-[10px] text-slate-600 block mt-1">
                  Lluvia &lt;15mm y Ráfagas &lt;50 km/h
                </span>
              </div>
            </div>
          </div>

          {/* SECCIÓN 2 y 3 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1e3a8a]">
                  <History className="w-4 h-4 text-[#0284c7]" />
                  <span>2. Balance Últimas 24 hs (Provincia)</span>
                </div>
                <span className="text-xs font-mono text-sky-700 font-bold">
                  {reportData.withRain24h.length} con lluvia
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 font-semibold block">Con lluvia (&gt;0 mm)</span>
                  <span className="text-lg font-extrabold font-mono text-[#0284c7]">
                    {reportData.withRain24h.length} / {reportData.total}
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 font-semibold block">Viento &ge;45 km/h</span>
                  <span className="text-lg font-extrabold font-mono text-amber-700">
                    {reportData.withWindPast24h.length} loc.
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 font-semibold block">Suelo (0–28 cm)</span>
                  <span className="text-sm font-extrabold font-mono tabular-nums text-teal-700 block mt-1">
                    {reportData.criticalSaturatedSoils.length} sat. · {reportData.moderateMoistureSoils.length} mod.
                  </span>
                </div>
              </div>

              <div className="bg-teal-50/70 border border-teal-200 rounded-lg p-3 text-xs text-slate-700 space-y-1">
                <div>
                  <strong className="text-teal-900">Humedad del suelo (0–28 cm, Open-Meteo):</strong>{' '}
                  mide el agua retenida en los primeros 28 cm del suelo. <strong>Saturado</strong> indica baja capacidad de absorción y mayor riesgo de anegamiento ante nuevas lluvias; <strong>humedad moderada</strong> refleja suelo húmedo sin saturación crítica.
                </div>
                <div>
                  <strong className="text-teal-900">
                    Localidades saturadas ({reportData.criticalSaturatedSoils.length}):
                  </strong>{' '}
                  {reportData.criticalSaturatedSoils.length > 0 ? (
                    <span className="font-medium text-slate-900">
                      {reportData.criticalSaturatedSoils
                        .map((s) =>
                          s.metrics.soilMoistureComposite !== null
                            ? `${s.municipality.nombre} (${s.metrics.soilMoistureComposite.toFixed(3)} m³/m³)`
                            : s.municipality.nombre
                        )
                        .join(', ')}
                    </span>
                  ) : (
                    <span className="text-slate-600">Ninguna localidad presenta saturación crítica.</span>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] font-semibold text-slate-500 border-b border-slate-200 bg-slate-50">
                    <tr>
                      <th className="py-1.5 px-2">Localidad</th>
                      <th className="py-1.5 px-2">Fuente</th>
                      <th className="py-1.5 px-2 text-right">Lluvia 24h</th>
                      <th className="py-1.5 px-2 text-right">Pico 24h</th>
                      <th className="py-1.5 px-2 text-right">Viento 24h</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {reportData.withRain24h.slice(0, 8).map((s) => (
                      <tr key={s.municipality.id}>
                        <td className="py-1.5 px-2 font-semibold text-slate-900">{s.municipality.nombre}</td>
                        <td className="py-1.5 px-2 text-[10px] font-mono text-slate-600">
                          {s.fieldReport ? 'Local' : 'Open-Meteo'}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono font-bold text-[#0284c7]">
                          {s.metrics.rainPast24h} mm
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-slate-600">
                          {s.metrics.peakPast24h} mm/h
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-amber-700">
                          {s.metrics.maxWindPast24h} km/h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1e3a8a]">
                  <TrendingUp className="w-4 h-4 text-[#0284c7]" />
                  <span>3. Pronóstico Estratégico a 72 hs</span>
                </div>
                <span className="text-xs font-mono text-amber-700 font-bold">
                  Máx viento: {reportData.topWindForecast72h[0]?.metrics.maxWindGusts || 0} km/h
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 font-semibold block">Con lluvia 72h</span>
                  <span className="text-lg font-extrabold font-mono text-[#0284c7]">
                    {reportData.topForecast72h.length} loc.
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 font-semibold block">Máx acumulado</span>
                  <span className="text-lg font-extrabold font-mono text-[#1e3a8a]">
                    {reportData.topForecast72h[0]?.metrics.rainForecast72h || 0} mm
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 font-semibold block">Ráfaga máxima</span>
                  <span className="text-lg font-extrabold font-mono text-orange-700">
                    {reportData.topWindForecast72h[0]?.metrics.maxWindGusts || 0} km/h
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] font-semibold text-slate-500 border-b border-slate-200 bg-slate-50">
                    <tr>
                      <th className="py-1.5 px-2">Localidad</th>
                      <th className="py-1.5 px-2">Alerta</th>
                      <th className="py-1.5 px-2 text-right">24/48/72h</th>
                      <th className="py-1.5 px-2 text-right">Ráfaga 72h</th>
                      <th className="py-1.5 px-2">Disparador</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {[...statuses]
                      .sort(
                        (a, b) =>
                          b.risk.severityRank - a.risk.severityRank ||
                          b.metrics.maxWindGusts - a.metrics.maxWindGusts ||
                          b.metrics.rainForecast72h - a.metrics.rainForecast72h
                      )
                      .slice(0, 8)
                      .map((s) => (
                        <tr key={s.municipality.id}>
                          <td className="py-1.5 px-2 font-semibold text-slate-900">{s.municipality.nombre}</td>
                          <td className="py-1.5 px-2">
                            <span
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                              style={{ backgroundColor: s.risk.colorHex, color: s.risk.level === 'AMARILLO' ? '#0f172a' : '#fff' }}
                            >
                              {s.risk.level}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-right font-mono text-[#1e3a8a]">
                            {s.metrics.rainForecast24h}/{s.metrics.rainForecast48h}/<strong>{s.metrics.rainForecast72h}mm</strong>
                          </td>
                          <td className="py-1.5 px-2 text-right font-mono font-bold text-orange-700">
                            {s.metrics.maxWindGusts} km/h
                          </td>
                          <td className="py-1.5 px-2 text-[10px] text-slate-600">{s.risk.riskTrigger}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* SECCIÓN 4: Síntesis Regional */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
            <h3 className="text-xs font-bold text-[#1e3a8a] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#0284c7]" />
              <span>4. Matriz Regional para Despliegue de Recursos (Por Región de La Pampa)</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] font-semibold text-slate-600 border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="py-2 px-3">Región / Zona Operativa</th>
                    <th className="py-2 px-3 text-center">Localidades</th>
                    <th className="py-2 px-3 text-center">En Alerta</th>
                    <th className="py-2 px-3">Mayor Lluvia 24h</th>
                    <th className="py-2 px-3">Mayor Pronóstico 72h</th>
                    <th className="py-2 px-3">Mayor Ráfaga (72h)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reportData.regionalSummary.map((reg) => (
                    <tr key={reg.zona} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-bold text-slate-900">{reg.zona}</td>
                      <td className="py-2 px-3 text-center font-mono text-slate-600">{reg.count}</td>
                      <td className="py-2 px-3 text-center font-mono">
                        <span
                          className={`px-2 py-0.5 rounded font-bold ${
                            reg.alertsCount > 0
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {reg.alertsCount}
                        </span>
                      </td>
                      <td className="py-2 px-3 font-mono text-[#0284c7]">
                        {reg.maxRain24h > 0 ? `${reg.maxRain24h} mm (${reg.maxRain24hMuni})` : '0.0 mm'}
                      </td>
                      <td className="py-2 px-3 font-mono text-[#1e3a8a]">
                        {reg.maxForecast72h > 0 ? `${reg.maxForecast72h} mm (${reg.maxForecast72hMuni})` : '0.0 mm'}
                      </td>
                      <td className="py-2 px-3 font-mono text-orange-700 font-semibold">
                        {reg.maxWind72h} km/h ({reg.maxWind72hMuni})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECCIÓN 5: Monitoreo Hidrológico Cuenca del Río V */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <h3 className="text-xs font-bold text-[#1e3a8a] flex items-center gap-2">
                <Waves className="w-4 h-4 text-[#0284c7]" />
                <span>5. Monitoreo Hidrológico — Cuenca del Río V (SAT Triprovincial)</span>
              </h3>
              {rioVData && (
                <div className="flex items-center gap-3 text-xs">
                  <span
                    className={`font-bold ${
                      rioVData.overallStatus === 'EVACUACION' || rioVData.overallStatus === 'ALERTA'
                        ? 'text-red-700'
                        : rioVData.overallStatus === 'PRECAUCION'
                        ? 'text-orange-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    Estado: {rioVData.overallLabel}
                  </span>
                  <span className="text-slate-300">·</span>
                  <a
                    href={rioVData.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0284c7] hover:text-[#1e3a8a] hover:underline inline-flex items-center gap-1 font-medium"
                  >
                    <span>Fuente SAT Río V</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>

            {rioVData ? (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="text-[10px] text-slate-500 font-semibold block">Estación Margarita (Control)</span>
                    <span className="text-lg font-extrabold font-mono tabular-nums text-[#0284c7]">
                      {rioVData.margaritaStation ? `${rioVData.margaritaStation.nivelActual.toFixed(2)} m` : 'S/D'}
                    </span>
                    <span className="text-[10px] text-slate-600 block mt-0.5">
                      {rioVData.margaritaStation
                        ? `${rioVData.margaritaStation.variacionTexto} · Alerta ${rioVData.margaritaStation.cotaAlerta.toFixed(2)} m`
                        : 'Sin lectura'}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="text-[10px] text-slate-500 font-semibold block">Retención / Derrame</span>
                    <span className="text-sm font-extrabold text-[#1e3a8a] block mt-0.5 leading-snug">
                      {rioVData.retentionState}
                    </span>
                    <span className="text-[10px] text-slate-600 block mt-0.5">
                      {rioVData.precautionCount} en precaución · {rioVData.alertCount} en alerta
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="text-[10px] text-slate-500 font-semibold block">Tránsito de Onda a Norte LP</span>
                    <span className="text-lg font-extrabold font-mono tabular-nums text-[#1e3a8a]">
                      {rioVData.transitWindowDays}
                    </span>
                    <span className="text-[10px] text-slate-600 block mt-0.5">
                      {rioVData.transitDatesEstimate}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="text-[10px] text-slate-500 font-semibold block">Estaciones en Crecida / Lluvia 24h</span>
                    <span className="text-lg font-extrabold font-mono tabular-nums text-teal-700">
                      {rioVData.growingStations.length} est. · {rioVData.maxRain24hMm} mm
                    </span>
                    <span className="text-[10px] text-slate-600 block mt-0.5">
                      Actualizado {rioVData.fetchedAt}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <strong className="text-[#1e3a8a]">Diagnóstico operativo:</strong> {rioVData.bannerMessage}
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] font-semibold text-slate-600 border-b border-slate-200 bg-slate-50">
                      <tr>
                        <th className="py-2 px-3">Estación</th>
                        <th className="py-2 px-3">Río / Distrito</th>
                        <th className="py-2 px-3 text-right">Nivel Actual</th>
                        <th className="py-2 px-3 text-right">Variación</th>
                        <th className="py-2 px-3 text-right">Alerta / Evac.</th>
                        <th className="py-2 px-3 text-right">Lluvia 24h</th>
                        <th className="py-2 px-3">Ventana LP</th>
                        <th className="py-2 px-3">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {rioVData.stations.map((st) => (
                        <tr key={st.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-bold text-slate-900">{st.nombre}</td>
                          <td className="py-2 px-3 text-slate-600">
                            {st.rio} · {st.distrito}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-[#1e3a8a]">
                            {st.nivelActual.toFixed(2)} m
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                            {st.variacionTexto}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                            {st.cotaAlerta.toFixed(2)} / {st.cotaEvac.toFixed(2)} m
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0284c7]">
                            {st.lluvia24hMm} mm
                          </td>
                          <td className="py-2 px-3 text-slate-600">{st.ventanaOndaLP}</td>
                          <td className="py-2 px-3">
                            <span
                              className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                st.severity === 'EVACUACION' || st.severity === 'ALERTA'
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : st.severity === 'PRECAUCION'
                                  ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {st.estado}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                Sincronizando datos en vivo del SAT Triprovincial Cuenca del Río V...
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

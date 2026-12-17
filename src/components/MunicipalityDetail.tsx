import React, { useState, useEffect } from 'react';
import { MunicipalityStatus, FieldReportOverride } from '../types/satp';
import { formatRemainingValidity, FIELD_REPORT_TTL_MS } from '../services/satpEngine';
import {
  Wind,
  Clock,
  AlertTriangle,
  Shield,
  Compass,
  Send,
  History,
  TrendingUp,
  Edit3,
  Check,
  RotateCcw,
  Radio,
  Droplets
} from 'lucide-react';

interface MunicipalityDetailProps {
  status: MunicipalityStatus;
  onOpenCommunication: () => void;
  onSaveFieldReport?: (report: FieldReportOverride) => void;
  onRemoveFieldReport?: (municipalityId: string) => void;
}

export const MunicipalityDetail: React.FC<MunicipalityDetailProps> = ({
  status,
  onOpenCommunication,
  onSaveFieldReport,
  onRemoveFieldReport
}) => {
  const { municipality, metrics, risk, fieldReport } = status;

  const [isEditingField, setIsEditingField] = useState(false);
  const [rainInput, setRainInput] = useState<string>(String(metrics.rainPast24h));
  const [windInput, setWindInput] = useState<string>(String(metrics.maxWindPast24h));
  const [notesInput, setNotesInput] = useState<string>(fieldReport?.notes || '');

  useEffect(() => {
    setRainInput(String(metrics.rainPast24h));
    setWindInput(String(metrics.maxWindPast24h));
    setNotesInput(fieldReport?.notes || '');
    setIsEditingField(false);
  }, [municipality.id, metrics.rainPast24h, metrics.maxWindPast24h, fieldReport]);

  const levelStyles = {
    ROJO: {
      border: 'border-red-300',
      badgeBg: 'bg-red-600 text-white'
    },
    NARANJA: {
      border: 'border-orange-300',
      badgeBg: 'bg-orange-600 text-white'
    },
    AMARILLO: {
      border: 'border-amber-300',
      badgeBg: 'bg-amber-400 text-slate-950 font-bold'
    },
    VERDE: {
      border: 'border-slate-200',
      badgeBg: 'bg-emerald-600 text-white'
    }
  }[risk.level];

  const handleSubmitFieldReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveFieldReport) return;
    const rainVal = Math.max(0, parseFloat(rainInput) || 0);
    const windVal = Math.max(0, parseFloat(windInput) || 0);
    const nowMs = Date.now();

    onSaveFieldReport({
      municipalityId: municipality.id,
      rainPast24h: rainVal,
      peakPast24h: Math.round(rainVal * 0.55 * 10) / 10,
      maxWindPast24h: windVal,
      source: `Reporte Oficial Municipio de ${municipality.nombre} / Pluviómetro Local`,
      notes:
        notesInput.trim() ||
        `Medición terrestre validada por Defensa Civil de ${municipality.nombre}.`,
      reportedAt: new Date(nowMs).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
      createdAtMs: nowMs,
      expiresAtMs: nowMs + FIELD_REPORT_TTL_MS
    });
    setIsEditingField(false);
  };

  return (
    <div className={`w-full rounded-xl border ${levelStyles.border} bg-white p-4 shadow-sm flex flex-col gap-3.5 transition-all`}>
      {/* Header de la Localidad */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-extrabold text-[#1e3a8a] tracking-tight">
              {municipality.nombre}
            </h3>
            <span className={`px-2 py-0.5 text-[11px] uppercase font-extrabold rounded ${levelStyles.badgeBg}`}>
              ALERTA {risk.level}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-1">
            <span>{municipality.zona}</span>
            <span>·</span>
            <span>Depto. {municipality.cabecera}</span>
            {risk.riskTrigger !== 'NORMAL' && (
              <>
                <span>·</span>
                <span className="font-semibold text-amber-700">{risk.riskTrigger}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-sky-700 mt-1 font-medium">
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate max-w-[260px]" title={municipality.cuenca}>
              Cuenca: {municipality.cuenca}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsEditingField(!isEditingField)}
            title="Cargar o corregir mm y viento reportados por pluviómetro en tierra"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-colors cursor-pointer ${
              fieldReport
                ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{fieldReport ? 'Local Activo' : 'Reporte Local'}</span>
          </button>

          <button
            onClick={onOpenCommunication}
            className="px-3 py-1.5 bg-[#0284c7] hover:bg-sky-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Comunicado</span>
          </button>
        </div>
      </div>

      {/* Formulario rápido de Carga en Terreno */}
      {isEditingField && (
        <form
          onSubmit={handleSubmitFieldReport}
          className="bg-amber-50/70 border border-amber-300 rounded-xl p-3 space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-900 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-amber-700" />
              <span>Pluviómetro Local ({municipality.nombre})</span>
            </span>
            {fieldReport && onRemoveFieldReport && (
              <button
                type="button"
                onClick={() => {
                  onRemoveFieldReport(municipality.id);
                  setIsEditingField(false);
                }}
                className="text-[11px] text-slate-600 hover:text-red-700 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar Open-Meteo</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-700 font-semibold block mb-1">
                Lluvia medida 24h (mm)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={rainInput}
                onChange={(e) => setRainInput(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-mono text-xs focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-700 font-semibold block mb-1">
                Ráfagas medidas (km/h)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={windInput}
                onChange={(e) => setWindInput(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-mono text-xs focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] text-slate-700 font-semibold block mb-1">
              Observación de campo
            </label>
            <input
              type="text"
              placeholder="Ej: 45 mm en planta urbana, calles anegadas..."
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 text-xs focus:outline-none focus:border-sky-600"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditingField(false)}
              className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-3 py-1 bg-[#1e3a8a] hover:bg-blue-900 text-white font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Aplicar</span>
            </button>
          </div>
        </form>
      )}

      {/* BLOQUE 1: ÚLTIMAS 24 HORAS + HUMEDAD DE SUELO */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1e3a8a]">
            <History className="w-4 h-4 text-[#0284c7]" />
            <span>Balance de las últimas 24 horas</span>
          </div>
          {fieldReport ? (
            <div className="text-[11px] font-mono text-amber-800 font-semibold flex items-center gap-1.5">
              <span>Reporte Local</span>
              <span>·</span>
              <span>{formatRemainingValidity(fieldReport)}</span>
            </div>
          ) : (
            <span className="text-[11px] font-mono text-sky-700 font-medium">Open-Meteo</span>
          )}
        </div>

        <p className="text-xs text-slate-700 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-200">
          {metrics.past24hNarrative}
        </p>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="bg-white border border-slate-200 rounded-lg p-2">
            <span className="text-[10px] text-slate-500 font-semibold block">Lluvia 24h</span>
            <div className="text-base font-extrabold font-mono tabular-nums text-[#0284c7]">
              {metrics.rainPast24h} <span className="text-[10px] font-sans text-slate-500">mm</span>
            </div>
            <span className="text-[10px] text-slate-500 block">
              {fieldReport && fieldReport.openMeteoRain24h !== undefined
                ? `Sat: ${fieldReport.openMeteoRain24h} mm`
                : `48h: ${metrics.rainPast48h} mm`}
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-2">
            <span className="text-[10px] text-slate-500 font-semibold block">Pico 24h</span>
            <div className="text-base font-extrabold font-mono tabular-nums text-amber-700">
              {metrics.peakPast24h} <span className="text-[10px] font-sans text-slate-500">mm/h</span>
            </div>
            <span className="text-[10px] text-slate-500 truncate block">{metrics.peakPast24hTime}</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-2">
            <span className="text-[10px] text-slate-500 font-semibold block">Viento máx.</span>
            <div className={`text-base font-extrabold font-mono tabular-nums ${metrics.maxWindPast24h >= 50 ? 'text-orange-700' : 'text-slate-800'}`}>
              {metrics.maxWindPast24h} <span className="text-[10px] font-sans text-slate-500">km/h</span>
            </div>
            <span className="text-[10px] text-slate-500 truncate block">{metrics.maxWindPast24hTime}</span>
          </div>
        </div>

        {/* Humedad de Suelo Real (Open-Meteo: 0–7 cm y 7–28 cm en m³/m³) */}
        {(() => {
          const sm0 = metrics.soilMoisture0to7cm;
          const sm7 = metrics.soilMoisture7to28cm;
          const comp = metrics.soilMoistureComposite;
          const satPct = comp !== null ? Math.min(100, Math.round((comp / 0.45) * 100)) : 0;
          const isSaturated = metrics.soilSaturationLevel === 'Saturado / Riesgo de anegamiento';
          const isModerate = metrics.soilSaturationLevel === 'Humedad moderada';

          const statusColor = isSaturated
            ? 'text-red-700 bg-red-50 border-red-200'
            : isModerate
            ? 'text-amber-800 bg-amber-50 border-amber-200'
            : 'text-emerald-700 bg-emerald-50 border-emerald-200';

          const barColor = isSaturated
            ? 'bg-red-600'
            : isModerate
            ? 'bg-amber-500'
            : 'bg-teal-600';

          return (
            <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-teal-600" />
                  <span>Humedad de suelo real (Open-Meteo)</span>
                </span>
                <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusColor}`}>
                  {metrics.soilSaturationLevel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                <div className="bg-slate-50 border border-slate-200 rounded px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-500">0–7 cm:</span>
                  <span className="text-teal-700 font-bold">
                    {sm0 !== null ? `${sm0.toFixed(3)} m³/m³` : 'S/D'}
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-500">7–28 cm:</span>
                  <span className="text-sky-700 font-bold">
                    {sm7 !== null ? `${sm7.toFixed(3)} m³/m³` : 'S/D'}
                  </span>
                </div>
              </div>

              {comp !== null && (
                <div className="space-y-1">
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${satPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>Perfil 0–28 cm: {(comp * 100).toFixed(1)}% ({comp.toFixed(3)} m³/m³)</span>
                    <span>Saturación: ≥0.340</span>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* BLOQUE 2: PRONÓSTICO 24h / 48h / 72h */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1e3a8a]">
            <TrendingUp className="w-4 h-4 text-[#0284c7]" />
            <span>Pronóstico 24h / 48h / 72h y ráfagas</span>
          </div>
          <span className="text-[11px] font-mono text-slate-500">Open-Meteo</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white border border-slate-200 rounded-lg p-2 text-center">
            <span className="text-[10px] text-slate-500 font-semibold block">Próx. 24h</span>
            <div className="text-lg font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
              {metrics.rainForecast24h} <span className="text-[10px] font-sans text-slate-500">mm</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-2 text-center">
            <span className="text-[10px] text-slate-500 font-semibold block">Próx. 48h</span>
            <div className="text-lg font-extrabold font-mono tabular-nums text-[#0284c7] mt-0.5">
              {metrics.rainForecast48h} <span className="text-[10px] font-sans text-slate-500">mm</span>
            </div>
          </div>

          <div className="bg-white border border-sky-200 rounded-lg p-2 text-center">
            <span className="text-[10px] text-[#1e3a8a] font-semibold block">Próx. 72h</span>
            <div className="text-lg font-extrabold font-mono tabular-nums text-[#1e3a8a] mt-0.5">
              {metrics.rainForecast72h} <span className="text-[10px] font-sans text-slate-500">mm</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-semibold block">Pico lluvia previsto</span>
              <div className="text-sm font-bold font-mono tabular-nums text-amber-700">
                {metrics.peakHourlyForecast} mm/h
              </div>
              <span className="text-[10px] text-slate-500 truncate block">{metrics.peakHourlyTime}</span>
            </div>
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          </div>

          <div
            className={`bg-white border rounded-lg p-2.5 flex items-center justify-between ${
              metrics.maxWindGusts >= 70
                ? 'border-orange-300 bg-orange-50/50'
                : metrics.maxWindGusts >= 50
                ? 'border-amber-300 bg-amber-50/50'
                : 'border-slate-200'
            }`}
          >
            <div>
              <span className="text-[10px] text-slate-500 font-semibold block">Ráfagas (72h)</span>
              <div
                className={`text-sm font-bold font-mono tabular-nums ${
                  metrics.maxWindGusts >= 70
                    ? 'text-orange-700'
                    : metrics.maxWindGusts >= 50
                    ? 'text-amber-700'
                    : 'text-slate-800'
                }`}
              >
                {metrics.maxWindGusts} km/h
              </div>
              <span className="text-[10px] text-slate-500 truncate block">{metrics.maxWindTime}</span>
            </div>
            <Wind className="w-4 h-4 text-orange-600 shrink-0" />
          </div>
        </div>
      </div>

      {/* Impacto y Acción */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Impacto territorial</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">{risk.impact}</p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-1">
            <Shield className="w-3.5 h-3.5 text-[#0284c7]" />
            <span>Acción Protección Civil</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">{risk.operationalAction}</p>
        </div>
      </div>
    </div>
  );
};

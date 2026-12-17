import React, { useState, useMemo } from 'react';
import { MunicipalityStatus, RioVSummary } from '../types/satp';
import { RIO_V_BASE_URL } from '../services/rioVService';
import {
  Waves,
  ExternalLink,
  RefreshCw,
  Droplets,
  MapPin,
  ArrowRight,
  Globe,
  Table2
} from 'lucide-react';

interface RioVBasinPanelProps {
  rioVData: RioVSummary | null;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  laPampaStatuses: MunicipalityStatus[];
  onSelectLaPampaMunicipality: (status: MunicipalityStatus) => void;
  onShowOnMap: () => void;
}

type RioVTabMode = 'web_original' | 'cruce_lp';

const NORTHERN_LP_CORRIDOR_IDS = new Set([
  'realico',
  'bernardo-larroude',
  'coronel-hilario-lagos',
  'intendente-alvear',
  'general-pico',
  'alta-italia',
  'rancul',
  'sarah',
  'ceballos',
  'falucho',
  'ojeda',
  'vertiz'
]);

export const RioVBasinPanel: React.FC<RioVBasinPanelProps> = ({
  rioVData,
  isLoading,
  onRefresh,
  laPampaStatuses,
  onSelectLaPampaMunicipality,
  onShowOnMap
}) => {
  // Por defecto mostramos la web original SAT Triprovincial Cuenca del Río V integrada directamente
  const [viewMode, setViewMode] = useState<RioVTabMode>('web_original');
  const [iframeNonce, setIframeNonce] = useState<number>(0);

  const northernLPStatuses = useMemo(() => {
    const matched = laPampaStatuses.filter(
      (s) =>
        NORTHERN_LP_CORRIDOR_IDS.has(s.municipality.id) ||
        s.municipality.cuenca.toLowerCase().includes('quinto') ||
        s.municipality.zona === 'Norte' ||
        s.municipality.zona === 'Noreste'
    );
    return matched
      .sort((a, b) => {
        const aPriority = NORTHERN_LP_CORRIDOR_IDS.has(a.municipality.id) ? 1 : 0;
        const bPriority = NORTHERN_LP_CORRIDOR_IDS.has(b.municipality.id) ? 1 : 0;
        if (bPriority !== aPriority) return bPriority - aPriority;
        return (
          (b.metrics.soilMoistureComposite ?? 0) +
          b.metrics.rainPast48h * 0.01 -
          ((a.metrics.soilMoistureComposite ?? 0) + a.metrics.rainPast48h * 0.01)
        );
      })
      .slice(0, 10);
  }, [laPampaStatuses]);

  const handleReloadIframe = () => {
    setIframeNonce((n) => n + 1);
    onRefresh();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Barra superior limpia de la pestaña Cuenca Río V */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              onClick={() => setViewMode('web_original')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'web_original'
                  ? 'bg-[#1e3a8a] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Plataforma SAT Cuenca Río V</span>
            </button>
            <button
              onClick={() => setViewMode('cruce_lp')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'cruce_lp'
                  ? 'bg-[#1e3a8a] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Cruce Hidrológico con Norte de La Pampa</span>
            </button>
          </div>

          <span className="text-xs text-slate-500 hidden lg:inline">
            San Luis · Córdoba · La Pampa
            {rioVData ? ` · ${rioVData.stations.length} estaciones INA activas` : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={onShowOnMap}
            className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Ver Estaciones en Mapa LP</span>
          </button>

          <button
            onClick={handleReloadIframe}
            disabled={isLoading}
            className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-sky-600' : ''}`} />
            <span>Recargar</span>
          </button>

          <a
            href={RIO_V_BASE_URL}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 bg-white hover:bg-slate-50 text-[#1e3a8a] border border-slate-300 font-semibold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>Abrir externa</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* MODO 1 (POR DEFECTO): WEB ORIGINAL INTEGRADA DIRECTAMENTE */}
      {viewMode === 'web_original' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <iframe
            key={iframeNonce}
            title="SAT Triprovincial - Cuenca del Río V"
            src={RIO_V_BASE_URL}
            className="w-full h-[calc(100vh-210px)] min-h-[760px] border-0 bg-white block"
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}

      {/* MODO 2: CRUCE HIDROLÓGICO INA CON HUMEDAD DE SUELO DEL NORTE PAMPEANO */}
      {viewMode === 'cruce_lp' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#1e3a8a] flex items-center gap-2">
                  <Waves className="w-4 h-4 text-sky-600" />
                  <span>Estaciones Hidrológicas INA — Cuenca del Río V</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sincronizado en vivo desde {rioVData?.csvUrl ? 'resumen_cruce_rio_v_triprovincial.csv' : 'SAT Río V'}
                </p>
              </div>
              {rioVData && (
                <span className="text-xs font-mono text-slate-500">
                  Actualizado {rioVData.fetchedAt}
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                    <th className="py-2.5 px-3">Estación</th>
                    <th className="py-2.5 px-3 text-right">Nivel Actual</th>
                    <th className="py-2.5 px-3 text-center">Variación</th>
                    <th className="py-2.5 px-3 text-right">Cota Alerta / Evac</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-3 text-right">Onda LP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(rioVData?.stations || []).map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{st.nombre}</div>
                        <div className="text-[11px] text-slate-500">{st.rio} · {st.distrito}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                        {st.nivelActual.toFixed(2)} m
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                            st.variacionNum >= 0.2
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {st.variacionTexto}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {st.cotaAlerta.toFixed(1)} m / {st.cotaEvac.toFixed(1)} m
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            st.severity === 'EVACUACION'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : st.severity === 'ALERTA'
                              ? 'bg-orange-50 text-orange-700 border-orange-200'
                              : st.severity === 'PRECAUCION'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {st.estado}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-amber-700">
                        {st.ventanaOndaLP}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
            <div className="border-b border-slate-200 pb-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                <Droplets className="w-4 h-4" />
                <span>Zona Receptora · Norte y Noreste de La Pampa</span>
              </div>
              <h3 className="text-sm font-bold text-[#1e3a8a] mt-1">
                Humedad de Suelo Real y Lluvia 72h en Corredor de Ingreso
              </h3>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
              {northernLPStatuses.map((item) => {
                const sm07 = item.metrics.soilMoisture0to7cm;
                const sm728 = item.metrics.soilMoisture7to28cm;
                const isSaturated = item.metrics.soilSaturationLevel.includes('Saturado');
                const isModerate = item.metrics.soilSaturationLevel.includes('moderada');

                return (
                  <button
                    key={item.municipality.id}
                    onClick={() => onSelectLaPampaMunicipality(item)}
                    className="w-full text-left bg-white hover:bg-slate-50 px-3 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {item.municipality.nombre}{' '}
                        <span className="font-normal text-slate-500">({item.municipality.cabecera})</span>
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-600 mt-0.5">
                        24h: <strong className="text-sky-700">{item.metrics.rainPast24h} mm</strong> · 72h:{' '}
                        <strong className="text-[#1e3a8a]">{item.metrics.rainForecast72h} mm</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold border ${
                          isSaturated
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : isModerate
                            ? 'bg-teal-50 text-teal-700 border-teal-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {sm07 !== null ? `${sm07.toFixed(2)}/${sm728?.toFixed(2) ?? '-'} m³/m³` : 'S/D'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { MunicipalityStatus } from '../types/satp';
import { Droplets, Search, ChevronRight, CheckCircle2, Clock, Eye, FileSpreadsheet } from 'lucide-react';

interface RecentRainfallPanelProps {
  statuses: MunicipalityStatus[];
  selectedStatus: MunicipalityStatus | null;
  onSelectMunicipality: (status: MunicipalityStatus) => void;
  onSwitchToObserved24hLayer: () => void;
  onOpenExcelModal?: () => void;
}

export const RecentRainfallPanel: React.FC<RecentRainfallPanelProps> = ({
  statuses,
  selectedStatus,
  onSelectMunicipality,
  onSwitchToObserved24hLayer,
  onOpenExcelModal
}) => {
  const [filterMode, setFilterMode] = useState<'rain24h' | 'rain48h' | 'forecast24h'>('rain24h');
  const [searchQuery, setSearchQuery] = useState('');

  const localReportsCount = useMemo(
    () => statuses.filter((s) => Boolean(s.fieldReport)).length,
    [statuses]
  );

  const withRain24h = useMemo(() => {
    return statuses
      .filter((s) => s.metrics.rainPast24h > 0)
      .sort((a, b) => b.metrics.rainPast24h - a.metrics.rainPast24h);
  }, [statuses]);

  const withRain48h = useMemo(() => {
    return statuses
      .filter((s) => s.metrics.rainPast48h > 0)
      .sort((a, b) => b.metrics.rainPast48h - a.metrics.rainPast48h);
  }, [statuses]);

  const withForecast24h = useMemo(() => {
    return statuses
      .filter((s) => s.metrics.rainForecast24h > 0)
      .sort((a, b) => b.metrics.rainForecast24h - a.metrics.rainForecast24h);
  }, [statuses]);

  const activeList = useMemo(() => {
    const base =
      filterMode === 'rain24h'
        ? withRain24h
        : filterMode === 'rain48h'
        ? withRain48h
        : withForecast24h;

    if (!searchQuery.trim()) return base;
    const q = searchQuery.toLowerCase();
    return base.filter(
      (s) =>
        s.municipality.nombre.toLowerCase().includes(q) ||
        s.municipality.zona.toLowerCase().includes(q) ||
        s.municipality.cuenca.toLowerCase().includes(q)
    );
  }, [filterMode, withRain24h, withRain48h, withForecast24h, searchQuery]);

  const maxRain24h = withRain24h.length > 0 ? withRain24h[0] : null;

  return (
    <div className="h-[560px] bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between">
      {/* Encabezado */}
      <div className="flex flex-col gap-2.5 border-b border-slate-200 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
              <Droplets className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1e3a8a] leading-tight">
                Detector de Lluvias (24h)
              </h3>
              <p className="text-[11px] text-slate-500">
                {localReportsCount} Local · {statuses.length - localReportsCount} Open-Meteo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {onOpenExcelModal && (
              <button
                onClick={onOpenExcelModal}
                title="Subir Excel con reportes locales de las últimas 24h"
                className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="w-3 h-3" />
                <span>Excel</span>
              </button>
            )}
            <button
              onClick={onSwitchToObserved24hLayer}
              title="Pintar el mapa con la lluvia de las últimas 24h"
              className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <Eye className="w-3 h-3" />
              <span>Mapa</span>
            </button>
          </div>
        </div>

        {/* Resumen numérico */}
        <div className="grid grid-cols-2 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
          <div>
            <span className="text-[10px] text-slate-500 font-semibold block">Con lluvia (24h)</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-extrabold font-mono tabular-nums text-[#0284c7]">
                {withRain24h.length}
              </span>
              <span className="text-[11px] text-slate-500">de {statuses.length}</span>
            </div>
          </div>

          <div className="border-l border-slate-200 pl-2.5">
            <span className="text-[10px] text-slate-500 font-semibold block">Máximo 24h</span>
            {maxRain24h ? (
              <div className="mt-0.5">
                <span className="text-sm font-bold font-mono tabular-nums text-amber-700 block">
                  {maxRain24h.metrics.rainPast24h} mm
                </span>
                <span className="text-[10px] text-slate-600 truncate block">
                  {maxRain24h.municipality.nombre}
                </span>
              </div>
            ) : (
              <div className="mt-1 text-xs font-mono text-emerald-700 font-semibold">
                0.0 mm (Sin lluvias)
              </div>
            )}
          </div>
        </div>

        {/* Selector de ventana */}
        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-[11px]">
          <button
            onClick={() => setFilterMode('rain24h')}
            className={`py-1 px-1.5 rounded font-semibold transition-colors cursor-pointer text-center ${
              filterMode === 'rain24h'
                ? 'bg-[#0284c7] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Últ. 24h ({withRain24h.length})
          </button>
          <button
            onClick={() => setFilterMode('rain48h')}
            className={`py-1 px-1.5 rounded font-semibold transition-colors cursor-pointer text-center ${
              filterMode === 'rain48h'
                ? 'bg-[#0284c7] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Últ. 48h ({withRain48h.length})
          </button>
          <button
            onClick={() => setFilterMode('forecast24h')}
            className={`py-1 px-1.5 rounded font-semibold transition-colors cursor-pointer text-center ${
              filterMode === 'forecast24h'
                ? 'bg-[#1e3a8a] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Próx. 24h ({withForecast24h.length})
          </button>
        </div>

        {/* Buscador */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar localidad o región..."
            className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-600"
          />
        </div>
      </div>

      {/* Listado */}
      <div className="flex-1 overflow-y-auto my-2 pr-1 space-y-1.5">
        {activeList.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 bg-slate-50 rounded-lg border border-slate-200">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mb-2" />
            <p className="text-xs font-semibold text-slate-800">
              {filterMode === 'rain24h'
                ? 'Sin precipitaciones en las últimas 24 horas'
                : filterMode === 'rain48h'
                ? 'Sin precipitaciones en las últimas 48 horas'
                : 'Sin lluvias previstas para las próximas 24 horas'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 max-w-[220px]">
              {filterMode === 'rain24h' && withRain48h.length > 0
                ? `No llovió en las últimas 24h, pero ${withRain48h.length} localidades registraron lluvia hace 24–48h.`
                : `Las ${statuses.length} localidades de La Pampa presentan 0.0 mm en esta ventana temporal según Open-Meteo.`}
            </p>
            {filterMode === 'rain24h' && withRain48h.length > 0 && (
              <button
                onClick={() => setFilterMode('rain48h')}
                className="mt-3 px-3 py-1.5 bg-[#1e3a8a] hover:bg-blue-900 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                Ver las {withRain48h.length} con lluvia en 48h
              </button>
            )}
          </div>
        ) : (
          activeList.map((item, idx) => {
            const isSelected = selectedStatus?.municipality.id === item.municipality.id;
            const mmValue =
              filterMode === 'rain24h'
                ? item.metrics.rainPast24h
                : filterMode === 'rain48h'
                ? item.metrics.rainPast48h
                : item.metrics.rainForecast24h;

            return (
              <button
                key={item.municipality.id}
                onClick={() => onSelectMunicipality(item)}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-sky-50 border-sky-500 ring-1 ring-sky-400/40'
                    : 'bg-white hover:bg-slate-50 border-slate-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono text-slate-400 font-bold">#{idx + 1}</span>
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {item.municipality.nombre}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {item.fieldReport ? '· Local' : '· Open-Meteo'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5 truncate">
                    <span>{item.municipality.zona}</span>
                    {filterMode === 'rain24h' && item.metrics.maxWindPast24h >= 50 && (
                      <>
                        <span>·</span>
                        <span className="text-amber-700 font-mono font-semibold">
                          Ráf. {item.metrics.maxWindPast24h} km/h
                        </span>
                      </>
                    )}
                    {filterMode === 'rain24h' && item.metrics.peakPast24h > 0 && item.metrics.maxWindPast24h < 50 && (
                      <>
                        <span>·</span>
                        <span className="text-amber-700 flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          Pico: {item.metrics.peakPast24h} mm/h
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0 flex items-center gap-1.5">
                  <div>
                    <span
                      className={`text-sm font-extrabold font-mono tabular-nums block leading-none ${
                        mmValue >= 40
                          ? 'text-orange-700'
                          : mmValue >= 15
                          ? 'text-amber-700'
                          : 'text-[#0284c7]'
                      }`}
                    >
                      {mmValue} mm
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono uppercase">
                      {filterMode === 'rain24h'
                        ? 'últ. 24h'
                        : filterMode === 'rain48h'
                        ? 'últ. 48h'
                        : 'próx. 24h'}
                    </span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Pie del listado */}
      <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
        <span>Clic en una localidad para inspeccionar</span>
        <span className="font-mono text-[#1e3a8a] font-semibold">Total: {activeList.length}</span>
      </div>
    </div>
  );
};

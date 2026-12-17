import React, { useMemo, useState } from 'react';
import { MunicipalityStatus, MapLayerMode } from '../types/satp';
import {
  CloudRain,
  CloudLightning,
  Sun,
  ExternalLink,
  AlertTriangle,
  Radio,
  ChevronDown,
  ChevronUp,
  Loader2
} from 'lucide-react';

interface LiveSituationBannerProps {
  statuses: MunicipalityStatus[];
  selectedStatus: MunicipalityStatus | null;
  isLoading: boolean;
  lastFetchTime: string;
  onSelectMunicipality: (status: MunicipalityStatus) => void;
  onSwitchMapLayer: (layer: MapLayerMode) => void;
}

export const LiveSituationBanner: React.FC<LiveSituationBannerProps> = ({
  statuses,
  selectedStatus,
  isLoading,
  lastFetchTime,
  onSelectMunicipality,
  onSwitchMapLayer
}) => {
  const [showAllActive, setShowAllActive] = useState(false);

  const summary = useMemo(() => {
    const rainingNow = statuses
      .filter((s) => s.metrics.isRainingNow)
      .sort((a, b) => {
        if (a.metrics.isStormNow !== b.metrics.isStormNow) {
          return a.metrics.isStormNow ? -1 : 1;
        }
        return b.metrics.currentPrecipitation - a.metrics.currentPrecipitation;
      });

    const stormsNow = rainingNow.filter((s) => s.metrics.isStormNow);

    const rainLast3hList = statuses
      .filter((s) => s.metrics.rainLast3h > 0)
      .sort((a, b) => b.metrics.rainLast3h - a.metrics.rainLast3h);

    const rainNext3hList = statuses
      .filter((s) => s.metrics.rainNext3h > 0)
      .sort((a, b) => b.metrics.rainNext3h - a.metrics.rainNext3h);

    const rainy24hList = statuses
      .filter((s) => s.metrics.rainPast24h > 0)
      .sort((a, b) => b.metrics.rainPast24h - a.metrics.rainPast24h);

    const observedAt =
      statuses.find((s) => s.metrics.currentObservedAt)?.metrics.currentObservedAt || lastFetchTime;

    return {
      rainingNow,
      stormsNow,
      rainLast3hList,
      rainNext3hList,
      rainy24hList,
      observedAt
    };
  }, [statuses, lastFetchTime]);

  const hasStorms = summary.stormsNow.length > 0;
  const hasActiveRain = summary.rainingNow.length > 0;
  const totalCount = statuses.length || 80;

  const visibleActiveList = showAllActive
    ? summary.rainingNow
    : summary.rainingNow.slice(0, 8);

  const handleJumpToLocality = (item: MunicipalityStatus, layer: MapLayerMode) => {
    onSelectMunicipality(item);
    onSwitchMapLayer(layer);
  };

  return (
    <section
      aria-label="Pantallazo rápido de precipitaciones en tiempo real y alertas del SMN"
      className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Bloque Izquierdo: Detector de Precipitaciones en Tiempo Real */}
        <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                  isLoading && statuses.length === 0
                    ? 'bg-slate-50 border-slate-200 text-slate-500'
                    : hasStorms
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : hasActiveRain
                    ? 'bg-sky-50 border-sky-200 text-sky-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                {isLoading && statuses.length === 0 ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : hasStorms ? (
                  <CloudLightning className="w-5 h-5" />
                ) : hasActiveRain ? (
                  <CloudRain className="w-5 h-5" />
                ) : (
                  <Sun className="w-5 h-5" />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span className="font-semibold text-[#1e3a8a] inline-flex items-center gap-1">
                    <Radio className="w-3.5 h-3.5 text-sky-600" />
                    <span>Precipitaciones en Tiempo Real</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Provincia de La Pampa</span>
                  {summary.observedAt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        Lectura {summary.observedAt}
                      </span>
                    </>
                  )}
                </div>

                <h2
                  className={`text-base sm:text-lg font-extrabold tracking-tight mt-0.5 ${
                    isLoading && statuses.length === 0
                      ? 'text-slate-700'
                      : hasStorms
                      ? 'text-red-700'
                      : hasActiveRain
                      ? 'text-[#0369a1]'
                      : 'text-slate-900'
                  }`}
                >
                  {isLoading && statuses.length === 0
                    ? 'Verificando núcleos de precipitación en tiempo real...'
                    : hasStorms
                    ? `Tormentas y lluvias activas en ${summary.rainingNow.length} ${
                        summary.rainingNow.length === 1 ? 'localidad' : 'localidades'
                      } ahora`
                    : hasActiveRain
                    ? `Precipitaciones activas ahora en ${summary.rainingNow.length} de ${totalCount} localidades`
                    : `Sin precipitaciones activas en este momento (${totalCount} localidades)`}
                </h2>
              </div>
            </div>
          </div>

          {/* Indicadores rápidos de ventana inmediata (texto limpio sin píldoras estáticas) */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 border-t border-slate-100 pt-2.5">
            <span>
              En curso ahora:{' '}
              <strong
                className={`font-mono tabular-nums ${
                  hasActiveRain ? 'text-sky-700' : 'text-emerald-700'
                }`}
              >
                {summary.rainingNow.length}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Últimas 3h:{' '}
              <strong className="font-mono tabular-nums text-slate-800">
                {summary.rainLast3hList.length}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Próx. 3h:{' '}
              <strong className="font-mono tabular-nums text-slate-800">
                {summary.rainNext3hList.length}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Acumulado 24h:{' '}
              <strong className="font-mono tabular-nums text-slate-800">
                {summary.rainy24hList.length} de {totalCount}
              </strong>
            </span>
          </div>

          {/* Dónde está lloviendo / frentes inmediatos / top 24h (botones interactivos para enfocar en el mapa) */}
          {!isLoading || statuses.length > 0 ? (
            hasActiveRain ? (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-700 mr-1">
                    Dónde llueve ahora:
                  </span>
                  {visibleActiveList.map((item) => {
                    const isSelected = selectedStatus?.municipality.id === item.municipality.id;
                    return (
                      <button
                        key={item.municipality.id}
                        type="button"
                        onClick={() => handleJumpToLocality(item, 'observed_24h')}
                        className={`px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#0284c7] text-white border-sky-700 font-bold'
                            : item.metrics.isStormNow
                            ? 'bg-red-50 hover:bg-red-100 text-red-900 border-red-200 font-medium'
                            : 'bg-sky-50 hover:bg-sky-100 text-slate-800 border-sky-200 font-medium'
                        }`}
                        title={`${item.municipality.nombre} (${item.municipality.cabecera}) — ${item.metrics.currentWeatherLabel}`}
                      >
                        <span>{item.municipality.nombre}</span>
                        <span
                          className={`font-mono tabular-nums font-bold ${
                            isSelected
                              ? 'text-sky-100'
                              : item.metrics.isStormNow
                              ? 'text-red-700'
                              : 'text-sky-700'
                          }`}
                        >
                          {item.metrics.currentPrecipitation > 0
                            ? `${item.metrics.currentPrecipitation} mm`
                            : item.metrics.currentWeatherLabel}
                        </span>
                      </button>
                    );
                  })}

                  {summary.rainingNow.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setShowAllActive((v) => !v)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        {showAllActive
                          ? 'Ver menos'
                          : `+${summary.rainingNow.length - 8} más`}
                      </span>
                      {showAllActive ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            ) : summary.rainNext3hList.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-700 mr-1">
                  Lluvia prevista en próximas 3h:
                </span>
                {summary.rainNext3hList.slice(0, 6).map((item) => {
                  const isSelected = selectedStatus?.municipality.id === item.municipality.id;
                  return (
                    <button
                      key={item.municipality.id}
                      type="button"
                      onClick={() => handleJumpToLocality(item, 'forecast_24h')}
                      className={`px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] font-bold'
                          : 'bg-slate-50 hover:bg-sky-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span>{item.municipality.nombre}</span>
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          isSelected ? 'text-sky-200' : 'text-sky-700'
                        }`}
                      >
                        {item.metrics.rainNext3h} mm
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : summary.rainLast3hList.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-700 mr-1">
                  Actividad reciente (últimas 3h):
                </span>
                {summary.rainLast3hList.slice(0, 6).map((item) => {
                  const isSelected = selectedStatus?.municipality.id === item.municipality.id;
                  return (
                    <button
                      key={item.municipality.id}
                      type="button"
                      onClick={() => handleJumpToLocality(item, 'observed_24h')}
                      className={`px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#0284c7] text-white border-sky-700 font-bold'
                          : 'bg-slate-50 hover:bg-sky-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span>{item.municipality.nombre}</span>
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          isSelected ? 'text-sky-100' : 'text-sky-700'
                        }`}
                      >
                        {item.metrics.rainLast3h} mm
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : summary.rainy24hList.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-700 mr-1">
                  Mayores registros en 24h:
                </span>
                {summary.rainy24hList.slice(0, 6).map((item) => {
                  const isSelected = selectedStatus?.municipality.id === item.municipality.id;
                  return (
                    <button
                      key={item.municipality.id}
                      type="button"
                      onClick={() => handleJumpToLocality(item, 'observed_24h')}
                      className={`px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#0284c7] text-white border-sky-700 font-bold'
                          : 'bg-slate-50 hover:bg-sky-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span>{item.municipality.nombre}</span>
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          isSelected ? 'text-sky-100' : 'text-sky-700'
                        }`}
                      >
                        {item.metrics.rainPast24h} mm
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                No se detectan núcleos de lluvia en curso ni precipitaciones acumuladas en las últimas 24 horas sobre los 22 departamentos pampeanos.
              </p>
            )
          ) : null}
        </div>

        {/* Bloque Derecho: Acceso Directo a Alertas Oficiales del SMN */}
        <div className="lg:col-span-4 p-4 sm:p-5 bg-slate-50/70 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <h3 className="text-sm font-extrabold text-[#1e3a8a]">
                Alertas Oficiales del SMN
              </h3>
            </div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Consultá el Sistema de Alerta Temprana (SAT) del Servicio Meteorológico Nacional para verificar alertas vigentes y avisos a muy corto plazo en La Pampa.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <a
              href="https://www.smn.gob.ar/alertas"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 px-4 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-sm whitespace-nowrap"
            >
              <span>Ver Alertas del SMN</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>

            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
              <a
                href="https://www.smn.gob.ar/avisos_a_muy_corto_plazo"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0284c7] hover:text-[#1e3a8a] hover:underline font-medium whitespace-nowrap"
              >
                Avisos a Muy Corto Plazo
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.smn.gob.ar/radar"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0284c7] hover:text-[#1e3a8a] hover:underline font-medium whitespace-nowrap"
              >
                Radar SMN
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.smn.gob.ar/satelite"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0284c7] hover:text-[#1e3a8a] hover:underline font-medium whitespace-nowrap"
              >
                Satélite
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

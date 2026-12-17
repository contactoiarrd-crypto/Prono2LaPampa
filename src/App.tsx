import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { MunicipalityStatus, MapLayerMode, FieldReportOverride, ActiveTab, RioVSummary } from './types/satp';
import { LOCALIDADES_LA_PAMPA } from './data/municipalities';
import {
  fetchAllLiveMunicipalities,
  saveFieldReport,
  saveBulkFieldReports,
  removeFieldReport,
  clearAllFieldReports,
  applyFieldReportToStatus,
  isFieldReportExpired,
  getFieldReports
} from './services/satpEngine';
import { fetchRioVLiveData } from './services/rioVService';
import { SATPHeader } from './components/SATPHeader';
import { SATPMap } from './components/SATPMap';
import { TimeSeriesChart } from './components/TimeSeriesChart';
import { MunicipalityDetail } from './components/MunicipalityDetail';
import { RiskRankingTable } from './components/RiskRankingTable';
import { RiskCommunicationRoom } from './components/RiskCommunicationRoom';
import { RiskMatrixModal } from './components/RiskMatrixModal';
import { RecentRainfallPanel } from './components/RecentRainfallPanel';
import { ProvincialExecutiveReportModal } from './components/ProvincialExecutiveReportModal';
import { ExcelLocalReportsModal } from './components/ExcelLocalReportsModal';
import { RioVBasinPanel } from './components/RioVBasinPanel';
import { LiveSituationBanner } from './components/LiveSituationBanner';
import {
  AlertOctagon,
  CloudRain,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Code2,
  X,
  ExternalLink,
  History,
  TrendingUp,
  Droplets,
  Wind,
  FileText,
  FileSpreadsheet,
  Waves,
  ArrowRight
} from 'lucide-react';

export default function App() {
  const [statuses, setStatuses] = useState<MunicipalityStatus[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<MunicipalityStatus | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('tablero');
  const [mapLayer, setMapLayer] = useState<MapLayerMode>('observed_24h');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isMatrixOpen, setIsMatrixOpen] = useState<boolean>(false);
  const [isExecutiveReportOpen, setIsExecutiveReportOpen] = useState<boolean>(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState<boolean>(false);
  const [liveLatencyMs, setLiveLatencyMs] = useState<number>(0);
  const [lastFetchTime, setLastFetchTime] = useState<string>('');
  const [isApiInspectorOpen, setIsApiInspectorOpen] = useState<boolean>(false);
  const [rawApiSample, setRawApiSample] = useState<any>(null);

  // Estado integrado en vivo: SAT Triprovincial Cuenca del Río V (GitHub Pages)
  const [rioVData, setRioVData] = useState<RioVSummary | null>(null);
  const [isRioVLoading, setIsRioVLoading] = useState<boolean>(true);
  const [rioVError, setRioVError] = useState<string | null>(null);
  const [showRioVOverlay, setShowRioVOverlay] = useState<boolean>(true);

  // Actualización automática periódica (en minutos: 5, 10, 15 o 0 = manual)
  const [autoRefreshMinutes, setAutoRefreshMinutes] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('satp_lp_auto_refresh_min');
      if (saved !== null) {
        const parsed = Number(saved);
        if ([0, 5, 10, 15].includes(parsed)) return parsed;
      }
    } catch {
      // ignorar errores de almacenamiento
    }
    return 5;
  });
  const lastRefreshMsRef = useRef<number>(Date.now());

  const handleChangeAutoRefresh = (minutes: number) => {
    setAutoRefreshMinutes(minutes);
    try {
      localStorage.setItem('satp_lp_auto_refresh_min', String(minutes));
    } catch {
      // ignorar errores de almacenamiento
    }
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const { statuses: liveStatuses, responseTimeMs } = await fetchAllLiveMunicipalities(LOCALIDADES_LA_PAMPA);

      setStatuses(liveStatuses);
      setLiveLatencyMs(responseTimeMs);
      lastRefreshMsRef.current = Date.now();
      setLastFetchTime(new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

      setSelectedStatus((prev) => {
        if (prev) {
          const found = liveStatuses.find((s) => s.municipality.id === prev.municipality.id);
          return found || liveStatuses[0];
        }
        const activeRaining = [...liveStatuses]
          .filter((s) => s.metrics.isRainingNow)
          .sort((a, b) => b.metrics.currentPrecipitation - a.metrics.currentPrecipitation);
        if (activeRaining[0]) {
          return activeRaining[0];
        }
        const sortedByPast24h = [...liveStatuses].sort((a, b) => b.metrics.rainPast24h - a.metrics.rainPast24h);
        if (sortedByPast24h[0] && sortedByPast24h[0].metrics.rainPast24h > 0) {
          return sortedByPast24h[0];
        }
        const withRain = liveStatuses.find((s) => s.metrics.rainForecast72h > 0 || s.metrics.rainPast24h > 0);
        return withRain || liveStatuses.find((s) => s.municipality.id === 'santa-rosa') || liveStatuses[0];
      });
    } catch (err: any) {
      console.error('Error cargando Open-Meteo:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadRioVData = useCallback(async () => {
    setIsRioVLoading(true);
    setRioVError(null);
    try {
      const summary = await fetchRioVLiveData();
      setRioVData(summary);
    } catch (err: any) {
      console.error('Error cargando SAT Cuenca Río V:', err);
      setRioVError(err?.message || 'Error al sincronizar la Cuenca del Río V.');
    } finally {
      setIsRioVLoading(false);
    }
  }, []);

  const handleRefreshAll = useCallback(() => {
    loadData();
    loadRioVData();
  }, [loadData, loadRioVData]);

  useEffect(() => {
    loadData();
    loadRioVData();
  }, [loadData, loadRioVData]);

  // Refresco automático en vivo de Open-Meteo + SAT Cuenca Río V (pausa si la pestaña está oculta y actualiza al volver)
  useEffect(() => {
    if (autoRefreshMinutes <= 0) return;
    const intervalMs = autoRefreshMinutes * 60 * 1000;

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        handleRefreshAll();
      }
    }, intervalMs);

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastRefreshMsRef.current >= intervalMs
      ) {
        handleRefreshAll();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [autoRefreshMinutes, handleRefreshAll]);

  useEffect(() => {
    const timer = setInterval(() => {
      const nowMs = Date.now();
      const hasAnyExpired = statuses.some(
        (s) => s.fieldReport && isFieldReportExpired(s.fieldReport, nowMs)
      );
      if (hasAnyExpired) {
        getFieldReports();
        loadData();
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [statuses, loadData]);

  const handleSaveFieldReport = (report: FieldReportOverride) => {
    saveFieldReport(report);
    setStatuses((prev) => {
      const updated = prev.map((s) =>
        s.municipality.id === report.municipalityId
          ? applyFieldReportToStatus(s, report)
          : s
      );
      const target = updated.find((s) => s.municipality.id === report.municipalityId);
      if (target) setSelectedStatus(target);
      return updated;
    });
  };

  const handleApplyBulkReports = (reports: FieldReportOverride[], replaceExisting: boolean) => {
    saveBulkFieldReports(reports, replaceExisting);
    loadData();
  };

  const handleRemoveFieldReport = (municipalityId: string) => {
    removeFieldReport(municipalityId);
    loadData();
  };

  const handleClearAllReports = () => {
    clearAllFieldReports();
    loadData();
  };

  const handleInspectRawApi = async () => {
    if (!selectedStatus) return;
    setIsApiInspectorOpen(true);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${selectedStatus.municipality.lat}&longitude=${selectedStatus.municipality.lon}&current=precipitation,rain,showers,weather_code,wind_gusts_10m&hourly=precipitation,precipitation_probability,wind_gusts_10m,soil_moisture_0_to_7cm,soil_moisture_7_to_28cm&past_hours=48&forecast_hours=72&timezone=America%2FArgentina%2FBuenos_Aires`;
      const res = await fetch(url);
      const data = await res.json();
      setRawApiSample(data);
    } catch (e: any) {
      setRawApiSample({ error: e.message });
    }
  };

  const handleSelectMunicipality = (status: MunicipalityStatus) => {
    setSelectedStatus(status);
  };

  const handleOpenCommunication = (status?: MunicipalityStatus) => {
    if (status) setSelectedStatus(status);
    setActiveTab('comunicacion');
  };

  const alertCount = useMemo(() => {
    const localCount = statuses.filter((s) => Boolean(s.fieldReport)).length;
    return {
      rojo: statuses.filter((s) => s.risk.level === 'ROJO').length,
      naranja: statuses.filter((s) => s.risk.level === 'NARANJA').length,
      amarillo: statuses.filter((s) => s.risk.level === 'AMARILLO').length,
      verde: statuses.filter((s) => s.risk.level === 'VERDE').length,
      porLluvia: statuses.filter((s) => s.risk.riskTrigger === 'PLUVIOMÉTRICO').length,
      porViento: statuses.filter((s) => s.risk.riskTrigger === 'EÓLICO (VIENTO)').length,
      combinado: statuses.filter((s) => s.risk.riskTrigger === 'COMBINADO (LLUVIA + VIENTO)').length,
      localCount,
      openMeteoCount: statuses.length - localCount
    };
  }, [statuses]);

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-800 flex flex-col font-sans selection:bg-sky-200 selection:text-slate-900">
      {/* Barra de Navegación Institucional (#1e3a8a) */}
      <SATPHeader
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'matriz') {
            setIsMatrixOpen(true);
          } else {
            setActiveTab(tab);
          }
        }}
        onRefresh={handleRefreshAll}
        onOpenExecutiveReport={() => setIsExecutiveReportOpen(true)}
        onOpenExcelModal={() => setIsExcelModalOpen(true)}
        isLoading={isLoading || isRioVLoading}
        alertCount={alertCount}
        rioVStatus={rioVData?.overallStatus}
      />

      {/* Navegación móvil compacta */}
      <div className="md:hidden flex items-center gap-2 overflow-x-auto px-4 py-2 bg-[#0f172a] border-b border-slate-800 text-xs">
        <button
          onClick={() => setActiveTab('tablero')}
          className={`px-3 py-1 rounded-md whitespace-nowrap font-semibold ${
            activeTab === 'tablero' ? 'bg-sky-500 text-white' : 'text-slate-300'
          }`}
        >
          Tablero y Mapa
        </button>
        <button
          onClick={() => setActiveTab('riov')}
          className={`px-3 py-1 rounded-md whitespace-nowrap font-semibold flex items-center gap-1 ${
            activeTab === 'riov' ? 'bg-sky-500 text-white' : 'text-sky-300'
          }`}
        >
          <Waves className="w-3 h-3" />
          <span>Cuenca Río V</span>
        </button>
        <button
          onClick={() => setActiveTab('ranking')}
          className={`px-3 py-1 rounded-md whitespace-nowrap font-semibold ${
            activeTab === 'ranking' ? 'bg-sky-500 text-white' : 'text-slate-300'
          }`}
        >
          Ranking
        </button>
        <button
          onClick={() => setActiveTab('comunicacion')}
          className={`px-3 py-1 rounded-md whitespace-nowrap font-semibold ${
            activeTab === 'comunicacion' ? 'bg-sky-500 text-white' : 'text-slate-300'
          }`}
        >
          Comunicación
        </button>
      </div>

      {/* Banner En Vivo: Alerta Hidrológica Cuenca del Río V (mismo estilo institucional que SAT Río V) */}
      {rioVData && activeTab !== 'riov' && (
        <div
          className={`w-full px-4 sm:px-6 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 text-white ${
            rioVData.overallStatus === 'EVACUACION' || rioVData.overallStatus === 'ALERTA'
              ? 'bg-[#b91c1c]'
              : rioVData.overallStatus === 'PRECAUCION'
              ? 'bg-[#b91c1c]'
              : 'bg-emerald-700'
          }`}
        >
          <div className="max-w-[1600px] w-full mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              <Waves className="w-4 h-4 shrink-0" />
              <span>{rioVData.bannerMessage}</span>
            </div>
            <button
              onClick={() => setActiveTab('riov')}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition-colors cursor-pointer shrink-0"
            >
              <span>Abrir SAT Cuenca Río V</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Contenido Principal */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-6 flex flex-col gap-5">
        {/* Portada: Pantallazo Rápido en Tiempo Real + Alertas SMN + KPIs de La Pampa */}
        {activeTab !== 'riov' && (
          <div className="flex flex-col gap-4">
            <LiveSituationBanner
              statuses={statuses}
              selectedStatus={selectedStatus}
              isLoading={isLoading}
              lastFetchTime={lastFetchTime}
              onSelectMunicipality={(status) => {
                handleSelectMunicipality(status);
                setActiveTab('tablero');
              }}
              onSwitchMapLayer={(layer) => {
                setMapLayer(layer);
                setActiveTab('tablero');
              }}
            />

            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1e3a8a]">
                    Monitoreo Hidrometeorológico y Eólico · Provincia de La Pampa
                  </h1>
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{statuses.length || LOCALIDADES_LA_PAMPA.length} localidades en 22 departamentos</span>
                    <span>·</span>
                    <span className="font-medium text-amber-700">{alertCount.localCount} con reporte local</span>
                    <span>·</span>
                    <span className="font-medium text-sky-700">{alertCount.openMeteoCount} Open-Meteo</span>
                    {lastFetchTime && (
                      <>
                        <span>·</span>
                        <span className="font-mono text-slate-600">
                          Actualizado {lastFetchTime} ({liveLatencyMs} ms)
                        </span>
                        <span>·</span>
                        <label className="inline-flex items-center gap-1 text-slate-600">
                          <span>Auto:</span>
                          <select
                            aria-label="Frecuencia de actualización automática"
                            value={autoRefreshMinutes}
                            onChange={(e) => handleChangeAutoRefresh(Number(e.target.value))}
                            className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-xs font-semibold text-[#1e3a8a] cursor-pointer focus:outline-none focus:border-sky-500"
                          >
                            <option value={5}>cada 5 min</option>
                            <option value={10}>cada 10 min</option>
                            <option value={15}>cada 15 min</option>
                            <option value={0}>manual</option>
                          </select>
                        </label>
                        <span>·</span>
                        <button
                          onClick={handleInspectRawApi}
                          className="text-sky-700 hover:text-sky-900 underline inline-flex items-center gap-1 cursor-pointer font-medium"
                        >
                          <Code2 className="w-3 h-3" />
                          <span>Verificar telemetría</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Controles de ventanas y exportaciones */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    onClick={() => setIsExcelModalOpen(true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Subir Excel (24h)</span>
                  </button>

                  <button
                    onClick={() => setIsExecutiveReportOpen(true)}
                    className="px-3 py-1.5 bg-[#0284c7] hover:bg-sky-700 text-white font-semibold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Informe Ejecutivo LP</span>
                  </button>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
                    <span className="flex items-center gap-1 px-1.5 text-slate-500 text-[11px] font-medium">
                      <TrendingUp className="w-3.5 h-3.5 text-sky-600" />
                      <span>Pron.:</span>
                    </span>
                    <button
                      onClick={() => setMapLayer('forecast_24h')}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                        mapLayer === 'forecast_24h' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      24h
                    </button>
                    <button
                      onClick={() => setMapLayer('forecast_48h')}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                        mapLayer === 'forecast_48h' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      48h
                    </button>
                    <button
                      onClick={() => setMapLayer('forecast_72h')}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                        mapLayer === 'forecast_72h' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      72h
                    </button>
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
                    <span className="flex items-center gap-1 px-1.5 text-slate-500 text-[11px] font-medium">
                      <History className="w-3.5 h-3.5 text-sky-600" />
                      <span>Obs.:</span>
                    </span>
                    <button
                      onClick={() => setMapLayer('observed_24h')}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                        mapLayer === 'observed_24h' ? 'bg-[#0284c7] text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      24h
                    </button>
                    <button
                      onClick={() => setMapLayer('observed_48h')}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                        mapLayer === 'observed_48h' ? 'bg-[#0284c7] text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      48h
                    </button>
                    <button
                      onClick={() => setMapLayer('soil_moisture')}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1 ${
                        mapLayer === 'soil_moisture' ? 'bg-teal-600 text-white' : 'text-teal-700 hover:text-teal-900'
                      }`}
                    >
                      <Droplets className="w-3 h-3" />
                      <span>Suelo</span>
                    </button>
                    <button
                      onClick={() => setMapLayer('wind_gusts')}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1 ${
                        mapLayer === 'wind_gusts' ? 'bg-amber-600 text-white' : 'text-amber-700 hover:text-amber-900'
                      }`}
                    >
                      <Wind className="w-3 h-3" />
                      <span>Viento</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* KPI Strip Superior de Alertas Activas */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-red-700 font-bold block">Alerta Roja</span>
                    <span className="text-2xl font-extrabold font-mono tabular-nums text-red-700">{alertCount.rojo}</span>
                    <span className="text-[11px] text-slate-500 block">&gt;70mm/24h o Viento &ge;90km/h</span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-red-100 border border-red-200 flex items-center justify-center text-red-700 shrink-0">
                    <AlertOctagon className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-orange-700 font-bold block">Alerta Naranja</span>
                    <span className="text-2xl font-extrabold font-mono tabular-nums text-orange-700">{alertCount.naranja}</span>
                    <span className="text-[11px] text-slate-500 block">40-70mm/24h o Viento 70-89km/h</span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-orange-100 border border-orange-200 flex items-center justify-center text-orange-700 shrink-0">
                    <CloudRain className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-amber-700 font-bold block">Alerta Amarilla</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold font-mono tabular-nums text-amber-700">{alertCount.amarillo}</span>
                      {(alertCount.porViento > 0 || alertCount.porLluvia > 0) && (
                        <span className="text-[11px] font-mono text-slate-500">
                          ({alertCount.porLluvia} lluvia · {alertCount.porViento} viento)
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 block">15-40mm/24h o Viento 50-69km/h</span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
                    <Wind className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-emerald-700 font-bold block">Condición Verde</span>
                    <span className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700">{alertCount.verde}</span>
                    <span className="text-[11px] text-slate-500 block">Lluvia &lt;15mm y Viento &lt;50km/h</span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Visualización según Pestaña Activa */}
        {activeTab === 'riov' ? (
          <RioVBasinPanel
            rioVData={rioVData}
            isLoading={isRioVLoading}
            error={rioVError}
            onRefresh={loadRioVData}
            laPampaStatuses={statuses}
            onSelectLaPampaMunicipality={(s) => {
              handleSelectMunicipality(s);
              setActiveTab('tablero');
            }}
            onShowOnMap={() => {
              setShowRioVOverlay(true);
              setActiveTab('tablero');
            }}
          />
        ) : isLoading && statuses.length === 0 ? (
          <div className="h-96 flex flex-col items-center justify-center gap-3 bg-white rounded-xl border border-slate-200 shadow-sm">
            <Loader2 className="w-8 h-8 text-sky-600 animate-spin" />
            <span className="text-sm text-slate-600 font-medium">
              Consultando en tiempo real Open-Meteo para las {LOCALIDADES_LA_PAMPA.length} localidades de La Pampa...
            </span>
          </div>
        ) : (
          <>
            {activeTab === 'tablero' && (
              <div className="flex flex-col gap-4">
                {/* Grid 3 Columnas: Mapa Vectorial + Listado Rápido Lluvia 24h + Diagnóstico Localidad */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  <div className="lg:col-span-5 h-[560px]">
                    <SATPMap
                      statuses={statuses}
                      selectedStatus={selectedStatus}
                      onSelectMunicipality={handleSelectMunicipality}
                      mapLayer={mapLayer}
                      setMapLayer={setMapLayer}
                      rioVStations={rioVData?.stations || []}
                      showRioVOverlay={showRioVOverlay}
                      onToggleRioVOverlay={() => setShowRioVOverlay((v) => !v)}
                      onOpenRioVTab={() => setActiveTab('riov')}
                    />
                  </div>

                  <div className="lg:col-span-3 h-[560px]">
                    <RecentRainfallPanel
                      statuses={statuses}
                      selectedStatus={selectedStatus}
                      onSelectMunicipality={handleSelectMunicipality}
                      onSwitchToObserved24hLayer={() => setMapLayer('observed_24h')}
                      onOpenExcelModal={() => setIsExcelModalOpen(true)}
                    />
                  </div>

                  <div className="lg:col-span-4 flex flex-col justify-between">
                    {selectedStatus ? (
                      <MunicipalityDetail
                        status={selectedStatus}
                        onOpenCommunication={() => handleOpenCommunication(selectedStatus)}
                        onSaveFieldReport={handleSaveFieldReport}
                        onRemoveFieldReport={handleRemoveFieldReport}
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center bg-white rounded-xl border border-slate-200 p-6 text-slate-500 text-sm shadow-sm">
                        Seleccione una localidad en el mapa para inspeccionar.
                      </div>
                    )}
                  </div>
                </div>

                {/* Serie Temporal Pluviométrica Expandida (48h pasadas + 72h futuras) */}
                {selectedStatus && (
                  <TimeSeriesChart
                    hourlyPoints={selectedStatus.hourlySeries}
                    municipalityName={selectedStatus.municipality.nombre}
                    peakHourlyForecast={selectedStatus.metrics.peakHourlyForecast}
                    peakHourlyTime={selectedStatus.metrics.peakHourlyTime}
                  />
                )}
              </div>
            )}

            {activeTab === 'ranking' && (
              <RiskRankingTable
                statuses={statuses}
                selectedStatus={selectedStatus}
                onSelectMunicipality={(s) => {
                  handleSelectMunicipality(s);
                  setActiveTab('tablero');
                }}
                onOpenCommunication={(s) => handleOpenCommunication(s)}
              />
            )}

            {activeTab === 'comunicacion' && selectedStatus && (
              <RiskCommunicationRoom
                status={selectedStatus}
                allStatuses={statuses}
                onSelectMunicipality={handleSelectMunicipality}
              />
            )}
          </>
        )}
      </main>

      {/* Modales */}
      <RiskMatrixModal isOpen={isMatrixOpen} onClose={() => setIsMatrixOpen(false)} />

      <ExcelLocalReportsModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        municipalities={LOCALIDADES_LA_PAMPA}
        statuses={statuses}
        onApplyBulkReports={handleApplyBulkReports}
        onRemoveSingleReport={handleRemoveFieldReport}
        onClearAllReports={handleClearAllReports}
      />

      <ProvincialExecutiveReportModal
        isOpen={isExecutiveReportOpen}
        onClose={() => setIsExecutiveReportOpen(false)}
        statuses={statuses}
        lastFetchTime={lastFetchTime}
        rioVData={rioVData}
      />

      {/* Modal de Inspección del API Open-Meteo */}
      {isApiInspectorOpen && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-xl shadow-2xl p-6 relative">
            <button
              onClick={() => setIsApiInspectorOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-slate-200 pb-3 mb-4">
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-700 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Verificación de integración en tiempo real · Open-Meteo API</span>
              </div>
              <h3 className="text-lg font-bold text-[#1e3a8a] mt-1">
                Respuesta cruda oficial · {selectedStatus?.municipality.nombre}
              </h3>
              <p className="text-xs text-slate-600 mt-1 font-mono break-all">
                URL consultada:{' '}
                <a
                  href={`https://api.open-meteo.com/v1/forecast?latitude=${selectedStatus?.municipality.lat}&longitude=${selectedStatus?.municipality.lon}&current=precipitation,rain,showers,weather_code,wind_gusts_10m&hourly=precipitation,precipitation_probability,wind_gusts_10m,soil_moisture_0_to_7cm,soil_moisture_7_to_28cm&past_hours=48&forecast_hours=72&timezone=America%2FArgentina%2FBuenos_Aires`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-700 hover:underline inline-flex items-center gap-1"
                >
                  https://api.open-meteo.com/v1/forecast?latitude={selectedStatus?.municipality.lat}&longitude={selectedStatus?.municipality.lon}...
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 max-h-96 overflow-y-auto text-xs font-mono text-slate-800">
              {rawApiSample ? (
                <pre>{JSON.stringify(rawApiSample, null, 2)}</pre>
              ) : (
                <div className="flex items-center justify-center py-12 text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-600 mr-2" />
                  <span>Obteniendo telemetría en vivo...</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>
                Coordenadas: ({selectedStatus?.municipality.lat}, {selectedStatus?.municipality.lon}) · America/Argentina/Buenos_Aires
              </span>
              <button
                onClick={() => setIsApiInspectorOpen(false)}
                className="px-4 py-1.5 bg-[#1e3a8a] hover:bg-blue-900 text-white rounded-lg font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pie de Página Limpio */}
      <footer className="mt-6 border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span>
            SATP La Pampa · Sistema de Alerta Temprana Pluviométrica y Cuenca del Río V ({LOCALIDADES_LA_PAMPA.length} localidades)
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsMatrixOpen(true)}
            className="hover:text-[#1e3a8a] transition-colors cursor-pointer font-medium"
          >
            Matriz de Umbrales
          </button>
          <span>·</span>
          <span>Defensa Civil La Pampa: 103</span>
          <span>·</span>
          <span>Open-Meteo + SAT Río V</span>
        </div>
      </footer>
    </div>
  );
}

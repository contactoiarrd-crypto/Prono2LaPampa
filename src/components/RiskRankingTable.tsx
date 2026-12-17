import React, { useState, useMemo } from 'react';
import { MunicipalityStatus } from '../types/satp';
import { Search, Filter, ArrowUpDown, ChevronRight, Send } from 'lucide-react';

interface RiskRankingTableProps {
  statuses: MunicipalityStatus[];
  selectedStatus: MunicipalityStatus | null;
  onSelectMunicipality: (status: MunicipalityStatus) => void;
  onOpenCommunication: (status: MunicipalityStatus) => void;
}

export const RiskRankingTable: React.FC<RiskRankingTableProps> = ({
  statuses,
  selectedStatus,
  onSelectMunicipality,
  onOpenCommunication
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'severity' | 'forecast24' | 'forecast48' | 'forecast72' | 'observed24' | 'wind' | 'soil'>('severity');

  const zones = useMemo(() => {
    const set = new Set<string>();
    statuses.forEach((s) => set.add(s.municipality.zona));
    return Array.from(set).sort();
  }, [statuses]);

  const filteredStatuses = useMemo(() => {
    return statuses
      .filter((s) => {
        const matchesSearch =
          s.municipality.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.municipality.cuenca.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.municipality.cabecera.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesZone = selectedZone === 'all' || s.municipality.zona === selectedZone;
        const matchesLevel = selectedLevel === 'all' || s.risk.level === selectedLevel;

        return matchesSearch && matchesZone && matchesLevel;
      })
      .sort((a, b) => {
        if (sortBy === 'severity') {
          if (b.risk.severityRank !== a.risk.severityRank) {
            return b.risk.severityRank - a.risk.severityRank;
          }
          if (b.metrics.rainForecast72h !== a.metrics.rainForecast72h) {
            return b.metrics.rainForecast72h - a.metrics.rainForecast72h;
          }
          return b.metrics.maxWindGusts - a.metrics.maxWindGusts;
        } else if (sortBy === 'forecast24') {
          return b.metrics.rainForecast24h - a.metrics.rainForecast24h;
        } else if (sortBy === 'forecast48') {
          return b.metrics.rainForecast48h - a.metrics.rainForecast48h;
        } else if (sortBy === 'forecast72') {
          return b.metrics.rainForecast72h - a.metrics.rainForecast72h;
        } else if (sortBy === 'wind') {
          return b.metrics.maxWindGusts - a.metrics.maxWindGusts;
        } else if (sortBy === 'soil') {
          return (b.metrics.soilMoistureComposite ?? -1) - (a.metrics.soilMoistureComposite ?? -1);
        } else {
          return b.metrics.rainPast24h - a.metrics.rainPast24h;
        }
      });
  }, [statuses, searchTerm, selectedZone, selectedLevel, sortBy]);

  const counts = useMemo(() => {
    const localCount = statuses.filter((s) => Boolean(s.fieldReport)).length;
    return {
      total: statuses.length,
      rojo: statuses.filter((s) => s.risk.level === 'ROJO').length,
      naranja: statuses.filter((s) => s.risk.level === 'NARANJA').length,
      amarillo: statuses.filter((s) => s.risk.level === 'AMARILLO').length,
      verde: statuses.filter((s) => s.risk.level === 'VERDE').length,
      localCount,
      openMeteoCount: statuses.length - localCount
    };
  }, [statuses]);

  return (
    <div className="w-full bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#1e3a8a] tracking-tight">
            Ranking de Severidad Hidrometeorológica y Eólica · La Pampa ({counts.total} Localidades)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Origen 24h: <strong className="text-amber-700">{counts.localCount} con Reporte Local</strong> ·{' '}
            <strong className="text-sky-700">{counts.openMeteoCount} con Open-Meteo</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 bg-red-50 border border-red-200 text-red-700 rounded">
            Rojo: <strong>{counts.rojo}</strong>
          </span>
          <span className="px-2.5 py-1 bg-orange-50 border border-orange-200 text-orange-700 rounded">
            Naranja: <strong>{counts.naranja}</strong>
          </span>
          <span className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded">
            Amarillo: <strong>{counts.amarillo}</strong>
          </span>
          <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded">
            Verde: <strong>{counts.verde}</strong>
          </span>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por localidad, departamento o cuenca..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-slate-300 text-slate-900 text-xs rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:border-sky-600 placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Filter className="w-3.5 h-3.5 text-slate-500" />
          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            className="bg-white border border-slate-300 text-slate-800 text-xs rounded-lg px-2.5 py-2 focus:outline-none focus:border-sky-600"
          >
            <option value="all">Todas las Zonas</option>
            {zones.map((z) => (
              <option key={z} value={z}>{z}</option>
            ))}
          </select>

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="bg-white border border-slate-300 text-slate-800 text-xs rounded-lg px-2.5 py-2 focus:outline-none focus:border-sky-600"
          >
            <option value="all">Todos los Niveles</option>
            <option value="ROJO">Solo Rojo (Emergencia)</option>
            <option value="NARANJA">Solo Naranja (Alerta)</option>
            <option value="AMARILLO">Solo Amarillo (Vigilancia)</option>
            <option value="VERDE">Solo Verde (Normal)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 text-xs">
          <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 mx-1" />
          {(
            [
              ['severity', 'Severidad'],
              ['observed24', 'Obs. 24h'],
              ['forecast24', 'Pron. 24h'],
              ['forecast48', 'Pron. 48h'],
              ['forecast72', 'Pron. 72h'],
              ['wind', 'Viento'],
              ['soil', 'Humedad Suelo']
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSortBy(key)}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                sortBy === key
                  ? 'bg-[#1e3a8a] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla */}
      <div className="w-full overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 font-semibold text-[11px] border-b border-slate-200">
            <tr>
              <th className="py-3 px-3 w-12 text-center">#</th>
              <th className="py-3 px-3">Localidad / Cuenca</th>
              <th className="py-3 px-3">Región</th>
              <th className="py-3 px-3">Nivel de Alerta</th>
              <th className="py-3 px-3 text-right">Pasadas 24h</th>
              <th className="py-3 px-3 text-right">Pron. 24h</th>
              <th className="py-3 px-3 text-right">Pron. 48h</th>
              <th className="py-3 px-3 text-right">Pron. 72h</th>
              <th className="py-3 px-3 text-right">Pico Horario</th>
              <th className="py-3 px-3 text-right">Ráfagas</th>
              <th className="py-3 px-3 text-right">Suelo (0-7 / 7-28)</th>
              <th className="py-3 px-3 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredStatuses.length === 0 ? (
              <tr>
                <td colSpan={12} className="py-8 text-center text-slate-500">
                  No se encontraron localidades con los filtros seleccionados.
                </td>
              </tr>
            ) : (
              filteredStatuses.map((status, index) => {
                const { municipality, metrics, risk } = status;
                const isSelected = selectedStatus?.municipality.id === municipality.id;

                const badgeBg = {
                  ROJO: 'bg-red-600 text-white',
                  NARANJA: 'bg-orange-600 text-white',
                  AMARILLO: 'bg-amber-400 text-slate-950 font-bold',
                  VERDE: 'bg-emerald-600 text-white'
                }[risk.level];

                return (
                  <tr
                    key={municipality.id}
                    onClick={() => onSelectMunicipality(status)}
                    className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                      isSelected ? 'bg-sky-50/70' : 'bg-white'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center font-mono text-slate-400 font-bold">
                      {index + 1}
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900 text-xs">
                          {municipality.nombre}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {status.fieldReport ? '· Reporte Local' : '· Open-Meteo'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[220px]" title={municipality.cuenca}>
                        {status.fieldReport ? status.fieldReport.source : municipality.cuenca}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-slate-600">{municipality.zona}</td>

                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wide font-extrabold inline-block ${badgeBg}`}>
                        {risk.level}
                      </span>
                      {risk.riskTrigger !== 'NORMAL' && (
                        <div className="text-[10px] text-amber-700 font-mono mt-0.5">
                          {risk.riskTrigger}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                      <div className={metrics.rainPast24h >= 40 ? 'text-orange-700 font-bold' : 'font-semibold'}>
                        {metrics.rainPast24h} mm
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {status.fieldReport
                          ? `Local (Sat: ${status.fieldReport.openMeteoRain24h ?? 0}mm)`
                          : metrics.peakPast24h > 0
                          ? `pico ${metrics.peakPast24h} mm/h`
                          : 'Open-Meteo'}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      <span className={metrics.rainForecast24h >= 40 ? 'text-amber-700 font-bold' : ''}>
                        {metrics.rainForecast24h} mm
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      <span className={metrics.rainForecast48h >= 50 ? 'text-orange-700 font-bold' : ''}>
                        {metrics.rainForecast48h} mm
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1e3a8a] font-bold">
                      <span className={metrics.rainForecast72h >= 70 ? 'text-red-700 font-bold' : ''}>
                        {metrics.rainForecast72h} mm
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-700">
                      <div>{metrics.peakHourlyForecast} mm/h</div>
                      <div className="text-[10px] text-slate-500">{metrics.peakHourlyTime}</div>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      <div
                        className={
                          metrics.maxWindGusts >= 70
                            ? 'text-orange-700 font-bold'
                            : metrics.maxWindGusts >= 50
                            ? 'text-amber-700 font-bold'
                            : 'text-slate-700'
                        }
                      >
                        {metrics.maxWindGusts} km/h
                      </div>
                      <div className="text-[10px] text-slate-500">
                        24h obs: {metrics.maxWindPast24h} km/h
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      <div
                        className={
                          metrics.soilSaturationLevel === 'Saturado / Riesgo de anegamiento'
                            ? 'text-red-700 font-bold'
                            : metrics.soilSaturationLevel === 'Humedad moderada'
                            ? 'text-teal-700 font-semibold'
                            : 'text-slate-600'
                        }
                      >
                        {metrics.soilMoisture0to7cm !== null
                          ? `${metrics.soilMoisture0to7cm.toFixed(2)} / ${metrics.soilMoisture7to28cm?.toFixed(2) ?? '-'}`
                          : 'S/D'}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {metrics.soilMoisture0to7cm !== null ? 'm³/m³' : '-'}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => onOpenCommunication(status)}
                          title="Abrir en Sala de Comunicación"
                          className="p-1.5 hover:bg-sky-50 text-[#0284c7] hover:text-[#1e3a8a] rounded transition-colors cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onSelectMunicipality(status)}
                          title="Inspeccionar en mapa"
                          className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

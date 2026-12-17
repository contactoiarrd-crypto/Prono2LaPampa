import React from 'react';
import { ShieldAlert, RefreshCw, FileText, FileSpreadsheet, Waves } from 'lucide-react';
import { ActiveTab, RioVStationSeverity } from '../types/satp';

interface SATPHeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onRefresh: () => void;
  onOpenExecutiveReport: () => void;
  onOpenExcelModal: () => void;
  isLoading: boolean;
  alertCount: { rojo: number; naranja: number; amarillo: number };
  rioVStatus?: RioVStationSeverity;
}

export const SATPHeader: React.FC<SATPHeaderProps> = ({
  activeTab,
  setActiveTab,
  onRefresh,
  onOpenExecutiveReport,
  onOpenExcelModal,
  isLoading,
  alertCount,
  rioVStatus
}) => {
  const hasSevereAlerts = alertCount.rojo > 0 || alertCount.naranja > 0;
  const hasRioVNotice =
    rioVStatus === 'PRECAUCION' || rioVStatus === 'ALERTA' || rioVStatus === 'EVACUACION';

  return (
    <header className="bg-[#1e3a8a] text-white border-b border-blue-950/30 shadow-sm shrink-0">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-6">
        {/* Zone 1: Institutional brand mark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('tablero');
          }}
          className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-sky-200 transition-colors"
        >
          SATP La Pampa
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-blue-100">
          <button
            onClick={() => setActiveTab('tablero')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'tablero'
                ? 'text-white border-sky-300 font-semibold'
                : 'border-transparent hover:text-white'
            }`}
          >
            Tablero y Mapa
          </button>
          <button
            onClick={() => setActiveTab('riov')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'riov'
                ? 'text-white border-sky-300 font-semibold'
                : 'border-transparent hover:text-white'
            }`}
          >
            <Waves className="w-3.5 h-3.5 text-sky-300" />
            <span>Cuenca Río V</span>
            {hasRioVNotice && (
              <span className="text-[10px] font-mono font-bold text-amber-950 bg-amber-300 px-1.5 py-0.2 rounded">
                {rioVStatus === 'EVACUACION' || rioVStatus === 'ALERTA' ? 'ALERTA' : 'PREC.'}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('ranking')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'ranking'
                ? 'text-white border-sky-300 font-semibold'
                : 'border-transparent hover:text-white'
            }`}
          >
            <span>Ranking</span>
            {hasSevereAlerts && (
              <span className="text-[11px] font-mono font-bold text-white bg-red-600 px-1.5 py-0.2 rounded">
                {alertCount.rojo + alertCount.naranja}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('comunicacion')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'comunicacion'
                ? 'text-white border-sky-300 font-semibold'
                : 'border-transparent hover:text-white'
            }`}
          >
            Comunicación
          </button>
          <button
            onClick={() => setActiveTab('matriz')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'matriz'
                ? 'text-white border-sky-300 font-semibold'
                : 'border-transparent hover:text-white'
            }`}
          >
            Matriz
          </button>
        </nav>

        {/* Zone 3: Operational actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onRefresh}
            disabled={isLoading}
            title="Actualizar datos en vivo"
            className="p-2 text-blue-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer border border-white/20 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-sky-300' : ''}`} />
          </button>

          <button
            onClick={onOpenExcelModal}
            className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Subir Excel</span>
          </button>

          <button
            onClick={onOpenExecutiveReport}
            className="px-3 py-1.5 text-xs font-bold text-[#1e3a8a] bg-white hover:bg-sky-50 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Informe LP</span>
          </button>

          <a
            href="tel:103"
            className="hidden sm:flex px-3 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors whitespace-nowrap shrink-0 items-center gap-1.5 shadow-sm"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>103</span>
          </a>
        </div>
      </div>
    </header>
  );
};

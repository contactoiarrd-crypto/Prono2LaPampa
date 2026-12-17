import React, { useState, useRef, useMemo } from 'react';
import { MunicipalityStatus, MapLayerMode, RioVStation } from '../types/satp';
import {
  Search,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Compass,
  X,
  Waves
} from 'lucide-react';

interface SATPMapProps {
  statuses: MunicipalityStatus[];
  selectedStatus: MunicipalityStatus | null;
  onSelectMunicipality: (status: MunicipalityStatus) => void;
  mapLayer: MapLayerMode;
  setMapLayer: (layer: MapLayerMode) => void;
  rioVStations?: RioVStation[];
  showRioVOverlay?: boolean;
  onToggleRioVOverlay?: () => void;
  onOpenRioVTab?: () => void;
}

const BASE_GEO_BOUNDS = {
  minLat: -39.55,
  maxLat: -34.70,
  minLon: -68.60,
  maxLon: -63.10
};

export const SATPMap: React.FC<SATPMapProps> = ({
  statuses,
  selectedStatus,
  onSelectMunicipality,
  mapLayer,
  setMapLayer,
  rioVStations = [],
  showRioVOverlay = false,
  onToggleRioVOverlay,
  onOpenRioVTab
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [hoveredStatus, setHoveredStatus] = useState<MunicipalityStatus | null>(null);
  const [hoveredRioVStation, setHoveredRioVStation] = useState<RioVStation | null>(null);

  const isRioVActive = showRioVOverlay && rioVStations.length > 0;

  const geoBounds = useMemo(
    () => ({
      ...BASE_GEO_BOUNDS,
      maxLat: isRioVActive ? -32.85 : BASE_GEO_BOUNDS.maxLat
    }),
    [isRioVActive]
  );

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const svgRef = useRef<SVGSVGElement>(null);

  const canvasWidth = 760;
  const canvasHeight = 720;

  const projectCoords = useMemo(() => {
    const latSpan = geoBounds.maxLat - geoBounds.minLat;
    const lonSpan = geoBounds.maxLon - geoBounds.minLon;
    const midLat = (geoBounds.maxLat + geoBounds.minLat) / 2;
    const cosMidLat = Math.cos((midLat * Math.PI) / 180);
    const physicalAspect = (lonSpan * cosMidLat) / latSpan;

    const padY = 52;
    const usableH = canvasHeight - padY * 2;
    const usableW = Math.min(canvasWidth - 64, usableH * physicalAspect);
    const padX = (canvasWidth - usableW) / 2;

    return (lat: number, lon: number) => {
      const x = padX + ((lon - geoBounds.minLon) / lonSpan) * usableW;
      const y = padY + ((geoBounds.maxLat - lat) / latSpan) * usableH;
      return { x, y };
    };
  }, [geoBounds]);

  const laPampaContourPoints = useMemo(() => {
    const rawContour: [number, number][] = [
      [-35.00, -63.39],
      [-35.00, -65.11],
      [-36.00, -65.11],
      [-36.00, -66.65],
      [-36.00, -68.29],
      [-37.57, -68.29],
      [-37.82, -67.72],
      [-38.05, -67.45],
      [-38.18, -67.20],
      [-38.52, -66.85],
      [-38.76, -66.44],
      [-38.82, -65.95],
      [-38.74, -65.45],
      [-38.82, -65.00],
      [-38.88, -64.55],
      [-39.00, -64.08],
      [-39.16, -63.72],
      [-39.28, -63.39],
      [-37.50, -63.39],
      [-36.00, -63.39],
      [-35.00, -63.39]
    ];

    return rawContour
      .map(([lat, lon]) => {
        const p = projectCoords(lat, lon);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');
  }, [projectCoords]);

  const rioColoradoPath = useMemo(() => {
    const coords: [number, number][] = [
      [-37.57, -68.29],
      [-37.82, -67.72],
      [-38.05, -67.45],
      [-38.18, -67.20],
      [-38.52, -66.85],
      [-38.76, -66.44],
      [-38.82, -65.95],
      [-38.74, -65.45],
      [-38.82, -65.00],
      [-38.88, -64.55],
      [-39.00, -64.08],
      [-39.16, -63.72],
      [-39.28, -63.39]
    ];
    return coords
      .map(([lat, lon], idx) => {
        const p = projectCoords(lat, lon);
        return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(' ');
  }, [projectCoords]);

  const rioSaladoChadileuvuPath = useMemo(() => {
    const coords: [number, number][] = [
      [-36.00, -66.65],
      [-36.28, -66.85],
      [-36.68, -66.78],
      [-37.16, -66.68],
      [-37.55, -66.25],
      [-37.95, -66.05],
      [-38.16, -65.86],
      [-38.50, -65.62],
      [-38.74, -65.45]
    ];
    return coords
      .map(([lat, lon], idx) => {
        const p = projectCoords(lat, lon);
        return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(' ');
  }, [projectCoords]);

  const rioAtuelPath = useMemo(() => {
    const coords: [number, number][] = [
      [-36.00, -67.35],
      [-36.26, -67.22],
      [-36.42, -67.12],
      [-36.65, -66.84]
    ];
    return coords
      .map(([lat, lon], idx) => {
        const p = projectCoords(lat, lon);
        return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(' ');
  }, [projectCoords]);

  const rioQuintoPath = useMemo(() => {
    const coords: [number, number][] = [
      [-35.00, -63.88],
      [-35.08, -63.65],
      [-35.24, -63.52],
      [-35.42, -63.39]
    ];
    return coords
      .map(([lat, lon], idx) => {
        const p = projectCoords(lat, lon);
        return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(' ');
  }, [projectCoords]);

  const rioVUpperCorridorPath = useMemo(() => {
    const coords: [number, number][] = [
      [-33.1058, -66.0633],
      [-33.6539, -65.5336],
      [-33.7392, -65.3769],
      [-33.9186, -65.1517],
      [-34.2164, -64.3861],
      [-34.6533, -63.7231],
      [-34.7628, -63.6450],
      [-35.0000, -63.8800]
    ];
    return coords
      .map(([lat, lon], idx) => {
        const p = projectCoords(lat, lon);
        return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(' ');
  }, [projectCoords]);

  const filteredSearchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.trim().toLowerCase();
    return statuses
      .filter(
        (s) =>
          s.municipality.nombre.toLowerCase().includes(query) ||
          s.municipality.cabecera.toLowerCase().includes(query) ||
          s.municipality.zona.toLowerCase().includes(query) ||
          s.municipality.cuenca.toLowerCase().includes(query)
      )
      .slice(0, 8);
  }, [statuses, searchQuery]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setZoom((prev) => Math.min(3.5, Math.max(0.8, Number((prev + delta).toFixed(2)))));
  };

  const handleZoom = (delta: number) => {
    setZoom((prev) => Math.min(3.5, Math.max(0.8, Number((prev + delta).toFixed(2)))));
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleSelectFromSearch = (status: MunicipalityStatus) => {
    onSelectMunicipality(status);
    setSearchQuery('');
    setIsSearchFocused(false);

    const pt = projectCoords(status.municipality.lat, status.municipality.lon);
    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;
    setZoom(1.8);
    setPan({
      x: centerX - pt.x * 1.8,
      y: centerY - pt.y * 1.8
    });
  };

  return (
    <div className="relative w-full h-full min-h-[520px] bg-white rounded-xl overflow-hidden border border-slate-200 shadow-sm flex flex-col select-none">
      {/* Barra Superior Integrada: Capas + Buscador */}
      <div className="absolute top-3 left-3 right-3 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white/95 backdrop-blur-md rounded-lg border border-slate-300 shadow-md pointer-events-auto">
          <div className="flex items-center gap-1 px-1.5 text-xs text-slate-500 font-medium">
            <Layers className="w-3.5 h-3.5 text-[#1e3a8a]" />
            <span className="hidden sm:inline">Capa:</span>
          </div>
          <button
            onClick={() => setMapLayer('forecast_24h')}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mapLayer === 'forecast_24h'
                ? 'bg-[#1e3a8a] text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Pron. 24h
          </button>
          <button
            onClick={() => setMapLayer('forecast_48h')}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mapLayer === 'forecast_48h'
                ? 'bg-[#1e3a8a] text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            48h
          </button>
          <button
            onClick={() => setMapLayer('forecast_72h')}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mapLayer === 'forecast_72h'
                ? 'bg-[#1e3a8a] text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            72h
          </button>
          <button
            onClick={() => setMapLayer('observed_24h')}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mapLayer === 'observed_24h'
                ? 'bg-[#0284c7] text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Lluvia 24h
          </button>
          <button
            onClick={() => setMapLayer('observed_48h')}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mapLayer === 'observed_48h'
                ? 'bg-[#0284c7] text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            48h
          </button>
          <button
            onClick={() => setMapLayer('soil_moisture')}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mapLayer === 'soil_moisture'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-teal-700 hover:bg-teal-50'
            }`}
          >
            Suelo
          </button>
          <button
            onClick={() => setMapLayer('wind_gusts')}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mapLayer === 'wind_gusts'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-amber-700 hover:bg-amber-50'
            }`}
          >
            Viento
          </button>
          {onToggleRioVOverlay && (
            <button
              onClick={onToggleRioVOverlay}
              title="Mostrar u ocultar estaciones hidrológicas INA de la Cuenca del Río V"
              className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 border ${
                showRioVOverlay
                  ? 'bg-sky-50 text-[#1e3a8a] border-sky-400 font-bold'
                  : 'text-slate-600 hover:bg-slate-100 border-slate-200'
              }`}
            >
              <Waves className="w-3 h-3 text-sky-600" />
              <span>Río V ({rioVStations.length})</span>
            </button>
          )}
        </div>

        {/* Buscador de Localidades */}
        <div className="relative w-full sm:w-64 pointer-events-auto">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 absolute left-3 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder={`Buscar localidad (${statuses.length || 80})...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              className="w-full bg-white/95 backdrop-blur-md border border-slate-300 text-slate-900 text-xs rounded-lg pl-8 pr-8 py-1.5 focus:outline-none focus:border-sky-600 shadow-md placeholder-slate-400 font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {isSearchFocused && filteredSearchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-64 overflow-y-auto z-50 divide-y divide-slate-100">
              {filteredSearchResults.map((status) => {
                const badgeBg = {
                  ROJO: 'bg-red-600 text-white',
                  NARANJA: 'bg-orange-600 text-white',
                  AMARILLO: 'bg-amber-400 text-slate-950 font-bold',
                  VERDE: 'bg-emerald-600 text-white'
                }[status.risk.level];

                return (
                  <button
                    key={status.municipality.id}
                    onClick={() => handleSelectFromSearch(status)}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{status.municipality.nombre}</div>
                      <div className="text-[10px] text-slate-500">
                        {status.municipality.zona} · {status.municipality.cabecera}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold shrink-0 ${badgeBg}`}>
                      {status.risk.level}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Controles flotantes de Zoom */}
      <div className="absolute top-24 right-3 z-30 flex flex-col gap-1.5 pointer-events-auto">
        <button
          onClick={() => handleZoom(0.3)}
          title="Acercar mapa"
          className="p-2 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#1e3a8a] rounded-lg border border-slate-300 shadow-sm transition-colors cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleZoom(-0.3)}
          title="Alejar mapa"
          className="p-2 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#1e3a8a] rounded-lg border border-slate-300 shadow-sm transition-colors cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleReset}
          title="Restablecer vista provincial"
          className="p-2 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#1e3a8a] rounded-lg border border-slate-300 shadow-sm transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Etiqueta de cobertura cartográfica */}
      <div className="absolute bottom-14 right-3 z-30 bg-white/95 backdrop-blur-sm border border-slate-300 px-2.5 py-1 rounded-lg text-[11px] font-mono text-[#1e3a8a] shadow-sm flex items-center gap-1.5">
        <Compass className="w-3.5 h-3.5 text-sky-600" />
        <span>La Pampa · {statuses.length} loc.{isRioVActive ? ` + ${rioVStations.length} INA` : ''}</span>
      </div>

      {/* Lienzo SVG Cartográfico Claro */}
      <div
        className="w-full h-full flex-1 cursor-grab active:cursor-grabbing overflow-hidden bg-[#eef4f9]"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="w-full h-full select-none"
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Fondo Cartográfico Claro */}
            <rect x="-2000" y="-2000" width="5000" height="5000" fill="#eef4f9" />

            {/* Cuadrícula Geográfica */}
            {(isRioVActive ? [-33, -34, -35, -36, -37, -38, -39] : [-35, -36, -37, -38, -39]).map((lat) => {
              const p1 = projectCoords(lat, geoBounds.minLon);
              const p2 = projectCoords(lat, geoBounds.maxLon);
              return (
                <g key={`lat-${lat}`}>
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#cbd5e1"
                    strokeWidth="0.7"
                    strokeDasharray="4 6"
                  />
                  <text
                    x={p1.x - 8}
                    y={p1.y + 3}
                    fill="#64748b"
                    fontSize="9"
                    fontFamily="monospace"
                    textAnchor="end"
                  >
                    {Math.abs(lat)}°S
                  </text>
                </g>
              );
            })}

            {[-68, -67, -66, -65, -64].map((lon) => {
              const p1 = projectCoords(geoBounds.maxLat, lon);
              const p2 = projectCoords(geoBounds.minLat, lon);
              return (
                <g key={`lon-${lon}`}>
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#cbd5e1"
                    strokeWidth="0.7"
                    strokeDasharray="4 6"
                  />
                  <text
                    x={p1.x}
                    y={p1.y - 6}
                    fill="#64748b"
                    fontSize="9"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {Math.abs(lon)}°O
                  </text>
                </g>
              );
            })}

            {/* Rótulos sutiles de Provincias Limítrofes */}
            <text
              x={projectCoords(-34.82, -64.25).x}
              y={projectCoords(-34.82, -64.25).y}
              fill="#94a3b8"
              fontSize="10"
              fontWeight="bold"
              letterSpacing="2.5"
              textAnchor="middle"
              fontFamily="sans-serif"
            >
              CÓRDOBA
            </text>
            <text
              x={projectCoords(-35.48, -65.95).x}
              y={projectCoords(-35.48, -65.95).y}
              fill="#94a3b8"
              fontSize="10"
              fontWeight="bold"
              letterSpacing="2.5"
              textAnchor="middle"
              fontFamily="sans-serif"
            >
              SAN LUIS
            </text>
            <text
              x={projectCoords(-36.55, -68.50).x}
              y={projectCoords(-36.55, -68.50).y}
              fill="#94a3b8"
              fontSize="9.5"
              fontWeight="bold"
              letterSpacing="2"
              textAnchor="middle"
              transform={`rotate(-90 ${projectCoords(-36.55, -68.50).x} ${projectCoords(-36.55, -68.50).y})`}
              fontFamily="sans-serif"
            >
              MENDOZA
            </text>
            <text
              x={projectCoords(-37.05, -63.16).x}
              y={projectCoords(-37.05, -63.16).y}
              fill="#94a3b8"
              fontSize="9.5"
              fontWeight="bold"
              letterSpacing="2"
              textAnchor="middle"
              transform={`rotate(90 ${projectCoords(-37.05, -63.16).x} ${projectCoords(-37.05, -63.16).y})`}
              fontFamily="sans-serif"
            >
              BUENOS AIRES
            </text>
            <text
              x={projectCoords(-39.15, -66.30).x}
              y={projectCoords(-39.15, -66.30).y}
              fill="#94a3b8"
              fontSize="11"
              fontWeight="bold"
              letterSpacing="2.5"
              textAnchor="middle"
              fontFamily="sans-serif"
            >
              RÍO NEGRO
            </text>

            {/* Silueta Territorial de la Provincia de La Pampa */}
            <polygon
              points={laPampaContourPoints}
              fill="#ffffff"
              stroke="#1e3a8a"
              strokeWidth="1.8"
            />

            {/* Hidrografía Principal de La Pampa */}
            <path d={rioColoradoPath} fill="none" stroke="#0284c7" strokeWidth="2.2" opacity="0.85" />
            <text
              x={projectCoords(-38.62, -65.90).x}
              y={projectCoords(-38.62, -65.90).y + 14}
              fill="#0369a1"
              fontSize="8.5"
              fontWeight="bold"
              fontFamily="sans-serif"
            >
              Río Colorado
            </text>

            <path
              d={rioSaladoChadileuvuPath}
              fill="none"
              stroke="#0284c7"
              strokeWidth="1.4"
              strokeDasharray="3 2"
              opacity="0.7"
            />
            <text
              x={projectCoords(-36.95, -66.56).x}
              y={projectCoords(-36.95, -66.56).y}
              fill="#0369a1"
              fontSize="7.5"
              fontWeight="bold"
              opacity="0.85"
              fontFamily="sans-serif"
            >
              Río Salado–Chadileuvú
            </text>

            <path
              d={rioAtuelPath}
              fill="none"
              stroke="#0284c7"
              strokeWidth="1.3"
              strokeDasharray="2 2"
              opacity="0.65"
            />
            <text
              x={projectCoords(-36.22, -67.35).x}
              y={projectCoords(-36.22, -67.35).y}
              fill="#0369a1"
              fontSize="7"
              textAnchor="end"
              fontFamily="sans-serif"
            >
              Río Atuel
            </text>

            <path
              d={rioQuintoPath}
              fill="none"
              stroke="#0284c7"
              strokeWidth="1.6"
              strokeDasharray="2 2"
              opacity="0.8"
            />

            {/* Capa Integrada: Corredor Hidrológico Cuenca del Río V */}
            {isRioVActive && (
              <g>
                <path
                  d={rioVUpperCorridorPath}
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="2.4"
                  strokeDasharray="5 3"
                  opacity="0.85"
                />
                <text
                  x={projectCoords(-34.10, -64.85).x}
                  y={projectCoords(-34.10, -64.85).y - 8}
                  fill="#1e3a8a"
                  fontSize="8.5"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                >
                  Cuenca Río V (INA) → Onda LP
                </text>

                {rioVStations.map((st) => {
                  const pt = projectCoords(st.lat, st.lon);
                  const isHovered = hoveredRioVStation?.id === st.id;
                  const isMargarita = st.nombre.toLowerCase().includes('margarita');
                  const isAttention = st.severity !== 'NORMAL' || st.variacionNum >= 0.2;
                  const size = isMargarita ? 7.5 : isAttention ? 6.5 : 5.2;

                  return (
                    <g
                      key={st.id}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onOpenRioVTab) onOpenRioVTab();
                      }}
                      onMouseEnter={() => {
                        setHoveredStatus(null);
                        setHoveredRioVStation(st);
                      }}
                      onMouseLeave={() => setHoveredRioVStation(null)}
                    >
                      {(isAttention || isMargarita) && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={size + 5}
                          fill={st.colorHex}
                          opacity="0.22"
                          stroke={st.colorHex}
                          strokeWidth="1.1"
                          strokeDasharray="2 2"
                        />
                      )}
                      <polygon
                        points={`${pt.x},${pt.y - size} ${pt.x + size},${pt.y} ${pt.x},${pt.y + size} ${pt.x - size},${pt.y}`}
                        fill={st.colorHex}
                        stroke={isHovered || isMargarita ? '#1e3a8a' : '#ffffff'}
                        strokeWidth={isHovered || isMargarita ? 1.8 : 1.2}
                      />
                      {(isMargarita || isAttention || isHovered || zoom >= 1.35) && (
                        <g pointerEvents="none">
                          <rect
                            x={pt.x + 9}
                            y={pt.y - 10}
                            width={Math.min(185, (st.nombre.replace('Quinto - ', '').length + 8) * 5.6)}
                            height={15}
                            rx="3"
                            fill="#ffffff"
                            opacity="0.95"
                            stroke={st.colorHex}
                            strokeWidth="1"
                          />
                          <text
                            x={pt.x + 13}
                            y={pt.y + 0.5}
                            fill="#0f172a"
                            fontSize="8"
                            fontWeight="bold"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {st.nombre.replace('Quinto - ', '')} · {st.nivelActual.toFixed(2)}m
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {/* Localidades de la Provincia de La Pampa */}
            {statuses.map((status) => {
              const { municipality, metrics, risk } = status;
              const pt = projectCoords(municipality.lat, municipality.lon);
              const isSelected = selectedStatus?.municipality.id === municipality.id;
              const isHovered = hoveredStatus?.municipality.id === municipality.id;
              const isCapital = municipality.id === 'santa-rosa';

              let valRain = 0;
              if (mapLayer === 'forecast_24h') {
                valRain = metrics.rainForecast24h;
              } else if (mapLayer === 'forecast_48h') {
                valRain = metrics.rainForecast48h;
              } else if (mapLayer === 'forecast_72h') {
                valRain = metrics.rainForecast72h;
              } else if (mapLayer === 'observed_24h') {
                valRain = metrics.rainPast24h;
              } else if (mapLayer === 'observed_48h') {
                valRain = metrics.rainPast48h;
              } else if (mapLayer === 'soil_moisture') {
                valRain = metrics.soilMoistureComposite ?? metrics.soilMoisture0to7cm ?? 0;
              } else {
                valRain = Math.max(metrics.maxWindGusts, metrics.maxWindPast24h);
              }

              const isSoilLayer = mapLayer === 'soil_moisture';
              const hasRainInLayer = isSoilLayer
                ? valRain >= 0.2
                : mapLayer === 'wind_gusts'
                ? valRain >= 50
                : valRain > 0;
              const baseRadius = isSoilLayer
                ? Math.max(4, Math.min(13, Math.round(valRain * 30)))
                : mapLayer === 'wind_gusts'
                ? Math.max(4, Math.min(14, Math.round(valRain / 10)))
                : hasRainInLayer
                ? Math.max(6, Math.min(15, Math.round(valRain / 4) + 6))
                : isCapital
                ? 5.5
                : 4;
              const radius = isSelected ? baseRadius + 3 : isHovered ? baseRadius + 2 : baseRadius;

              const isSevere = risk.level === 'ROJO' || risk.level === 'NARANJA';
              const isObservedLayer = mapLayer === 'observed_24h' || mapLayer === 'observed_48h';
              const soilNodeColor =
                metrics.soilSaturationLevel === 'Saturado / Riesgo de anegamiento'
                  ? '#dc2626'
                  : metrics.soilSaturationLevel === 'Humedad moderada'
                  ? '#0d9488'
                  : '#94a3b8';
              const isKeyCity =
                isCapital ||
                municipality.id === 'general-pico' ||
                municipality.id === 'general-acha' ||
                municipality.id === 'veinticinco-de-mayo' ||
                municipality.id === 'realico' ||
                municipality.id === 'victorica' ||
                municipality.id === 'santa-isabel' ||
                municipality.id === 'la-adela';

              return (
                <g
                  key={municipality.id}
                  className="cursor-pointer transition-transform"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectMunicipality(status);
                  }}
                  onMouseEnter={() => {
                    setHoveredRioVStation(null);
                    setHoveredStatus(status);
                  }}
                  onMouseLeave={() => setHoveredStatus(null)}
                >
                  {hasRainInLayer && !isSevere && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={radius + 4}
                      fill={isSoilLayer ? soilNodeColor : '#0284c7'}
                      opacity="0.2"
                      stroke={isSoilLayer ? '#0d9488' : '#0284c7'}
                      strokeWidth="1.1"
                    />
                  )}

                  {isSevere && !isSoilLayer && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={radius + 6}
                      fill={risk.colorHex}
                      opacity={risk.level === 'ROJO' ? '0.28' : '0.18'}
                      stroke={risk.colorHex}
                      strokeWidth="1.1"
                      strokeDasharray="2 2"
                    />
                  )}

                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={radius + 5}
                      fill="none"
                      stroke="#1e3a8a"
                      strokeWidth="2.2"
                    />
                  )}

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={radius}
                    fill={
                      isSoilLayer
                        ? soilNodeColor
                        : isObservedLayer && hasRainInLayer && risk.level === 'VERDE'
                        ? '#0284c7'
                        : risk.colorHex
                    }
                    stroke={isSelected ? '#1e3a8a' : '#ffffff'}
                    strokeWidth={isSelected || isCapital ? 1.6 : 1.1}
                    opacity={hasRainInLayer || isSelected || isKeyCity ? '1' : '0.82'}
                  />

                  {(isSelected || isHovered || zoom >= 1.5 || isSevere || isKeyCity || (isObservedLayer && valRain >= 5)) && (
                    <g pointerEvents="none">
                      <rect
                        x={pt.x + 8}
                        y={pt.y - 11}
                        width={municipality.nombre.length * 6.1 + 12}
                        height={15}
                        fill="#ffffff"
                        opacity="0.93"
                        rx="3"
                        stroke={isSelected ? '#1e3a8a' : '#cbd5e1'}
                        strokeWidth={isSelected ? '1.1' : '0.7'}
                      />
                      <text
                        x={pt.x + 12}
                        y={pt.y}
                        fill={isSelected ? '#1e3a8a' : isSevere || isCapital ? '#0f172a' : '#334155'}
                        fontSize="8.5"
                        fontWeight={isSelected || isSevere || isCapital ? 'bold' : '600'}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {municipality.nombre}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Tooltip flotante Localidad La Pampa */}
        {hoveredStatus && (
          <div className="absolute top-16 left-4 pointer-events-none bg-white/95 border border-slate-300 px-3.5 py-2.5 rounded-lg shadow-xl text-xs z-40 backdrop-blur-md">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-1 mb-1.5">
              <span className="font-bold text-slate-900 text-sm">
                {hoveredStatus.municipality.nombre}
              </span>
              <span
                className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                style={{
                  backgroundColor: hoveredStatus.risk.colorHex,
                  color: hoveredStatus.risk.level === 'AMARILLO' ? '#0f172a' : '#fff'
                }}
              >
                {hoveredStatus.risk.level}
              </span>
            </div>
            <div className="text-[11px] text-slate-600 space-y-0.5 font-mono">
              <div>
                Fuente 24h:{' '}
                {hoveredStatus.fieldReport ? (
                  <span className="text-amber-700 font-bold">Reporte Local</span>
                ) : (
                  <span className="text-sky-700 font-bold">Open-Meteo</span>
                )}
              </div>
              <div>
                Región: <span className="text-slate-900">{hoveredStatus.municipality.zona} ({hoveredStatus.municipality.cabecera})</span>
              </div>
              <div>
                Cuenca: <span className="text-[#1e3a8a] font-semibold">{hoveredStatus.municipality.cuenca}</span>
              </div>
              <div className="pt-1 text-slate-800">
                Lluvia 24h: <strong>{hoveredStatus.metrics.rainPast24h} mm</strong> · Pron. 72h:{' '}
                <strong className="text-sky-700">{hoveredStatus.metrics.rainForecast72h} mm</strong>
              </div>
              <div className="text-amber-700">
                Ráfagas: <strong>{hoveredStatus.metrics.maxWindGusts} km/h</strong> (24h obs: {hoveredStatus.metrics.maxWindPast24h} km/h)
              </div>
              {hoveredStatus.metrics.soilMoisture0to7cm !== null && (
                <div className="text-teal-700">
                  Suelo: <strong>{hoveredStatus.metrics.soilMoisture0to7cm.toFixed(3)}</strong> (0–7cm) ·{' '}
                  <strong>{hoveredStatus.metrics.soilMoisture7to28cm?.toFixed(3) ?? 'S/D'}</strong> (7–28cm) m³/m³
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tooltip flotante Estación Cuenca Río V */}
        {hoveredRioVStation && (
          <div className="absolute top-16 left-4 pointer-events-none bg-white/95 border border-sky-400 px-3.5 py-2.5 rounded-lg shadow-xl text-xs z-40 backdrop-blur-md max-w-xs">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-1 mb-1.5">
              <span className="font-bold text-slate-900 text-sm">
                {hoveredRioVStation.nombre}
              </span>
              <span
                className="px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0"
                style={{ backgroundColor: hoveredRioVStation.colorHex, color: '#ffffff' }}
              >
                {hoveredRioVStation.estado}
              </span>
            </div>
            <div className="text-[11px] text-slate-600 space-y-0.5 font-mono">
              <div className="text-[#1e3a8a] font-bold">
                Estación INA · {hoveredRioVStation.rio} ({hoveredRioVStation.distrito})
              </div>
              <div className="pt-1 text-slate-900">
                Nivel actual: <strong className="text-sky-700">{hoveredRioVStation.nivelActual.toFixed(2)} m</strong> ({hoveredRioVStation.variacionTexto})
              </div>
              <div>
                Cota Alerta: <strong>{hoveredRioVStation.cotaAlerta.toFixed(1)} m</strong> · Evac:{' '}
                <strong>{hoveredRioVStation.cotaEvac.toFixed(1)} m</strong>
              </div>
              <div>
                Meteo cercana: <span className="text-slate-900">{hoveredRioVStation.meteoCercana}</span> ({hoveredRioVStation.lluvia24hMm.toFixed(1)} mm)
              </div>
              <div className="text-amber-700 font-bold pt-0.5">
                Ventana onda a La Pampa: {hoveredRioVStation.ventanaOndaLP}
              </div>
              <div className="text-[10px] text-sky-700 pt-0.5">
                Clic para abrir la plataforma SAT Cuenca Río V
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Leyenda Semafórica en el pie del mapa */}
      <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-3 z-30">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-slate-600 font-bold text-[11px]">Riesgo La Pampa:</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            <span className="text-slate-700 text-[10px]">Verde</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
            <span className="text-slate-700 text-[10px]">Amarillo</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-600 inline-block" />
            <span className="text-slate-700 text-[10px]">Naranja</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
            <span className="text-slate-700 text-[10px] font-medium">Rojo</span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500">
          Arrastra para desplazar · Rueda para zoom
        </div>
      </div>
    </div>
  );
};

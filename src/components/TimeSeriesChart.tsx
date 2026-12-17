import React, { useState } from 'react';
import { HourlyPoint } from '../types/satp';
import { CloudRain, Clock } from 'lucide-react';

interface TimeSeriesChartProps {
  hourlyPoints: HourlyPoint[];
  municipalityName: string;
  peakHourlyForecast: number;
  peakHourlyTime: string;
}

export const TimeSeriesChart: React.FC<TimeSeriesChartProps> = ({
  hourlyPoints,
  municipalityName,
  peakHourlyForecast,
  peakHourlyTime
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!hourlyPoints || hourlyPoints.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center bg-white rounded-xl border border-slate-200 text-slate-500 text-sm shadow-sm">
        No hay datos de series temporales disponibles.
      </div>
    );
  }

  const width = 960;
  const height = 260;
  const padLeft = 46;
  const padRight = 46;
  const padTop = 26;
  const padBottom = 38;

  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxPrecip = Math.max(15, ...hourlyPoints.map((p) => p.precipitation), 55);
  const maxWind = Math.max(60, ...hourlyPoints.map((p) => p.windGusts));

  const nowIndex = 48;
  const nowX = padLeft + (nowIndex / (hourlyPoints.length - 1)) * chartW;

  const getX = (idx: number) => padLeft + (idx / (hourlyPoints.length - 1)) * chartW;
  const getYPrecip = (val: number) => padTop + chartH - (val / maxPrecip) * chartH;
  const getYWind = (val: number) => padTop + chartH - (val / maxWind) * chartH;

  const windPath = hourlyPoints.reduce((acc, curr, idx) => {
    const x = getX(idx);
    const y = getYWind(curr.windGusts);
    return `${acc} ${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }, '');

  const activePoint =
    hoverIndex !== null && hoverIndex >= 0 && hoverIndex < hourlyPoints.length
      ? hourlyPoints[hoverIndex]
      : null;

  const formatHourLabel = (timeStr: string) => {
    try {
      const d = new Date(timeStr);
      return `${d.getDate()}/${d.getMonth() + 1} ${d.getHours().toString().padStart(2, '0')}h`;
    } catch {
      return timeStr;
    }
  };

  return (
    <div className="w-full bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <CloudRain className="w-4 h-4 text-[#0284c7]" />
          <h4 className="text-sm font-bold text-[#1e3a8a]">
            Serie Temporal: 48h Observadas + 72h Pronóstico
          </h4>
          <span className="text-xs text-slate-500">· {municipalityName}</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1.5 text-sky-700">
            <span className="w-2.5 h-2.5 bg-sky-500 rounded-sm" />
            <span>Precipitación (mm/h)</span>
          </div>
          <div className="flex items-center gap-1.5 text-amber-700">
            <span className="w-2.5 h-0.5 bg-amber-600" />
            <span>Ráfagas Viento (km/h)</span>
          </div>
          <div className="flex items-center gap-1.5 text-red-700 font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>
              Pico: {peakHourlyForecast} mm/h ({peakHourlyTime})
            </span>
          </div>
        </div>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto cursor-crosshair select-none"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * width;
            const idx = Math.round(((relX - padLeft) / chartW) * (hourlyPoints.length - 1));
            if (idx >= 0 && idx < hourlyPoints.length) {
              setHoverIndex(idx);
            }
          }}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {/* Fondo de zona pasada vs futura */}
          <rect x={padLeft} y={padTop} width={nowX - padLeft} height={chartH} fill="#f8fafc" />
          <rect x={nowX} y={padTop} width={width - padRight - nowX} height={chartH} fill="#f0f9ff" />

          {/* Líneas guía horizontales */}
          {[10, 20, 35, 50].map((level) => {
            if (level > maxPrecip) return null;
            const y = getYPrecip(level);
            const isThreshold = level >= 20;
            const color =
              level >= 50 ? '#dc2626' : level >= 35 ? '#ea580c' : level >= 20 ? '#ca8a04' : '#cbd5e1';
            return (
              <g key={level}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={color}
                  strokeDasharray={isThreshold ? '4 4' : '2 2'}
                  strokeWidth={isThreshold ? 1.1 : 0.7}
                  opacity={isThreshold ? 0.65 : 0.7}
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill={isThreshold ? color : '#64748b'}
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {level} mm
                </text>
              </g>
            );
          })}

          {/* Barras de Precipitación */}
          {hourlyPoints.map((point, idx) => {
            const x = getX(idx);
            const barW = Math.max(2, (chartW / hourlyPoints.length) * 0.7);
            const barH = (point.precipitation / maxPrecip) * chartH;
            const y = padTop + chartH - barH;

            const isPast = idx < nowIndex;
            let barColor = isPast ? '#0369a1' : '#0284c7';
            if (point.precipitation >= 50) barColor = '#dc2626';
            else if (point.precipitation >= 35) barColor = '#ea580c';
            else if (point.precipitation >= 20) barColor = '#eab308';

            return (
              <rect
                key={idx}
                x={x - barW / 2}
                y={y}
                width={barW}
                height={barH}
                fill={barColor}
                opacity={point.precipitation > 0 ? (idx === hoverIndex ? 1 : 0.85) : 0}
                rx={1}
              />
            );
          })}

          {/* Línea de Ráfagas de Viento */}
          <path
            d={windPath}
            fill="none"
            stroke="#d97706"
            strokeWidth="1.6"
            strokeDasharray="3 3"
            opacity="0.85"
          />

          {/* Línea Divisoria "AHORA" */}
          <line
            x1={nowX}
            y1={padTop - 6}
            x2={nowX}
            y2={padTop + chartH}
            stroke="#dc2626"
            strokeWidth="1.8"
            strokeDasharray="4 3"
          />
          <text
            x={nowX}
            y={padTop - 10}
            textAnchor="middle"
            fill="#b91c1c"
            fontSize="10"
            fontWeight="bold"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            MOMENTO ACTUAL (AHORA)
          </text>

          {/* Etiquetas temporales en eje X */}
          {hourlyPoints.map((pt, idx) => {
            if (idx % 12 !== 0 && idx !== hourlyPoints.length - 1) return null;
            const x = getX(idx);
            return (
              <g key={`x-${idx}`}>
                <line
                  x1={x}
                  y1={padTop + chartH}
                  x2={x}
                  y2={padTop + chartH + 4}
                  stroke="#94a3b8"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={padTop + chartH + 16}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatHourLabel(pt.time)}
                </text>
              </g>
            );
          })}

          <text
            x={padLeft + 10}
            y={padTop + 14}
            fill="#64748b"
            fontSize="9"
            fontWeight="600"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            ← HISTORIAL 48h OBSERVADAS
          </text>
          <text
            x={nowX + 10}
            y={padTop + 14}
            fill="#0284c7"
            fontSize="9"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            PRONÓSTICO 72h PREDICTIVO →
          </text>

          {/* Crosshair al pasar el mouse */}
          {hoverIndex !== null && activePoint && (
            <g>
              <line
                x1={getX(hoverIndex)}
                y1={padTop}
                x2={getX(hoverIndex)}
                y2={padTop + chartH}
                stroke="#1e3a8a"
                strokeWidth="1"
                strokeDasharray="2 2"
                opacity="0.7"
              />
              <circle
                cx={getX(hoverIndex)}
                cy={getYPrecip(activePoint.precipitation)}
                r="3.5"
                fill="#0284c7"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle
                cx={getX(hoverIndex)}
                cy={getYWind(activePoint.windGusts)}
                r="3"
                fill="#d97706"
                stroke="#ffffff"
                strokeWidth="1"
              />
            </g>
          )}
        </svg>

        {activePoint && hoverIndex !== null && (
          <div
            className="absolute top-2 pointer-events-none bg-white/95 border border-slate-300 px-3 py-1.5 rounded-lg shadow-lg text-xs font-mono text-slate-800 transition-all z-20"
            style={{
              left: `${Math.min(85, Math.max(15, (hoverIndex / hourlyPoints.length) * 100))}%`,
              transform: 'translateX(-50%)'
            }}
          >
            <div className="text-[11px] text-slate-500 font-sans border-b border-slate-200 pb-0.5 mb-1 flex items-center justify-between gap-3">
              <span>{formatHourLabel(activePoint.time)}</span>
              <span className={hoverIndex < nowIndex ? 'text-slate-600' : 'text-sky-700 font-semibold'}>
                {hoverIndex < nowIndex ? 'Observado' : 'Pronóstico'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sky-700">
                Lluvia: <strong>{activePoint.precipitation} mm/h</strong>
              </span>
              <span className="text-amber-700">
                Viento: <strong>{activePoint.windGusts} km/h</strong>
              </span>
              <span className="text-slate-600">
                Prob: <strong>{activePoint.precipitationProbability}%</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
        <span>Datos horarios en vivo de Open-Meteo Weather Forecast API.</span>
        <span>Umbrales horarios: 20 mm/h (Amarillo) · 35 mm/h (Naranja) · 50 mm/h (Rojo).</span>
      </div>
    </div>
  );
};

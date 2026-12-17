import React from 'react';
import { X } from 'lucide-react';

interface RiskMatrixModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RiskMatrixModal: React.FC<RiskMatrixModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl shadow-2xl p-6 relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="border-b border-slate-200 pb-4 mb-5">
          <span className="text-xs font-mono text-[#0284c7] font-bold">
            Marco Metodológico Integrado · Defensa Civil La Pampa
          </span>
          <h2 className="text-xl font-extrabold text-[#1e3a8a] mt-1">
            Matriz de Umbrales Hidrometeorológicos y Eólicos (Lluvia + Viento)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            El nivel de riesgo de cada localidad se determina automáticamente adoptando la condición más severa entre precipitación y ráfagas de viento a 10m.
          </p>
        </div>

        <div className="space-y-3">
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="flex items-center gap-2.5 min-w-[190px]">
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-600" />
              <div>
                <strong className="text-emerald-800 text-sm font-bold block">VERDE</strong>
                <span className="text-[11px] text-slate-600">Sin riesgo / Normal</span>
              </div>
            </div>
            <div className="flex-1 text-xs text-slate-700 space-y-1">
              <div><strong>Umbral Pluviométrico:</strong> Lluvia &lt; 15 mm en 24h y pronóstico &lt; 20 mm en 72h.</div>
              <div><strong>Umbral Eólico:</strong> Ráfagas máximas &lt; 50 km/h.</div>
              <div className="text-slate-500"><strong>Impacto Esperado:</strong> Condiciones normales de drenaje y tendido eléctrico.</div>
            </div>
          </div>

          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="flex items-center gap-2.5 min-w-[190px]">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-400" />
              <div>
                <strong className="text-amber-800 text-sm font-bold block">AMARILLO</strong>
                <span className="text-[11px] text-slate-600">Atención / Vigilancia</span>
              </div>
            </div>
            <div className="flex-1 text-xs text-slate-700 space-y-1">
              <div><strong>Umbral Pluviométrico:</strong> Lluvia 15–40 mm en 24h, pronóstico 20–60 mm en 72h, o picos &gt; 20 mm/h.</div>
              <div><strong>Umbral Eólico:</strong> Ráfagas intensas entre <strong>50 y 69.9 km/h</strong>.</div>
              <div className="text-slate-500"><strong>Impacto Esperado:</strong> Aniegos temporarios en zonas bajas, precaución en rutas y voladura de objetos livianos.</div>
            </div>
          </div>

          <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="flex items-center gap-2.5 min-w-[190px]">
              <span className="w-3.5 h-3.5 rounded-full bg-orange-600" />
              <div>
                <strong className="text-orange-800 text-sm font-bold block">NARANJA</strong>
                <span className="text-[11px] text-slate-600">Preparación / Alerta</span>
              </div>
            </div>
            <div className="flex-1 text-xs text-slate-700 space-y-1">
              <div><strong>Umbral Pluviométrico:</strong> Lluvia 40–70 mm en 24h, pronóstico 60–100 mm en 72h, o picos &gt; 35 mm/h.</div>
              <div><strong>Umbral Eólico:</strong> Ráfagas fuertes entre <strong>70 y 89.9 km/h</strong>.</div>
              <div className="text-slate-500"><strong>Impacto Esperado:</strong> Desborde pluvial, saturación del suelo, caída de ramas y afectación de tendido eléctrico.</div>
            </div>
          </div>

          <div className="bg-red-50/70 border border-red-200 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="flex items-center gap-2.5 min-w-[190px]">
              <span className="w-3.5 h-3.5 rounded-full bg-red-600" />
              <div>
                <strong className="text-red-800 text-sm font-bold block">ROJO</strong>
                <span className="text-[11px] text-slate-600">Peligro / Emergencia</span>
              </div>
            </div>
            <div className="flex-1 text-xs text-slate-700 space-y-1">
              <div><strong>Umbral Pluviométrico:</strong> Lluvia &gt; 70 mm en 24h, acumulados &gt; 100 mm en 72h, o tormenta severa (&gt; 50 mm/h).</div>
              <div><strong>Umbral Eólico:</strong> Ráfagas destructivas <strong>&ge; 90 km/h</strong>.</div>
              <div className="text-slate-500"><strong>Impacto Esperado:</strong> Inundaciones generalizadas, voladura de techos, caída de árboles/postes y evacuaciones.</div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#1e3a8a] hover:bg-blue-900 text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
          >
            Entendido / Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

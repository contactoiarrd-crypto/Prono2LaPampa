import React, { useState } from 'react';
import { MunicipalityStatus } from '../types/satp';
import { generateCommunicationText } from '../services/satpEngine';
import {
  Send,
  Copy,
  Check,
  Download,
  MessageSquare,
  FileText,
  ShieldAlert,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';

interface RiskCommunicationRoomProps {
  status: MunicipalityStatus;
  allStatuses: MunicipalityStatus[];
  onSelectMunicipality: (status: MunicipalityStatus) => void;
}

export const RiskCommunicationRoom: React.FC<RiskCommunicationRoomProps> = ({
  status,
  allStatuses,
  onSelectMunicipality
}) => {
  const [activeChannel, setActiveChannel] = useState<'whatsapp' | 'telegram' | 'ficha'>('whatsapp');
  const [copied, setCopied] = useState(false);
  const [exported, setExported] = useState(false);

  const wspText = generateCommunicationText(status, 'whatsapp');
  const tgText = generateCommunicationText(status, 'telegram');
  const currentText = activeChannel === 'telegram' ? tgText : wspText;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([currentText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `comunicado_alerta_${status.municipality.id}_${activeChannel}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPrintableCard = () => {
    const dateStr = new Date().toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Ficha Oficial SATP-LP - ${status.municipality.nombre}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; background: #f1f5f9; color: #0f172a; padding: 24px; display: flex; justify-content: center; }
    .card { max-width: 680px; width: 100%; border: 2px solid ${status.risk.colorHex}; border-radius: 12px; padding: 24px; background: #ffffff; box-shadow: 0 4px 16px rgba(15,23,42,0.08); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 14px; }
    .subhead { font-size: 11px; font-weight: bold; color: #0284c7; text-transform: uppercase; letter-spacing: 0.8px; }
    h1 { font-size: 22px; color: #1e3a8a; margin-top: 2px; }
    .badge { background: ${status.risk.colorHex}; color: #ffffff; padding: 6px 14px; border-radius: 6px; font-weight: 800; font-size: 13px; text-transform: uppercase; }
    .meta-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; font-size: 12px; color: #334155; margin-bottom: 14px; line-height: 1.6; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .kpi { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; text-align: center; }
    .kpi-lbl { font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; margin-bottom: 4px; }
    .kpi-val { font-size: 20px; font-weight: bold; color: #1e3a8a; font-family: monospace; }
    .kpi-sub { font-size: 10px; color: #64748b; margin-top: 2px; }
    .info-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; font-size: 12px; line-height: 1.6; color: #334155; }
    .info-title { font-weight: bold; margin-bottom: 4px; display: block; color: #1e3a8a; }
    .footer { border-top: 1.5px solid #e2e8f0; padding-top: 12px; margin-top: 14px; display: flex; justify-content: space-between; font-size: 11px; font-family: monospace; color: #475569; }
    .print-btn-bar { margin-bottom: 16px; text-align: right; }
    .print-btn { background: #1e3a8a; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; cursor: pointer; }
    @media print { body { background: #ffffff !important; padding: 0; } .print-btn-bar { display: none !important; } }
  </style>
</head>
<body>
  <div style="width: 100%; max-width: 680px;">
    <div class="print-btn-bar">
      <button class="print-btn" onclick="window.print()">Imprimir / Guardar en PDF</button>
    </div>
    <div class="card">
      <div class="header">
        <div>
          <div class="subhead">SATP-LP · Sistema de Alerta Temprana Pluviométrica · La Pampa</div>
          <h1>REPORTE OFICIAL DE SITUACIÓN</h1>
          <div style="font-size: 13px; color: #475569; margin-top: 3px;">
            Localidad: <strong>${status.municipality.nombre}</strong> · Región: ${status.municipality.zona}
          </div>
        </div>
        <div style="text-align: right;">
          <span class="badge">ALERTA ${status.risk.level}</span>
          <div style="font-size: 10px; color: #64748b; font-family: monospace; margin-top: 5px;">
            ${dateStr} hs
          </div>
        </div>
      </div>

      <div class="meta-box">
        <strong>Cuenca Hidrológica:</strong> ${status.municipality.cuenca}<br>
        <strong>Jurisdicción:</strong> ${status.municipality.cabecera} · <strong>Coordenadas:</strong> (${status.municipality.lat}, ${status.municipality.lon})
      </div>

      <div class="kpi-grid">
        <div class="kpi">
          <div class="kpi-lbl">Lluvia 24h</div>
          <div class="kpi-val">${status.metrics.rainPast24h}</div>
          <div class="kpi-sub">mm observados</div>
        </div>
        <div class="kpi">
          <div class="kpi-lbl">Pronóstico 72h</div>
          <div class="kpi-val">${status.metrics.rainForecast72h}</div>
          <div class="kpi-sub">mm previstos</div>
        </div>
        <div class="kpi">
          <div class="kpi-lbl">Pico Máximo</div>
          <div class="kpi-val">${status.metrics.peakHourlyForecast}</div>
          <div class="kpi-sub">mm/h estimado</div>
        </div>
        <div class="kpi">
          <div class="kpi-lbl">Ráfagas</div>
          <div class="kpi-val">${status.metrics.maxWindGusts}</div>
          <div class="kpi-sub">km/h viento</div>
        </div>
      </div>

      <div class="info-box">
        <span class="info-title">Impacto Territorial Estimado:</span>
        ${status.risk.impact}
      </div>

      <div class="info-box">
        <span class="info-title">Medidas Oficiales de Autoprotección para la Población:</span>
        • Evite circular por calles anegadas y no saque la basura a la vía pública.<br>
        • Asegure objetos sueltos en techos, balcones y retire vehículos de áreas bajas.<br>
        • Corte preventivamente el suministro eléctrico si el agua ingresa a su vivienda.<br>
        • Tenga a mano linterna, radio portátil y documentación en bolsa impermeable.
      </div>

      <div class="footer">
        <div>DC: <strong>103</strong> | SEM: <strong>107</strong> | Bomberos: <strong>100</strong> | Policía LP: <strong>101</strong></div>
        <div>Dirección General de Defensa Civil · La Pampa</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ficha_oficial_${status.municipality.id}.html`;
    link.click();
    URL.revokeObjectURL(url);

    setExported(true);
    setTimeout(() => setExported(false), 3000);
  };

  const badgeBg = {
    ROJO: 'bg-red-600 text-white',
    NARANJA: 'bg-orange-600 text-white',
    AMARILLO: 'bg-amber-400 text-slate-950 font-bold',
    VERDE: 'bg-emerald-600 text-white'
  }[status.risk.level];

  const borderClass = {
    ROJO: 'border-red-500',
    NARANJA: 'border-orange-500',
    AMARILLO: 'border-amber-400',
    VERDE: 'border-emerald-500'
  }[status.risk.level];

  return (
    <div className="w-full bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#1e3a8a] tracking-tight">
            Sala de Comunicación del Riesgo · Gestión de Alertas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Generador automático de partes preventivos y fichas descargables para WhatsApp, Telegram y redes oficiales de Defensa Civil.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-600 font-medium">Localidad activa:</span>
          <select
            value={status.municipality.id}
            onChange={(e) => {
              const found = allStatuses.find((s) => s.municipality.id === e.target.value);
              if (found) onSelectMunicipality(found);
            }}
            className="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-sky-600 font-semibold"
          >
            {allStatuses.map((s) => (
              <option key={s.municipality.id} value={s.municipality.id}>
                {s.municipality.nombre} ({s.risk.level})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs de Canales */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          <button
            onClick={() => setActiveChannel('whatsapp')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeChannel === 'whatsapp'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>
          <button
            onClick={() => setActiveChannel('telegram')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeChannel === 'telegram'
                ? 'bg-[#0284c7] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Telegram (HTML)</span>
          </button>
          <button
            onClick={() => setActiveChannel('ficha')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeChannel === 'ficha'
                ? 'bg-[#1e3a8a] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Ficha Gráfica</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeChannel === 'whatsapp' && (
            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(wspText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer inline-flex"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir WhatsApp</span>
            </a>
          )}

          <button
            onClick={handleCopy}
            className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-300 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar Texto'}</span>
          </button>

          <button
            onClick={handleDownloadTxt}
            className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-300 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar (.txt)</span>
          </button>
        </div>
      </div>

      {activeChannel !== 'ficha' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Parte oficial preformateado para difusión inmediata:</span>
              <span className="font-mono">{currentText.length} caracteres</span>
            </div>
            <textarea
              readOnly
              value={currentText}
              rows={14}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs font-mono text-slate-800 leading-relaxed focus:outline-none focus:border-sky-600 resize-none"
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1e3a8a] border-b border-slate-200 pb-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Protocolo de Comunicación Oficial</span>
            </div>

            <div className="text-xs text-slate-700 space-y-2.5">
              <p className="font-semibold">Destinatarios prioritarios:</p>
              <ul className="list-disc list-inside space-y-1 text-slate-600 text-[11px]">
                <li>Intendencia y Gabinete de Crisis Municipal</li>
                <li>Cuarteles de Bomberos Voluntarios (100)</li>
                <li>Bases operativas del SEM (107)</li>
                <li>Delegaciones barriales y comisiones de fomento</li>
                <li>Prensa oficial y radios locales</li>
              </ul>

              <div className="pt-2 border-t border-slate-200">
                <span className="text-[11px] font-semibold text-slate-600 block mb-1.5">
                  Líneas de Atención Gratuitas (La Pampa):
                </span>
                <div className="grid grid-cols-2 gap-2 text-center text-xs font-mono">
                  <div className="bg-white p-1.5 rounded border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Defensa Civil</span>
                    <strong className="text-red-700">103</strong>
                  </div>
                  <div className="bg-white p-1.5 rounded border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">SEM</span>
                    <strong className="text-emerald-700">107</strong>
                  </div>
                  <div className="bg-white p-1.5 rounded border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Bomberos</span>
                    <strong className="text-amber-700">100</strong>
                  </div>
                  <div className="bg-white p-1.5 rounded border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Policía LP</span>
                    <strong className="text-sky-700">101</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 py-2">
          <div
            id="emergency-card-export"
            className={`w-full max-w-2xl bg-white border-2 ${borderClass} rounded-xl p-6 shadow-md`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="text-[11px] font-mono tracking-wider text-[#0284c7] font-bold uppercase">
                  SATP-LP · Sistema de Alerta Temprana Pluviométrica · La Pampa
                </span>
                <h3 className="text-2xl font-extrabold text-[#1e3a8a] mt-0.5">
                  REPORTE OFICIAL DE SITUACIÓN
                </h3>
                <div className="text-xs text-slate-600 mt-0.5">
                  Localidad de <strong>{status.municipality.nombre}</strong> · {status.municipality.zona}
                </div>
              </div>

              <div className="text-right">
                <span className={`px-3 py-1 text-xs uppercase font-extrabold rounded-md shadow-sm ${badgeBg}`}>
                  ALERTA {status.risk.level}
                </span>
                <div className="text-[10px] text-slate-500 font-mono mt-1">
                  {status.updatedAt} hs · Open-Meteo
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-xs text-slate-700">
              <span>Cuenca: <strong className="text-[#1e3a8a]">{status.municipality.cuenca}</strong></span>
              <span>Jurisdicción: <strong>{status.municipality.cabecera}</strong></span>
            </div>

            <div className="grid grid-cols-4 gap-3 my-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                <span className="text-[10px] text-slate-500 font-semibold block">Lluvia 24h</span>
                <span className="text-xl font-extrabold font-mono text-[#0284c7]">{status.metrics.rainPast24h}</span>
                <span className="text-[10px] text-slate-500 block">mm observados</span>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                <span className="text-[10px] text-slate-500 font-semibold block">Pronóstico 72h</span>
                <span className="text-xl font-extrabold font-mono text-[#1e3a8a]">{status.metrics.rainForecast72h}</span>
                <span className="text-[10px] text-slate-500 block">mm previstos</span>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                <span className="text-[10px] text-slate-500 font-semibold block">Pico Horario</span>
                <span className="text-xl font-extrabold font-mono text-amber-700">{status.metrics.peakHourlyForecast}</span>
                <span className="text-[10px] text-slate-500 block">mm/h máximo</span>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                <span className="text-[10px] text-slate-500 font-semibold block">Ráfagas</span>
                <span className="text-xl font-extrabold font-mono text-orange-700">{status.metrics.maxWindGusts}</span>
                <span className="text-[10px] text-slate-500 block">km/h viento</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="flex items-center gap-1.5 text-amber-800 font-bold mb-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Impacto Territorial Estimado</span>
                </div>
                <p className="text-slate-700 leading-relaxed">{status.risk.impact}</p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <span className="text-[#1e3a8a] font-bold block mb-1">
                  Medidas Esenciales para la Población
                </span>
                <ul className="space-y-1 text-slate-700 text-[11px]">
                  <li>• Evite circular por calles anegadas y no saque la basura a la vía pública.</li>
                  <li>• Asegure objetos sueltos en techos, balcones y retire autos de zonas bajas.</li>
                  <li>• Corte el suministro eléctrico preventivamente si ingresa agua a la vivienda.</li>
                </ul>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-4 text-slate-700">
                <span>DC: <strong className="text-red-700">103</strong></span>
                <span>SEM: <strong className="text-emerald-700">107</strong></span>
                <span>Bomberos: <strong className="text-amber-700">100</strong></span>
                <span>Policía: <strong className="text-sky-700">101</strong></span>
              </div>
              <span className="text-[10px] text-slate-500">
                Dirección General de Defensa Civil · La Pampa
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadPrintableCard}
              className={`px-4 py-2 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer transition-colors ${
                exported ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-[#1e3a8a] hover:bg-blue-900'
              }`}
            >
              {exported ? <Check className="w-4 h-4 text-white" /> : <Download className="w-4 h-4" />}
              <span>{exported ? 'Ficha Oficial Descargada' : 'Descargar Ficha Imprimible (PDF / HTML)'}</span>
            </button>
            <button
              onClick={handleCopy}
              className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-2 border border-slate-300 cursor-pointer transition-colors"
            >
              <Copy className="w-4 h-4" />
              <span>Copiar Texto Oficial</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

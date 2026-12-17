import React, { useState, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Municipality, MunicipalityStatus, FieldReportOverride } from '../types/satp';
import { matchMunicipalityFromText, formatRemainingValidity, FIELD_REPORT_TTL_MS } from '../services/satpEngine';
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  X,
  Trash2,
  Satellite,
  MapPin,
  Info,
  Check,
  Clock
} from 'lucide-react';

interface ExcelLocalReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  municipalities: Municipality[];
  statuses: MunicipalityStatus[];
  onApplyBulkReports: (reports: FieldReportOverride[], replaceExisting: boolean) => void;
  onRemoveSingleReport: (municipalityId: string) => void;
  onClearAllReports: () => void;
}

interface ParsedRowResult {
  rawMunicipality: string;
  matchedMunicipality?: Municipality;
  rainPast24h: number;
  peakPast24h?: number;
  maxWindPast24h: number;
  source: string;
  notes: string;
  createdAtMs: number;
  isExpiredRow: boolean;
}

export const ExcelLocalReportsModal: React.FC<ExcelLocalReportsModalProps> = ({
  isOpen,
  onClose,
  municipalities,
  statuses,
  onApplyBulkReports,
  onRemoveSingleReport,
  onClearAllReports
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedRowResult[]>([]);
  const [replaceExisting, setReplaceExisting] = useState<boolean>(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string>('');
  const [parseError, setParseError] = useState<string>('');

  const activeLocalReports = useMemo(() => {
    return statuses.filter((s) => Boolean(s.fieldReport));
  }, [statuses]);

  const openMeteoCount = statuses.length - activeLocalReports.length;

  if (!isOpen) return null;

  // Extrae un número de una celda que puede venir como "70", "70,5", "70 mm", etc.
  const parseNumericCell = (val: any): number | undefined => {
    if (val === null || val === undefined || String(val).trim() === '') return undefined;
    if (typeof val === 'number' && !isNaN(val)) return Math.round(val * 10) / 10;
    const cleaned = String(val)
      .replace(',', '.')
      .replace(/[^0-9.-]/g, '');
    if (!cleaned) return undefined;
    const num = parseFloat(cleaned);
    return isNaN(num) ? undefined : Math.round(num * 10) / 10;
  };

  // Procesa el archivo Excel (.xlsx, .xls, .csv) subido por el usuario
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setParseError('');
    setUploadSuccessMsg('');

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setParseError('El archivo Excel no contiene hojas válidas.');
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rawJson: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

      if (rawJson.length === 0) {
        setParseError('La planilla está vacía. Descargue la plantilla de ejemplo para ver las columnas.');
        return;
      }

      const nowMs = Date.now();
      const results: ParsedRowResult[] = [];

      rawJson.forEach((row) => {
        const keys = Object.keys(row);
        const findVal = (patterns: string[]) => {
          const foundKey = keys.find((k) => {
            const normKey = k
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
            return patterns.some((p) => normKey.includes(p));
          });
          return foundKey ? row[foundKey] : undefined;
        };

        const rawMuni = String(
          findVal(['municipio', 'partido', 'distrito', 'nombre', 'localidad', 'id']) || ''
        ).trim();

        if (!rawMuni) return;

        const rainVal = parseNumericCell(
          findVal(['lluvia', 'precip', 'mm', 'acumulado', 'agua', 'rain', '24h'])
        );
        const peakVal = parseNumericCell(
          findVal(['pico', 'intensidad', 'mm/h', 'mm_h', 'max_h', 'peak'])
        );
        const windVal = parseNumericCell(
          findVal(['viento', 'rafaga', 'km/h', 'kmh', 'km_h', 'wind', 'eolico'])
        );

        // Solo importar las filas donde el usuario haya cargado un dato local de lluvia o de viento
        if (rainVal === undefined && windVal === undefined) {
          return;
        }

        const rawSource = String(
          findVal(['fuente', 'origen', 'estacion', 'reporta', 'organismo']) ||
            'Planilla Excel · Reporte Local Municipal'
        ).trim();

        const rawNotes = String(
          findVal(['observacion', 'nota', 'detalle', 'comentario', 'impacto']) || ''
        ).trim();

        // Si el Excel incluye una columna de fecha/hora de medición, verificamos que no tenga más de 24 horas
        let rowCreatedMs = nowMs;
        const rawDateCell = findVal(['fecha', 'hora', 'timestamp']);
        if (rawDateCell !== undefined && String(rawDateCell).trim() !== '') {
          const parsedDate = Date.parse(String(rawDateCell));
          if (!isNaN(parsedDate) && parsedDate <= nowMs) {
            rowCreatedMs = parsedDate;
          }
        }
        const isExpiredRow = nowMs - rowCreatedMs >= FIELD_REPORT_TTL_MS;

        const matched = matchMunicipalityFromText(rawMuni, municipalities);

        results.push({
          rawMunicipality: rawMuni,
          matchedMunicipality: matched,
          rainPast24h: rainVal ?? 0,
          peakPast24h: peakVal,
          maxWindPast24h: windVal ?? 0,
          source: rawSource || 'Planilla Excel · Reporte Local Municipal',
          notes: rawNotes,
          createdAtMs: rowCreatedMs,
          isExpiredRow
        });
      });

      if (results.length === 0) {
        setParseError(
          'No se detectaron filas con valores de Lluvia (mm) o Ráfagas (km/h) cargados. Asegúrese de completar al menos la columna de lluvia o viento en los municipios que desea reportar.'
        );
        setParsedRows([]);
        return;
      }

      setParsedRows(results);
    } catch (err: any) {
      console.error('Error leyendo Excel:', err);
      setParseError('No se pudo leer el archivo. Verifique que sea un archivo .xlsx, .xls o .csv válido.');
    }
  };

  // Aplica los reportes válidos detectados en el Excel (con caducidad automática a las 24 horas)
  const handleConfirmImport = () => {
    const validRows = parsedRows.filter((r) => r.matchedMunicipality && !r.isExpiredRow);
    if (validRows.length === 0) return;

    const nowMs = Date.now();
    const nowTime = new Date(nowMs).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

    const overrides: FieldReportOverride[] = validRows.map((r) => {
      const m = r.matchedMunicipality!;
      const existingStatus = statuses.find((s) => s.municipality.id === m.id);
      const fallbackWind = existingStatus?.metrics.maxWindPast24h ?? 0;
      const createdAtMs = r.createdAtMs || nowMs;

      return {
        municipalityId: m.id,
        rainPast24h: r.rainPast24h,
        peakPast24h:
          r.peakPast24h !== undefined
            ? r.peakPast24h
            : Math.round(Math.max(r.rainPast24h * 0.45, existingStatus?.metrics.peakPast24h ?? 0) * 10) / 10,
        maxWindPast24h: r.maxWindPast24h > 0 ? r.maxWindPast24h : fallbackWind,
        source: r.source,
        notes:
          r.notes ||
          `Dato local importado por planilla Excel (${fileName || 'Carga masiva'}).`,
        reportedAt: nowTime,
        createdAtMs,
        expiresAtMs: createdAtMs + FIELD_REPORT_TTL_MS
      };
    });

    onApplyBulkReports(overrides, replaceExisting);
    setUploadSuccessMsg(
      `Se aplicaron ${overrides.length} municipios como REPORTE LOCAL (vigencia 24h: una vez cumplidas las 24 horas desaparecen automáticamente y vuelven a Open-Meteo).`
    );
    setParsedRows([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Descarga una plantilla Excel (.xlsx) oficial con las localidades de La Pampa
  const handleDownloadTemplate = () => {
    const templateRows = municipalities.map((m) => {
      const currentStatus = statuses.find((s) => s.municipality.id === m.id);
      const activeRep = currentStatus?.fieldReport;

      return {
        Localidad: m.nombre,
        Departamento: m.cabecera,
        Region_Operativa: m.zona,
        Lluvia_24h_mm: activeRep ? activeRep.rainPast24h : '',
        Pico_Horario_mm_h: activeRep && activeRep.peakPast24h !== undefined ? activeRep.peakPast24h : '',
        Rafagas_Max_24h_kmh: activeRep ? activeRep.maxWindPast24h : '',
        Fuente_Reporte: activeRep ? activeRep.source : 'Pluviómetro Defensa Civil Municipal',
        Observaciones: activeRep ? activeRep.notes || '' : ''
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(templateRows);
    worksheet['!cols'] = [
      { wch: 24 },
      { wch: 18 },
      { wch: 18 },
      { wch: 16 },
      { wch: 18 },
      { wch: 20 },
      { wch: 36 },
      { wch: 45 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Reportes_Locales_24h');
    XLSX.writeFile(
      workbook,
      `Plantilla_Reportes_Locales_24h_LaPampa_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const matchedCount = parsedRows.filter((r) => Boolean(r.matchedMunicipality)).length;
  const unmatchedCount = parsedRows.length - matchedCount;

  return (
    <div className="fixed inset-0 z-[2600] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Encabezado */}
        <div className="p-4 sm:p-5 bg-[#1e3a8a] text-white border-b border-blue-950/30 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-mono text-sky-200 font-semibold block">
                Fusión Híbrida de Datos · Pluviómetros Locales + Open-Meteo
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                Carga de Excel con Reportes Locales (Últimas 24 hs)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadTemplate}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Descargar Plantilla (.xlsx)</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-blue-100 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contenido Principal */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 bg-[#f1f5f9]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white border border-amber-200 rounded-xl p-3.5 shadow-sm">
              <span className="text-[11px] font-bold text-amber-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-600" />
                <span>Con Reporte Local (Excel / Terreno)</span>
              </span>
              <div className="text-2xl font-extrabold font-mono text-amber-700 mt-1">
                {activeLocalReports.length} <span className="text-xs font-normal text-slate-500">localidades</span>
              </div>
            </div>

            <div className="bg-white border border-sky-200 rounded-xl p-3.5 shadow-sm">
              <span className="text-[11px] font-bold text-sky-800 flex items-center gap-1.5">
                <Satellite className="w-3.5 h-3.5 text-sky-600" />
                <span>Con Telemetría Open-Meteo</span>
              </span>
              <div className="text-2xl font-extrabold font-mono text-[#0284c7] mt-1">
                {openMeteoCount} <span className="text-xs font-normal text-slate-500">localidades</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm flex flex-col justify-center">
              <div className="flex items-start gap-2 text-xs text-slate-600">
                <Info className="w-4 h-4 text-[#0284c7] shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  Suba un Excel solo con las localidades donde tenga mediciones locales. El resto de las {municipalities.length} localidades queda cubierto por <strong>Open-Meteo</strong>.
                </p>
              </div>
            </div>
          </div>

          {/* Zona de Subida */}
          <div className="bg-white border-2 border-dashed border-slate-300 hover:border-sky-500 rounded-xl p-5 transition-colors shadow-sm">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-[#0284c7] shrink-0">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Subir Planilla Excel (.xlsx, .xls o .csv) con Reportes de las Últimas 24 hs
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Columnas: <span className="font-mono text-slate-700">Localidad / Municipio</span>,{' '}
                    <span className="font-mono text-slate-700">Lluvia_24h_mm</span>,{' '}
                    <span className="font-mono text-slate-700">Pico_Horario_mm_h</span>,{' '}
                    <span className="font-mono text-slate-700">Rafagas_Max_24h_kmh</span>.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2.5 bg-[#1e3a8a] hover:bg-blue-900 text-white font-bold rounded-lg text-xs flex items-center gap-2 shadow-sm cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>Seleccionar Archivo Excel</span>
                </button>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={replaceExisting}
                  onChange={(e) => setReplaceExisting(e.target.checked)}
                  className="rounded border-slate-300 text-[#0284c7]"
                />
                <span>
                  Reemplazar reportes locales anteriores al importar
                </span>
              </label>
              {fileName && (
                <span className="font-mono text-[#1e3a8a]">
                  Archivo leído: <strong>{fileName}</strong>
                </span>
              )}
            </div>
          </div>

          {parseError && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-xs text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {uploadSuccessMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2.5 text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{uploadSuccessMsg}</span>
              </div>
              <button
                onClick={onClose}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
              >
                Ver en el Mapa
              </button>
            </div>
          )}

          {parsedRows.length > 0 && (
            <div className="bg-white border border-amber-300 rounded-xl p-4 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-[#1e3a8a]">
                    Vista Previa de Filas Detectadas ({parsedRows.length} registros)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {matchedCount} localidades identificadas en La Pampa
                    {unmatchedCount > 0 ? ` · ${unmatchedCount} no reconocidas` : ''}.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setParsedRows([])}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleConfirmImport}
                    disabled={matchedCount === 0}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Check className="w-4 h-4" />
                    <span>Aplicar {matchedCount} Reportes Locales</span>
                  </button>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-semibold text-[10px] border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Fila Excel</th>
                      <th className="py-2 px-3">Localidad Emparejada</th>
                      <th className="py-2 px-3 text-right">Lluvia 24h</th>
                      <th className="py-2 px-3 text-right">Pico</th>
                      <th className="py-2 px-3 text-right">Ráfagas 24h</th>
                      <th className="py-2 px-3">Fuente</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {parsedRows.map((row, i) => (
                      <tr key={i} className={row.matchedMunicipality ? 'bg-white' : 'bg-red-50/50'}>
                        <td className="py-2 px-3 font-mono text-slate-700">{row.rawMunicipality}</td>
                        <td className="py-2 px-3">
                          {row.matchedMunicipality ? (
                            <span className="text-emerald-700 font-bold">
                              ✓ {row.matchedMunicipality.nombre} ({row.matchedMunicipality.zona})
                            </span>
                          ) : (
                            <span className="text-red-700 font-semibold">✗ No reconocida en La Pampa</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-[#0284c7]">
                          {row.rainPast24h} mm
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-600">
                          {row.peakPast24h !== undefined ? `${row.peakPast24h} mm/h` : 'Auto'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-amber-700">
                          {row.maxWindPast24h > 0 ? `${row.maxWindPast24h} km/h` : 'Open-Meteo'}
                        </td>
                        <td className="py-2 px-3 text-slate-500 truncate max-w-[180px]">{row.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tabla de Reportes Activos */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-[#1e3a8a]">
                  Localidades con Datos Locales Activos ({activeLocalReports.length} de {statuses.length})
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Las otras <strong>{openMeteoCount} localidades</strong> utilizan datos en vivo de{' '}
                  <strong className="text-sky-700">Open-Meteo</strong>.
                </p>
              </div>

              {activeLocalReports.length > 0 && (
                <button
                  onClick={onClearAllReports}
                  className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Volver todas a Open-Meteo</span>
                </button>
              )}
            </div>

            {activeLocalReports.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-slate-200">
                Actualmente las {statuses.length} localidades de La Pampa operan con datos satelitales de <strong>Open-Meteo</strong>. Suba un Excel arriba para cargar mediciones locales.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-semibold text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Localidad</th>
                      <th className="py-2 px-3">Origen / Fuente</th>
                      <th className="py-2 px-3 text-right">Lluvia 24h (Local)</th>
                      <th className="py-2 px-3 text-right">Dato Open-Meteo</th>
                      <th className="py-2 px-3 text-right">Ráfagas 24h</th>
                      <th className="py-2 px-3 text-center">Nivel</th>
                      <th className="py-2 px-3 text-center">Quitar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {activeLocalReports.map((s) => (
                      <tr key={s.municipality.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-bold text-slate-900">
                          {s.municipality.nombre}{' '}
                          <span className="text-[10px] font-normal text-slate-500">({s.municipality.zona})</span>
                        </td>
                        <td className="py-2 px-3 text-slate-600 text-[11px]">{s.fieldReport?.source}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-amber-700">
                          {s.metrics.rainPast24h} mm
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-500">
                          {s.fieldReport?.openMeteoRain24h ?? 0} mm
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-orange-700">
                          {s.metrics.maxWindPast24h} km/h
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-bold"
                            style={{
                              backgroundColor: s.risk.colorHex,
                              color: s.risk.level === 'AMARILLO' ? '#0f172a' : '#fff'
                            }}
                          >
                            {s.risk.level}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-center">
                          <button
                            onClick={() => onRemoveSingleReport(s.municipality.id)}
                            title="Quitar reporte local y usar Open-Meteo"
                            className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

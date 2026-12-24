import React from 'react';
import { Calendar, Copy, Download } from 'lucide-react';
import { LvCheckLog, LvShiftPeriod, LvZone } from '../../types';
import {
  LV_SHIFT_LABELS,
  LV_ZONES,
  formatDateKeyPT,
} from '../../data/lvSeedData';

const SHIFT_ORDER: LvShiftPeriod[] = ['almoco', 'jantar'];

export interface HistoryGroup {
  key: string;
  dataDia: string;
  turno: LvShiftPeriod;
  items: LvCheckLog[];
}

interface LvHistoryViewProps {
  activeDate: string;
  groupedHistory: HistoryGroup[];
  histDateScope: 'all' | 'active';
  histShiftFilter: 'all' | LvShiftPeriod;
  histZoneFilter: 'all' | LvZone;
  onDateScopeChange: (val: 'all' | 'active') => void;
  onShiftFilterChange: (val: 'all' | LvShiftPeriod) => void;
  onZoneFilterChange: (val: 'all' | LvZone) => void;
  onCopyWhatsApp: () => void;
  onExportCSV: () => void;
  onOpenShift: (dataDia: string, turno: LvShiftPeriod) => void;
}

export const LvHistoryView: React.FC<LvHistoryViewProps> = ({
  activeDate,
  groupedHistory,
  histDateScope,
  histShiftFilter,
  histZoneFilter,
  onDateScopeChange,
  onShiftFilterChange,
  onZoneFilterChange,
  onCopyWhatsApp,
  onExportCSV,
  onOpenShift,
}) => {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <select
            value={histDateScope}
            onChange={(e) =>
              onDateScopeChange(e.target.value as 'all' | 'active')
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Todos os dias</option>
            <option value="active">Apenas {formatDateKeyPT(activeDate)}</option>
          </select>
          <select
            value={histShiftFilter}
            onChange={(e) =>
              onShiftFilterChange(e.target.value as 'all' | LvShiftPeriod)
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Todos os turnos</option>
            {SHIFT_ORDER.map((s) => (
              <option key={s} value={s}>
                {LV_SHIFT_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            value={histZoneFilter}
            onChange={(e) =>
              onZoneFilterChange(e.target.value as 'all' | LvZone)
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Todas as zonas</option>
            {LV_ZONES.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCopyWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Copy className="h-3.5 w-3.5" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </button>
        </div>
      </div>

      {groupedHistory.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          Sem registos de voltas para os filtros selecionados.
        </div>
      ) : (
        <div className="space-y-4">
          {groupedHistory.map((group) => (
            <div
              key={group.key}
              className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Calendar className="h-4 w-4 text-amber-500" />
                  <span>{formatDateKeyPT(group.dataDia)}</span>
                  <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold text-white dark:bg-amber-500 dark:text-slate-950">
                    {LV_SHIFT_LABELS[group.turno]}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {group.items.length} ponto
                    {group.items.length > 1 ? 's' : ''} verificado
                    {group.items.length > 1 ? 's' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenShift(group.dataDia, group.turno)}
                    className="rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-600"
                  >
                    Abrir turno
                  </button>
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {group.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-1 px-4 py-2.5 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {item.checkpointNome}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {item.zona}
                      </span>
                      {item.comAnomalia && (
                        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800 dark:bg-orange-500/20 dark:text-orange-300">
                          Anomalia
                        </span>
                      )}
                      {item.nota && (
                        <span className="italic text-slate-500 dark:text-slate-400">
                          "{item.nota}"
                        </span>
                      )}
                    </div>
                    <div className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                      <strong className="text-slate-700 dark:text-slate-200">
                        {item.gerente}
                      </strong>{' '}
                      ·{' '}
                      {new Date(item.verificadoEm).toLocaleTimeString('pt-PT', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

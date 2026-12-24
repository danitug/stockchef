import React from 'react';
import { Copy, Download } from 'lucide-react';
import {
  FormacoesModuleState,
  StaffMember,
  TrainingSessionLog,
  TrainingStation,
} from '../../types';
import { LEVEL_META } from './formacoesHelpers';

interface TrainingHistoryTabProps {
  state: FormacoesModuleState;
  filteredHistory: TrainingSessionLog[];
  staffById: Record<string, StaffMember>;
  stationById: Record<string, TrainingStation>;
  histStaffFilter: string;
  histStationFilter: string;
  onStaffFilterChange: (val: string) => void;
  onStationFilterChange: (val: string) => void;
  onCopyWhatsApp: () => void;
  onExportCSV: () => void;
}

export const TrainingHistoryTab: React.FC<TrainingHistoryTabProps> = ({
  state,
  filteredHistory,
  staffById,
  stationById,
  histStaffFilter,
  histStationFilter,
  onStaffFilterChange,
  onStationFilterChange,
  onCopyWhatsApp,
  onExportCSV,
}) => {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <select
            value={histStaffFilter}
            onChange={(e) => onStaffFilterChange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Todos os funcionários</option>
            {state.staff.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
          <select
            value={histStationFilter}
            onChange={(e) => onStationFilterChange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Todos os postos</option>
            {state.stations.map((st) => (
              <option key={st.id} value={st.id}>
                {st.nome}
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

      <div className="space-y-2">
        {filteredHistory.length === 0 ? (
          <p className="rounded-xl bg-slate-50 py-8 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            Sem registos de formação para os filtros selecionados.
          </p>
        ) : (
          filteredHistory.map((h) => (
            <div
              key={h.id}
              className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {staffById[h.formandoId]?.nome || 'Funcionário removido'}
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
                    {stationById[h.stationId]?.nome || 'Posto removido'}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                    {LEVEL_META[h.nivelAnterior].short} →{' '}
                    {LEVEL_META[h.nivelNovo].short}
                  </span>
                </div>
                {h.nota && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {h.nota}
                  </p>
                )}
              </div>
              <div className="text-right text-[11px] text-slate-500 dark:text-slate-400">
                <div>
                  Treinador:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {h.treinadorId
                      ? staffById[h.treinadorId]?.nome || '—'
                      : 'Sem treinador'}
                  </strong>
                </div>
                <div>
                  {new Date(h.dataHora).toLocaleDateString('pt-PT', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};

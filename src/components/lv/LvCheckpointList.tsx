import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Plus,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  LvCheckLog,
  LvCheckpoint,
  LvPhase,
  LvShiftPeriod,
  LvZone,
} from '../../types';
import {
  LV_FREQUENCIES,
  LV_PHASES,
  LV_PHASE_LABELS,
  LV_SHIFT_LABELS,
  LV_ZONES,
  formatDateKeyPT,
} from '../../data/lvSeedData';
import { RecencyStatus } from './lvHelpers';

export type LvStateFilter = 'all' | 'overdue' | 'warning' | 'anomaly';

export interface SortedCheckpointItem {
  cp: LvCheckpoint;
  idx: number;
  meta: {
    status: RecencyStatus;
    elapsedHours: number;
    ratio: number;
    label: string;
  };
}

const STATUS_STYLES: Record<
  RecencyStatus,
  { border: string; badge: string; dot: string; label: string }
> = {
  pending: {
    border: 'border-slate-200 dark:border-slate-700',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    dot: 'bg-slate-400',
    label: 'Pendente',
  },
  overdue: {
    border: 'border-rose-300 dark:border-rose-500/50',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
    dot: 'bg-rose-600',
    label: 'Crítico',
  },
  warning: {
    border: 'border-amber-200 dark:border-amber-500/40',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    dot: 'bg-amber-500',
    label: 'A vencer',
  },
  ok: {
    border: 'border-emerald-200/80 dark:border-emerald-500/30',
    badge:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    dot: 'bg-emerald-500',
    label: 'OK',
  },
};

interface LvCheckpointListProps {
  activeDate: string;
  activeShift: LvShiftPeriod;
  totalCheckpoints: number;
  shiftDoneCount: number;
  phaseStats: Record<LvPhase, { total: number; done: number }>;
  sortedCheckpoints: SortedCheckpointItem[];
  activeShiftLogsByCp: Record<string, LvCheckLog>;
  onlyPending: boolean;
  stateFilter: LvStateFilter;
  zoneFilter: 'all' | LvZone;
  phaseFilter: 'all' | LvPhase;
  quickEditId: string | null;
  quickNote: string;
  quickFoto: string;
  quickAnomalia: boolean;
  onToggleOnlyPending: () => void;
  onStateFilterChange: (val: LvStateFilter) => void;
  onZoneFilterChange: (val: 'all' | LvZone) => void;
  onPhaseFilterChange: (val: 'all' | LvPhase) => void;
  onNewCp: () => void;
  onVerifyInShift: (cp: LvCheckpoint) => void;
  onUndoInShift: (cpId: string) => void;
  onOpenQuickEdit: (cp: LvCheckpoint, presetAnomaly?: boolean) => void;
  onCloseQuickEdit: () => void;
  onQuickNoteChange: (val: string) => void;
  onQuickFotoChange: (val: string) => void;
  onQuickAnomaliaChange: (val: boolean) => void;
  onSaveQuickEdit: (cpId: string) => void;
  onEditCp: (cp: LvCheckpoint) => void;
  onDeleteCp: (cp: LvCheckpoint) => void;
}

export const LvCheckpointList: React.FC<LvCheckpointListProps> = ({
  activeDate,
  activeShift,
  totalCheckpoints,
  shiftDoneCount,
  phaseStats,
  sortedCheckpoints,
  activeShiftLogsByCp,
  onlyPending,
  stateFilter,
  zoneFilter,
  phaseFilter,
  quickEditId,
  quickNote,
  quickFoto,
  quickAnomalia,
  onToggleOnlyPending,
  onStateFilterChange,
  onZoneFilterChange,
  onPhaseFilterChange,
  onNewCp,
  onVerifyInShift,
  onUndoInShift,
  onOpenQuickEdit,
  onCloseQuickEdit,
  onQuickNoteChange,
  onQuickFotoChange,
  onQuickAnomaliaChange,
  onSaveQuickEdit,
  onEditCp,
  onDeleteCp,
}) => {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Radar de Verificação · {formatDateKeyPT(activeDate)} (
            {LV_SHIFT_LABELS[activeShift]})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ordenado pelos pontos há mais tempo sem verificação no topo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleOnlyPending}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              onlyPending
                ? 'bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <span>Só Pendentes</span>
            {shiftDoneCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  onlyPending
                    ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                -{shiftDoneCount}
              </span>
            )}
          </button>
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'overdue', label: 'Críticos' },
                { id: 'warning', label: 'Pendentes' },
                { id: 'anomaly', label: 'Anomalias' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onStateFilterChange(f.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  stateFilter === f.id
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            value={zoneFilter}
            onChange={(e) => onZoneFilterChange(e.target.value as 'all' | LvZone)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Todas as zonas</option>
            {LV_ZONES.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onNewCp}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo ponto
          </button>
        </div>
      </div>

      {/* Filtro por Fase (Pré-Turno / Turno / Pós-Turno) */}
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onPhaseFilterChange('all')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            phaseFilter === 'all'
              ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          Todas as Fases
          <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
            {shiftDoneCount}/{totalCheckpoints}
          </span>
        </button>
        {LV_PHASES.map((ph) => {
          const stPh = phaseStats[ph.value];
          const active = phaseFilter === ph.value;
          return (
            <button
              key={ph.value}
              type="button"
              onClick={() => onPhaseFilterChange(ph.value)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {ph.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  active
                    ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                    : stPh.done === stPh.total && stPh.total > 0
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-white text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {stPh.done}/{stPh.total}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-2.5">
        {sortedCheckpoints.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Nenhum ponto encontrado com os filtros selecionados.
          </div>
        ) : (
          sortedCheckpoints.map(({ cp, meta }) => {
            const st = STATUS_STYLES[meta.status];
            const freqLabel =
              LV_FREQUENCIES.find((f) => f.value === cp.frequenciaHoras)
                ?.label || `${cp.frequenciaHoras}h`;
            const isQuickOpen = quickEditId === cp.id;
            const shiftLog = activeShiftLogsByCp[cp.id];

            return (
              <div
                key={cp.id}
                onClick={() => {
                  if (!shiftLog) onVerifyInShift(cp);
                }}
                className={`rounded-xl border bg-slate-50/40 p-3.5 transition dark:bg-slate-800/30 ${
                  cp.comAnomalia
                    ? 'border-rose-300 bg-rose-50/30 dark:border-rose-500/50 dark:bg-rose-500/5'
                    : st.border
                } ${!shiftLog ? 'cursor-pointer hover:bg-slate-100/70 dark:hover:bg-slate-800/60' : ''}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${st.badge}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                        />
                        {st.label} · {meta.label}
                      </span>
                      {shiftLog && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Feito neste turno ({shiftLog.gerente})
                        </span>
                      )}
                      <span className="rounded-md bg-amber-100/80 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                        {LV_PHASE_LABELS[cp.fase || 'turno']}
                      </span>
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                        {cp.zona}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Alvo: {freqLabel}
                      </span>
                      {cp.comAnomalia && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-800 dark:bg-orange-500/20 dark:text-orange-300">
                          <AlertTriangle className="h-3 w-3" />
                          Com anomalia
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      {cp.nome}
                    </h3>

                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {cp.ultimaVerificacao
                        ? `Última verificação: ${meta.label} por ${cp.ultimoGerente || '—'}`
                        : 'Ainda sem registo de verificação'}
                      {cp.notas ? ` · "${cp.notas}"` : ''}
                    </p>

                    {cp.fotoLink && (
                      <a
                        href={cp.fotoLink}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:underline dark:text-sky-400"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Ver foto / evidência
                      </a>
                    )}
                  </div>

                  <div
                    className="flex shrink-0 flex-wrap items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {shiftLog ? (
                      <button
                        type="button"
                        onClick={() => onUndoInShift(cp.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-rose-500/20"
                        title="Desfazer marcação deste turno"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        Desfazer
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onVerifyInShift(cp)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        OK
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenQuickEdit(cp, true)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                        cp.comAnomalia
                          ? 'border-rose-300 bg-rose-600 text-white hover:bg-rose-500'
                          : 'border-slate-200 bg-white text-rose-700 hover:border-rose-300 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-300 dark:hover:bg-rose-500/20'
                      }`}
                      title="Registar anomalia"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Anomalia
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenQuickEdit(cp)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      title="Adicionar nota ou foto"
                    >
                      Nota
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditCp(cp)}
                      className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
                      title="Editar ponto"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCp(cp)}
                      className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-rose-500/20"
                      title="Apagar ponto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {isQuickOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-3 grid gap-2.5 border-t border-slate-200 pt-3 dark:border-slate-700 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      value={quickNote}
                      onChange={(e) => onQuickNoteChange(e.target.value)}
                      placeholder="Observação / nota..."
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white sm:col-span-5"
                    />
                    <input
                      type="url"
                      value={quickFoto}
                      onChange={(e) => onQuickFotoChange(e.target.value)}
                      placeholder="Link de foto (opcional)..."
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white sm:col-span-3"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-orange-700 dark:text-orange-300 sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={quickAnomalia}
                        onChange={(e) => onQuickAnomaliaChange(e.target.checked)}
                        className="rounded border-slate-300 text-orange-600"
                      />
                      Com anomalia
                    </label>
                    <div className="flex justify-end gap-1.5 sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => onSaveQuickEdit(cp.id)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={onCloseQuickEdit}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

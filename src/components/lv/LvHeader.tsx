import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  UserCheck,
  X,
} from 'lucide-react';
import { LvModuleState, LvShiftPeriod } from '../../types';
import {
  LV_SHIFT_LABELS,
  formatDateKeyPT,
  shiftDateKey,
} from '../../data/lvSeedData';

const SHIFT_ORDER: LvShiftPeriod[] = ['almoco', 'jantar'];

interface LvHeaderProps {
  lvState: LvModuleState;
  activeDate: string;
  activeShift: LvShiftPeriod;
  todayKey: string;
  isToday: boolean;
  shiftCountsForActiveDay: Record<LvShiftPeriod, number>;
  stats: { overdue: number; warning: number; ok: number; anomalies: number };
  addingManager: boolean;
  newManagerName: string;
  onAddingManagerChange: (val: boolean) => void;
  onNewManagerNameChange: (val: string) => void;
  onSwitchDayShift: (nextDate: string, nextShift: LvShiftPeriod) => void;
  onAdvanceShift: () => void;
  onChangeManager: (name: string) => void;
  onAddManager: () => void;
  onCloseShiftWhatsApp: () => void;
}

export const LvHeader: React.FC<LvHeaderProps> = ({
  lvState,
  activeDate,
  activeShift,
  todayKey,
  isToday,
  shiftCountsForActiveDay,
  stats,
  addingManager,
  newManagerName,
  onAddingManagerChange,
  onNewManagerNameChange,
  onSwitchDayShift,
  onAdvanceShift,
  onChangeManager,
  onAddManager,
  onCloseShiftWhatsApp,
}) => {
  const totalCheckpoints = lvState.checkpoints.length;
  const doneInShift = shiftCountsForActiveDay[activeShift];
  const progressPct =
    totalCheckpoints > 0
      ? Math.min(100, Math.round((doneInShift / totalCheckpoints) * 100))
      : 0;

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-sm shadow-slate-900/5 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 sm:p-5">
      <div className="flex flex-col gap-4">
        {/* Row 1: Date Picker + Shift Switcher + WhatsApp + Advance Shift */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Day navigator */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() =>
                  onSwitchDayShift(shiftDateKey(activeDate, -1), activeShift)
                }
                title="Dia anterior"
                className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-1.5 px-2">
                <Calendar className="h-3.5 w-3.5 text-amber-500" />
                <input
                  type="date"
                  aria-label="Escolher dia da LV"
                  value={activeDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      onSwitchDayShift(e.target.value, activeShift);
                    }
                  }}
                  className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none dark:text-white sm:text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onSwitchDayShift(shiftDateKey(activeDate, 1), activeShift)
                }
                title="Dia seguinte"
                className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {!isToday && (
              <button
                type="button"
                onClick={() => onSwitchDayShift(todayKey, activeShift)}
                className="rounded-xl bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300"
              >
                Voltar a Hoje
              </button>
            )}

            {/* Shift selector with per-shift count */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
              {SHIFT_ORDER.map((shift) => {
                const active = activeShift === shift;
                const count = shiftCountsForActiveDay[shift];
                return (
                  <button
                    key={shift}
                    type="button"
                    onClick={() => onSwitchDayShift(activeDate, shift)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <span>{LV_SHIFT_LABELS[shift]}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                          : count > 0
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-slate-200/80 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCloseShiftWhatsApp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500"
              title="Copiar resumo completo do turno para WhatsApp"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Fechar Turno → WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={onAdvanceShift}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-500/40 dark:hover:bg-amber-500/10"
              title="Avançar para o próximo turno"
            >
              <span>Avançar Turno</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Row 2: Active Manager + KPI pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            <UserCheck className="h-4 w-4 text-amber-500" />
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Gerente ({formatDateKeyPT(activeDate)} ·{' '}
              {LV_SHIFT_LABELS[activeShift]}):
            </span>
            {addingManager ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newManagerName}
                  onChange={(e) => onNewManagerNameChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onAddManager();
                    if (e.key === 'Escape') onAddingManagerChange(false);
                  }}
                  placeholder="Nome do gerente"
                  className="w-36 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={onAddManager}
                  className="rounded-md bg-amber-500 p-1 text-slate-950 hover:bg-amber-400"
                  title="Guardar gerente"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddingManagerChange(false)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <>
                <select
                  value={lvState.gerenteAtivo}
                  onChange={(e) => onChangeManager(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none dark:text-white sm:text-sm"
                >
                  {lvState.gerentesDisponiveis.map((g) => (
                    <option key={g} value={g} className="dark:bg-slate-800">
                      {g}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onAddingManagerChange(true)}
                  title="Adicionar gerente"
                  className="rounded-md p-1 text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {shiftCountsForActiveDay[activeShift]}/{lvState.checkpoints.length}{' '}
              neste turno
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              {stats.overdue} críticos
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {stats.warning} a vencer
            </span>
            {stats.anomalies > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-800 ring-1 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30">
                <AlertTriangle className="h-3.5 w-3.5" />
                {stats.anomalies} anomalia{stats.anomalies > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Visual Shift Progress Bar */}
        <div className="flex items-center gap-3 pt-0.5">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                progressPct === 100
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-500'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span
            className={`font-mono-num shrink-0 text-[11px] font-bold ${
              progressPct === 100
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {progressPct}% concluído
          </span>
        </div>
      </div>
    </section>
  );
};

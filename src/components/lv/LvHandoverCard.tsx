import React from 'react';
import { Clock, MessageSquarePlus } from 'lucide-react';
import { LvHandoverNote, LvModuleState, LvShiftPeriod } from '../../types';
import { LV_SHIFT_LABELS, formatDateKeyPT } from '../../data/lvSeedData';

interface LvHandoverCardProps {
  ultimoTurno: LvModuleState['ultimoTurno'];
  notasPassagem: LvHandoverNote[];
  visibleNotes: LvHandoverNote[];
  showResolvedNotes: boolean;
  noteDraft: string;
  activeDate: string;
  activeShift: LvShiftPeriod;
  formatShortTime: (iso: string) => string;
  onToggleShowResolved: () => void;
  onNoteDraftChange: (val: string) => void;
  onAddNote: () => void;
  onToggleNoteResolved: (noteId: string) => void;
}

export const LvHandoverCard: React.FC<LvHandoverCardProps> = ({
  ultimoTurno,
  notasPassagem,
  visibleNotes,
  showResolvedNotes,
  noteDraft,
  activeDate,
  activeShift,
  formatShortTime,
  onToggleShowResolved,
  onNoteDraftChange,
  onAddNote,
  onToggleNoteResolved,
}) => {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:col-span-5">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Clock className="h-4 w-4 text-amber-500" />
            Passagem de Turno
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Último registo:{' '}
            <strong className="text-slate-700 dark:text-slate-200">
              {ultimoTurno.gerente}
            </strong>{' '}
            ({LV_SHIFT_LABELS[ultimoTurno.turno]}) ·{' '}
            {formatShortTime(ultimoTurno.dataHora)} ·{' '}
            {ultimoTurno.pontosVerificados} pontos
          </p>
        </div>
        {notasPassagem.some((n) => n.resolvida) && (
          <button
            type="button"
            onClick={onToggleShowResolved}
            className="text-[11px] font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
          >
            {showResolvedNotes ? 'Ocultar resolvidas' : 'Ver resolvidas'}
          </button>
        )}
      </div>

      <div className="space-y-2">
        {visibleNotes.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-3 py-3 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            Sem pendências abertas para este turno.
          </p>
        ) : (
          visibleNotes.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-xs ${
                n.resolvida
                  ? 'border-slate-200 bg-slate-50/70 opacity-65 dark:border-slate-800 dark:bg-slate-800/40'
                  : 'border-amber-200 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-500/10'
              }`}
            >
              <div className="space-y-1">
                <p
                  className={`font-medium ${
                    n.resolvida
                      ? 'text-slate-500 line-through dark:text-slate-400'
                      : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {n.texto}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {n.autor} (
                  {n.dataDia ? `${formatDateKeyPT(n.dataDia)} · ` : ''}
                  {LV_SHIFT_LABELS[n.turno]}) · {formatShortTime(n.criadoEm)}
                  {n.resolvida && n.resolvidaPor
                    ? ` · Resolvida por ${n.resolvidaPor}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleNoteResolved(n.id)}
                className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                  n.resolvida
                    ? 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200'
                    : 'bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50 dark:bg-slate-800 dark:text-emerald-300 dark:ring-emerald-500/30'
                }`}
              >
                {n.resolvida ? 'Reabrir' : 'Resolvida'}
              </button>
            </div>
          ))
        )}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          type="text"
          value={noteDraft}
          onChange={(e) => onNoteDraftChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onAddNote();
          }}
          placeholder={`Nota (${formatDateKeyPT(activeDate)} · ${LV_SHIFT_LABELS[activeShift]})...`}
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="button"
          onClick={onAddNote}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          Enviar
        </button>
      </div>
    </section>
  );
};

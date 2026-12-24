import React from 'react';
import { CheckCircle2, Edit3, Plus, Target, Trash2 } from 'lucide-react';
import { LvWeeklyGoal } from '../../types';

interface LvWeeklyGoalsCardProps {
  goals: LvWeeklyGoal[];
  currentWeek: string;
  onNewGoal: () => void;
  onEditGoal: (goal: LvWeeklyGoal) => void;
  onDeleteGoal: (goal: LvWeeklyGoal) => void;
  onCompleteGoal: (goalId: string) => void;
}

export const LvWeeklyGoalsCard: React.FC<LvWeeklyGoalsCardProps> = ({
  goals,
  currentWeek,
  onNewGoal,
  onEditGoal,
  onDeleteGoal,
  onCompleteGoal,
}) => {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:col-span-7">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Target className="h-4 w-4 text-amber-500" />
            Objetivos Semanais · Semana {currentWeek}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Focos específicos da semana do dia selecionado.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewGoal}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Objetivo
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {goals.map((goal) => {
          const weekDone = goal.conclusoes.filter(
            (c) => c.weekKey === currentWeek
          );
          const pct = Math.min(
            100,
            Math.round((weekDone.length / Math.max(1, goal.metaSemanal)) * 100)
          );
          const isDone = weekDone.length >= goal.metaSemanal;
          return (
            <div
              key={goal.id}
              className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                isDone
                  ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                  : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                    {goal.zona}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditGoal(goal)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700"
                      title="Editar objetivo"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20"
                      title="Apagar objetivo"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-2 text-xs font-bold leading-snug text-slate-900 dark:text-white">
                  {goal.titulo}
                </h3>

                <div className="mt-2.5">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
                    <span
                      className={
                        isDone
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-slate-600 dark:text-slate-300'
                      }
                    >
                      {weekDone.length}/{goal.metaSemanal} esta semana
                    </span>
                    <span className="text-slate-400">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isDone ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {weekDone.length > 0 && (
                  <p className="mt-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                    Concluído por{' '}
                    <strong>
                      {weekDone.map((w) => w.gerente).join(', ')}
                    </strong>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onCompleteGoal(goal.id)}
                className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  isDone
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isDone
                  ? 'Registar nova conclusão'
                  : 'Concluir esta semana'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

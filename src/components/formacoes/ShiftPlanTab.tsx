import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Users,
} from 'lucide-react';
import { FormacoesModuleState } from '../../types';
import {
  PrioritizedInitialItem,
  formatShortDatePT,
} from './InitialTrainingView';
import { LEVEL_META, TrainingSuggestion } from './formacoesHelpers';

interface ShiftPlanTabProps {
  state: FormacoesModuleState;
  suggestions: TrainingSuggestion[];
  initialUrgent: PrioritizedInitialItem[];
  onOpenInitialTab: () => void;
  onCompleteInitialItem: (planId: string, itemId: string, nome: string) => void;
  onTogglePresent: (staffId: string) => void;
  onSelectAllPresent: () => void;
  onClearPresent: () => void;
  onOpenLogModal: (suggestion?: TrainingSuggestion) => void;
}

export const ShiftPlanTab: React.FC<ShiftPlanTabProps> = ({
  state,
  suggestions,
  initialUrgent,
  onOpenInitialTab,
  onCompleteInitialItem,
  onTogglePresent,
  onSelectAllPresent,
  onClearPresent,
  onOpenLogModal,
}) => {
  return (
    <div className="space-y-5">
      {/* Prioridades de Formação Inicial (Mais antiga primeiro) */}
      {initialUrgent.length > 0 && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 shadow-xs dark:border-rose-500/35 dark:bg-rose-500/10 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-rose-900 dark:text-rose-200">
                <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                Prioridades de Formação Inicial ({initialUrgent.length}) · Mais antiga primeiro
              </h2>
              <p className="text-xs text-rose-700/80 dark:text-rose-300/80">
                Formações em atraso ou previstas para hoje têm prioridade máxima sobre as mais recentes.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenInitialTab}
              className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-rose-800 ring-1 ring-rose-200 transition hover:bg-rose-100 dark:bg-slate-900 dark:text-rose-200 dark:ring-rose-500/40"
            >
              Abrir Ficha Completa
            </button>
          </div>
          <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {initialUrgent.slice(0, 3).map((u, idx) => (
              <div
                key={`${u.planId}-${u.item.id}`}
                className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 ring-1 ring-rose-200/80 dark:bg-slate-900 dark:ring-rose-500/30"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold">
                    <span className="rounded bg-rose-600 px-1.5 py-0.5 text-white">
                      #{idx + 1}
                    </span>
                    <span className="text-rose-700 dark:text-rose-300">
                      {formatShortDatePT(u.item.dataPrevista)}
                      {u.status === 'overdue'
                        ? ` (${u.daysDiff}d atraso)`
                        : ' (Hoje)'}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-xs font-bold text-slate-900 dark:text-white">
                    {u.item.nome}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {u.funcionarioNome}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onCompleteInitialItem(u.planId, u.item.id, u.item.nome)
                  }
                  className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-500"
                >
                  Concluir
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Present staff selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Users className="h-4 w-4 text-amber-500" />
              Quem está presente neste turno? ({state.presentStaffIds.length}/
              {state.staff.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Seleciona a equipa presente para gerar sugestões automáticas de formação.
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onSelectAllPresent}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Todos
            </button>
            <button
              type="button"
              onClick={onClearPresent}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {state.staff.map((member) => {
            const selected = state.presentStaffIds.includes(member.id);
            const isTrainer = Object.values(member.skills).some((v) => v === 3);
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onTogglePresent(member.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  selected
                    ? 'bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {selected && <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>{member.nome}</span>
                {member.novoNaEquipa && (
                  <span
                    className={`rounded px-1 text-[9px] font-bold ${
                      selected
                        ? 'bg-sky-400/30 text-white dark:bg-slate-950/20 dark:text-slate-950'
                        : 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                    }`}
                  >
                    Novo
                  </span>
                )}
                {isTrainer && (
                  <span
                    className={`rounded px-1 text-[9px] font-bold ${
                      selected
                        ? 'bg-amber-400/30 text-amber-200 dark:bg-slate-950/20 dark:text-slate-950'
                        : 'bg-amber-100 text-amber-800 dark:bg-purple-500/25 dark:text-purple-200'
                    }`}
                  >
                    Confiança
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Suggestions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <GraduationCap className="h-5 w-5 text-amber-500" />
              Sugestões de Formação para Hoje
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Prioriza formandos em curso e novos na equipa, emparelhados com treinadores presentes no turno.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenLogModal()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <ClipboardCheck className="h-4 w-4" />
            Registar Formação Manual
          </button>
        </div>

        {state.presentStaffIds.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Seleciona pelo menos 1 funcionário presente para gerar recomendações.
          </div>
        ) : suggestions.length === 0 ? (
          <div className="rounded-xl bg-emerald-50 p-6 text-center text-sm font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
            Toda a equipa presente já é autónoma ou nível Confiança nos postos configurados!
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {suggestions.map((sug) => {
              const lvl = LEVEL_META[sug.currentLevel];
              const hasTrainer = sug.trainers.length > 0;
              return (
                <div
                  key={`${sug.formando.id}-${sug.station.id}`}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    hasTrainer
                      ? 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                      : 'border-orange-200 bg-orange-50/40 dark:border-orange-500/30 dark:bg-orange-500/10'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-800 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700">
                        {sug.station.nome}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${lvl.badgeClass}`}
                      >
                        {lvl.label}
                      </span>
                    </div>

                    <h3 className="mt-2.5 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      {sug.formando.nome}
                      {sug.formando.novoNaEquipa && (
                        <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                          Novo
                        </span>
                      )}
                    </h3>

                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {sug.daysSinceLast !== null
                        ? `Última formação neste posto há ${sug.daysSinceLast} dias`
                        : 'Sem registo recente neste posto'}
                    </p>

                    {sug.note && (
                      <p className="mt-1 text-[11px] italic text-slate-500 dark:text-slate-400">
                        "{sug.note}"
                      </p>
                    )}

                    <div className="mt-3 rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:ring-slate-700">
                      {hasTrainer ? (
                        <div className="text-xs">
                          <span className="text-slate-500 dark:text-slate-400">
                            Acompanhamento sugerido:{' '}
                          </span>
                          <strong className="text-slate-900 dark:text-white">
                            {sug.trainers
                              .slice(0, 2)
                              .map(
                                (t) =>
                                  `${t.member.nome} (${
                                    t.level === 3 ? 'Confiança' : 'Autónomo'
                                  })`
                              )
                              .join(', ')}
                          </strong>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-700 dark:text-orange-300">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          Sem treinador disponível neste turno para este posto
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenLogModal(sug)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    Registar Formação Hoje
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

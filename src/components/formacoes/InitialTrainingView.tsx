import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  FormacoesModuleState,
  InitialTrainingItem,
  InitialTrainingPlan,
} from '../../types';
import { createInitialPlanFromTemplate } from '../../data/formacoesSeedData';
import { getTodayDateKey } from '../../data/lvSeedData';

export type InitialPriorityStatus = 'overdue' | 'today' | 'upcoming' | 'done' | 'na';

export interface PrioritizedInitialItem {
  planId: string;
  funcionarioNome: string;
  item: InitialTrainingItem;
  status: InitialPriorityStatus;
  daysDiff: number; // positive = days overdue, 0 = today, negative = days ahead
}

function diffDaysFromToday(dateKey: string, todayKey: string): number {
  const [y1, m1, d1] = dateKey.split('-').map(Number);
  const [y2, m2, d2] = todayKey.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((t2 - t1) / 86400000);
}

export function formatShortDatePT(dateKey: string | null): string {
  if (!dateKey) return 'N/A';
  const [y, m, d] = dateKey.split('-');
  if (!y || !m || !d) return dateKey;
  return `${d}/${m}/${y}`;
}

export function getItemPriorityStatus(
  item: InitialTrainingItem,
  todayKey: string = getTodayDateKey()
): { status: InitialPriorityStatus; daysDiff: number } {
  if (item.naoAplicavel) return { status: 'na', daysDiff: -9999 };
  if (item.concluida) return { status: 'done', daysDiff: -9999 };
  if (!item.dataPrevista) return { status: 'upcoming', daysDiff: -999 };
  const daysDiff = diffDaysFromToday(item.dataPrevista, todayKey);
  if (daysDiff > 0) return { status: 'overdue', daysDiff };
  if (daysDiff === 0) return { status: 'today', daysDiff: 0 };
  return { status: 'upcoming', daysDiff };
}

/**
 * Returns ALL pending, applicable initial training items sorted strictly
 * by OLDEST scheduled date first (e.g., day 1 before day 2).
 */
export function getPrioritizedInitialItems(
  plans: InitialTrainingPlan[],
  todayKey: string = getTodayDateKey()
): PrioritizedInitialItem[] {
  const out: PrioritizedInitialItem[] = [];
  for (const plan of plans) {
    for (const item of plan.items) {
      if (item.concluida || item.naoAplicavel) continue;
      const { status, daysDiff } = getItemPriorityStatus(item, todayKey);
      out.push({
        planId: plan.id,
        funcionarioNome: plan.funcionarioNome,
        item,
        status,
        daysDiff,
      });
    }
  }
  out.sort((a, b) => {
    const da = a.item.dataPrevista || '9999-12-31';
    const db = b.item.dataPrevista || '9999-12-31';
    if (da !== db) return da.localeCompare(db);
    return a.item.nome.localeCompare(b.item.nome);
  });
  return out;
}

type ViewMode = 'priority' | 'sheet' | 'pending' | 'done';

interface InitialTrainingViewProps {
  state: FormacoesModuleState;
  onUpdate: (updater: (prev: FormacoesModuleState) => FormacoesModuleState) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const InitialTrainingView: React.FC<InitialTrainingViewProps> = ({
  state,
  onUpdate,
  onToast,
}) => {
  const todayKey = getTodayDateKey();
  const plans = state.initialPlans || [];
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    plans[0]?.id || ''
  );
  const [viewMode, setViewMode] = useState<ViewMode>('priority');

  // New plan modal
  const [newPlanOpen, setNewPlanOpen] = useState(false);
  const [newNome, setNewNome] = useState('');
  const [newDataInicio, setNewDataInicio] = useState(todayKey);
  const [newGerente, setNewGerente] = useState('Rui Lobo');
  const [newLdPessoas, setNewLdPessoas] = useState('Bruno Babo');

  const activePlan =
    plans.find((p) => p.id === selectedPlanId) || plans[0] || null;

  const updateItem = (
    planId: string,
    itemId: string,
    patch: Partial<InitialTrainingItem>
  ) => {
    onUpdate((prev) => ({
      ...prev,
      initialPlans: (prev.initialPlans || []).map((p) =>
        p.id === planId
          ? {
              ...p,
              items: p.items.map((it) =>
                it.id === itemId ? { ...it, ...patch } : it
              ),
            }
          : p
      ),
    }));
  };

  const handleToggleDone = (planId: string, item: InitialTrainingItem) => {
    const nextDone = !item.concluida;
    updateItem(planId, item.id, {
      concluida: nextDone,
      concluidaEm: nextDone ? new Date().toISOString() : undefined,
      ...(nextDone && item.requerFV ? { fvConcluida: true } : {}),
    });
    onToast(
      'success',
      nextDone
        ? `"${item.nome}" marcada como concluída!`
        : `"${item.nome}" reaberta como pendente.`
    );
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNome.trim()) return;
    const created = createInitialPlanFromTemplate(
      newNome.trim(),
      newDataInicio || todayKey,
      newGerente,
      newLdPessoas
    );
    onUpdate((prev) => ({
      ...prev,
      initialPlans: [created, ...(prev.initialPlans || [])],
    }));
    setSelectedPlanId(created.id);
    setNewNome('');
    setNewPlanOpen(false);
    onToast(
      'success',
      `Plano de Formação Inicial criado para ${created.funcionarioNome} (27 módulos).`
    );
  };

  const handleDeletePlan = (plan: InitialTrainingPlan) => {
    if (
      !window.confirm(
        `Apagar o plano de Formação Inicial de "${plan.funcionarioNome}"?`
      )
    )
      return;
    onUpdate((prev) => ({
      ...prev,
      initialPlans: (prev.initialPlans || []).filter((p) => p.id !== plan.id),
    }));
    onToast('success', 'Plano removido.');
  };

  const planStats = useMemo(() => {
    if (!activePlan) return { done: 0, total: 0, overdue: 0, pct: 0 };
    const applicable = activePlan.items.filter((i) => !i.naoAplicavel);
    const done = applicable.filter((i) => i.concluida).length;
    const overdue = applicable.filter(
      (i) =>
        !i.concluida &&
        getItemPriorityStatus(i, todayKey).status === 'overdue'
    ).length;
    const pct =
      applicable.length > 0 ? Math.round((done / applicable.length) * 100) : 0;
    return { done, total: applicable.length, overdue, pct };
  }, [activePlan, todayKey]);

  const prioritizedPending = useMemo(() => {
    if (!activePlan) return [];
    return getPrioritizedInitialItems([activePlan], todayKey);
  }, [activePlan, todayKey]);

  const displayedItems = useMemo(() => {
    if (!activePlan) return [];
    const withMeta = activePlan.items.map((item, idx) => ({
      item,
      idx,
      meta: getItemPriorityStatus(item, todayKey),
    }));

    if (viewMode === 'sheet') return withMeta;
    if (viewMode === 'done') {
      return withMeta.filter((x) => x.item.concluida);
    }
    if (viewMode === 'pending') {
      return withMeta
        .filter((x) => !x.item.concluida && !x.item.naoAplicavel)
        .sort((a, b) => {
          const da = a.item.dataPrevista || '9999-12-31';
          const db = b.item.dataPrevista || '9999-12-31';
          if (da !== db) return da.localeCompare(db);
          return a.idx - b.idx;
        });
    }
    // 'priority': oldest pending first, then done, then N/A
    const rank = (s: InitialPriorityStatus) => {
      if (s === 'overdue') return 0;
      if (s === 'today') return 1;
      if (s === 'upcoming') return 2;
      if (s === 'done') return 3;
      return 4;
    };
    return [...withMeta].sort((a, b) => {
      const ra = rank(a.meta.status);
      const rb = rank(b.meta.status);
      if (ra !== rb) return ra - rb;
      if (ra <= 2) {
        const da = a.item.dataPrevista || '9999-12-31';
        const db = b.item.dataPrevista || '9999-12-31';
        if (da !== db) return da.localeCompare(db);
      }
      return a.idx - b.idx;
    });
  }, [activePlan, viewMode, todayKey]);

  const renderBadge = (status: InitialPriorityStatus, daysDiff: number) => {
    if (status === 'overdue') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-500/20 dark:text-rose-300">
          <AlertTriangle className="h-3 w-3" />
          Em atraso ({daysDiff}d)
        </span>
      );
    }
    if (status === 'today') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
          <Clock className="h-3 w-3" />
          Fazer Hoje
        </span>
      );
    }
    if (status === 'upcoming') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
          Prevista
        </span>
      );
    }
    if (status === 'done') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          Concluída
        </span>
      );
    }
    return (
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        N/A
      </span>
    );
  };

  const topPriority = prioritizedPending[0];

  return (
    <div className="space-y-5">
      {/* Selector de Formandos + Novo Plano */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Formando:
            </span>
            {plans.map((p) => {
              const active = activePlan?.id === p.id;
              const pendingCount = p.items.filter(
                (i) => !i.concluida && !i.naoAplicavel
              ).length;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlanId(p.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>{p.funcionarioNome}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                        : 'bg-white text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pendingCount} pend.
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setNewPlanOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Novo Plano Inicial
          </button>
        </div>
      </section>

      {!activePlan ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          Nenhum plano de Formação Inicial criado. Clica em &quot;Novo Plano Inicial&quot; para começar.
        </div>
      ) : (
        <>
          {/* Resumo + Prioridade #1 (Mais Antiga Por Fazer) */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Progresso da Ficha */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {activePlan.funcionarioNome}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Gerente: <strong className="text-slate-700 dark:text-slate-200">{activePlan.gerenteLoja}</strong> · LD Pessoas: <strong className="text-slate-700 dark:text-slate-200">{activePlan.ldPessoas}</strong>
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-amber-500" />
                    {formatShortDatePT(activePlan.dataInicio)} → {formatShortDatePT(activePlan.dataFim)}
                  </p>
                </div>
                {plans.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeletePlan(activePlan)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20"
                    title="Apagar este plano"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-200">
                    {planStats.done} / {planStats.total} formações concluídas
                  </span>
                  <span className="text-amber-600 dark:text-amber-400">
                    {planStats.pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${planStats.pct}%` }}
                  />
                </div>
                {planStats.overdue > 0 && (
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {planStats.overdue} formação(ões) em atraso — ordenadas pela mais antiga primeiro!
                  </p>
                )}
              </div>
            </section>

            {/* Cartão Próxima Prioridade */}
            <section
              className={`rounded-2xl border p-4 shadow-xs lg:col-span-7 ${
                topPriority?.status === 'overdue'
                  ? 'border-rose-300 bg-rose-50/70 dark:border-rose-500/40 dark:bg-rose-500/10'
                  : topPriority?.status === 'today'
                  ? 'border-amber-300 bg-amber-50/70 dark:border-amber-500/40 dark:bg-amber-500/10'
                  : 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/10'
              }`}
            >
              {topPriority ? (
                <div className="flex h-full flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Prioridade #1 · Mais antiga por fazer
                      </span>
                      {renderBadge(topPriority.status, topPriority.daysDiff)}
                    </div>
                    <h3 className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white">
                      {topPriority.item.nome}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      Data prevista:{' '}
                      <strong>
                        {formatShortDatePT(topPriority.item.dataPrevista)}
                      </strong>{' '}
                      · Horário: {topPriority.item.horario} · Obs:{' '}
                      {topPriority.item.tempoObservacao} · Exec:{' '}
                      {topPriority.item.tempoExecucao}
                    </p>
                    {prioritizedPending.length > 1 && (
                      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        A seguir na fila:{' '}
                        {prioritizedPending
                          .slice(1, 3)
                          .map(
                            (p) =>
                              `${formatShortDatePT(p.item.dataPrevista)} (${p.item.nome})`
                          )
                          .join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleDone(activePlan.id, topPriority.item)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Concluir Agora
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex h-full items-center gap-3 text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-8 w-8 shrink-0" />
                  <div>
                    <h3 className="text-base font-bold">
                      Formação Inicial 100% Concluída!
                    </h3>
                    <p className="text-xs">
                      Não existem módulos pendentes para {activePlan.funcionarioNome}.
                    </p>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Tabela Completa */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                {(
                  [
                    { id: 'priority', label: 'Prioridade (Mais Antiga)' },
                    { id: 'pending', label: 'Apenas Pendentes' },
                    { id: 'sheet', label: 'Ordem da Folha' },
                    { id: 'done', label: 'Concluídas' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      viewMode === m.id
                        ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                Podes editar datas, formador e FV diretamente na tabela
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                    <th className="px-3 py-2.5">Estado</th>
                    <th className="px-3 py-2.5">Data Prevista</th>
                    <th className="px-3 py-2.5">Formação</th>
                    <th className="px-3 py-2.5 text-center">Obs / Exec</th>
                    <th className="px-3 py-2.5 text-center">FV</th>
                    <th className="px-3 py-2.5">Formador</th>
                    <th className="px-3 py-2.5">Observações</th>
                    <th className="px-3 py-2.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {displayedItems.map(({ item, meta }) => (
                    <tr
                      key={item.id}
                      className={`${
                        meta.status === 'overdue'
                          ? 'bg-rose-50/40 dark:bg-rose-500/5'
                          : meta.status === 'today'
                          ? 'bg-amber-50/40 dark:bg-amber-500/5'
                          : item.naoAplicavel
                          ? 'opacity-50'
                          : ''
                      } hover:bg-slate-50 dark:hover:bg-slate-800/40`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {renderBadge(meta.status, meta.daysDiff)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {item.naoAplicavel ? (
                          <span className="text-slate-400">N/A</span>
                        ) : (
                          <input
                            type="date"
                            value={item.dataPrevista || ''}
                            onChange={(e) =>
                              updateItem(activePlan.id, item.id, {
                                dataPrevista: e.target.value || null,
                              })
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {item.nome}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {item.categoria === 'fundamentos'
                            ? 'Fundamentos / Padrões'
                            : 'Operacional'}{' '}
                          · {item.horario}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        {item.tempoObservacao} / {item.tempoExecucao}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {item.requerFV && !item.naoAplicavel ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(activePlan.id, item.id, {
                                fvConcluida: !item.fvConcluida,
                              })
                            }
                            title="Alternar Folha de Verificação (FV)"
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold transition ${
                              item.fvConcluida
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            <FileCheck2 className="h-3 w-3" />
                            {item.fvConcluida ? 'OK' : 'Pend.'}
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          value={item.formador || ''}
                          onChange={(e) =>
                            updateItem(activePlan.id, item.id, {
                              formador: e.target.value,
                            })
                          }
                          placeholder="Formador..."
                          className="w-28 rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-[11px] text-slate-800 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:text-slate-100"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          value={item.observacoes || ''}
                          onChange={(e) =>
                            updateItem(activePlan.id, item.id, {
                              observacoes: e.target.value,
                            })
                          }
                          placeholder="Notas..."
                          className="w-36 rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-[11px] text-slate-800 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:text-slate-100"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {!item.naoAplicavel && (
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleDone(activePlan.id, item)
                              }
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                item.concluida
                                  ? 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
                              }`}
                            >
                              {item.concluida ? 'Reabrir' : 'Concluir'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(activePlan.id, item.id, {
                                naoAplicavel: !item.naoAplicavel,
                                concluida: false,
                              })
                            }
                            title={
                              item.naoAplicavel
                                ? 'Ativar este módulo'
                                : 'Marcar como N/A'
                            }
                            className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400"
                          >
                            {item.naoAplicavel ? 'Ativar' : 'N/A'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Modal: Novo Plano de Formação Inicial */}
      {newPlanOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreatePlan}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Plus className="h-4 w-4 text-amber-500" />
                Novo Plano de Formação Inicial
              </h3>
              <button
                type="button"
                onClick={() => setNewPlanOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Nome do Funcionário
                </label>
                <input
                  type="text"
                  required
                  value={newNome}
                  onChange={(e) => setNewNome(e.target.value)}
                  placeholder="Ex: Diogo Santos"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Data de Início (gera os 27 módulos automaticamente)
                </label>
                <input
                  type="date"
                  required
                  value={newDataInicio}
                  onChange={(e) => setNewDataInicio(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Gerente de Loja
                  </label>
                  <input
                    type="text"
                    value={newGerente}
                    onChange={(e) => setNewGerente(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    LD Pessoas
                  </label>
                  <input
                    type="text"
                    value={newLdPessoas}
                    onChange={(e) => setNewLdPessoas(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewPlanOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Criar Plano (27 módulos)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

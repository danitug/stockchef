import React from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Compass,
  Plus,
  Target,
  Thermometer,
  Trash2,
  Users,
} from 'lucide-react';
import {
  LvModuleState,
  LvParallelTask,
  LvParallelTaskCategory,
  LvShiftKpis,
} from '../../types';
import {
  LV_REFERENCE_TEMPERATURES,
  LV_SHIFT_LABELS,
  createDefaultParallelTasks,
  createDefaultShiftKpis,
  formatDateKeyPT,
} from '../../data/lvSeedData';
import { generateId } from '../../data/ocrSeedData';

interface LvParallelAndReferenceViewProps {
  lvState: LvModuleState;
  activeDate: string;
  onUpdate: (updater: (prev: LvModuleState) => LvModuleState) => void;
}

const PARALLEL_SECTIONS: Array<{
  cat: LvParallelTaskCategory;
  title: string;
  taskPlaceholder: string;
  execHeader: string;
  execPlaceholder: string;
}> = [
  {
    cat: 'limpeza',
    title: 'Tarefas de Limpeza',
    taskPlaceholder: 'Ex: Limpeza grelhas / balcão / sala...',
    execHeader: 'Executante',
    execPlaceholder: 'Nome do colaborador',
  },
  {
    cat: 'cmp',
    title: 'CMP — Tarefas Diárias (registar)',
    taskPlaceholder: 'Ex: Tarefa diária CMP...',
    execHeader: 'Executante',
    execPlaceholder: 'Nome do colaborador',
  },
  {
    cat: 'formacao',
    title: 'Formação',
    taskPlaceholder: 'Ex: Formação posto / colaborador...',
    execHeader: 'FIMA – FA Posto',
    execPlaceholder: 'Formador / Posto',
  },
];

export const LvParallelAndReferenceView: React.FC<
  LvParallelAndReferenceViewProps
> = ({ lvState, activeDate, onUpdate }) => {
  const shiftKey = `${activeDate}_${lvState.turnoAtivo}`;
  const tasks: LvParallelTask[] =
    lvState.planoParaleloPorTurno?.[shiftKey] ?? createDefaultParallelTasks();
  const kpis: LvShiftKpis =
    lvState.kpisPorTurno?.[shiftKey] ?? createDefaultShiftKpis();

  const updateTasks = (updater: (list: LvParallelTask[]) => LvParallelTask[]) => {
    onUpdate((prev) => {
      const current =
        prev.planoParaleloPorTurno?.[shiftKey] ?? createDefaultParallelTasks();
      return {
        ...prev,
        planoParaleloPorTurno: {
          ...(prev.planoParaleloPorTurno || {}),
          [shiftKey]: updater(current),
        },
      };
    });
  };

  const addTask = (cat: LvParallelTaskCategory) => {
    updateTasks((list) => [
      ...list,
      {
        id: generateId('pp'),
        categoria: cat,
        tarefa: '',
        executante: '',
        concluida: false,
      },
    ]);
  };

  const patchTask = (id: string, patch: Partial<LvParallelTask>) => {
    updateTasks((list) =>
      list.map((t) => (t.id === id ? { ...t, ...patch } : t))
    );
  };

  const deleteTask = (id: string) => {
    updateTasks((list) => list.filter((t) => t.id !== id));
  };

  const updateKpi = (key: keyof LvShiftKpis, value: string) => {
    onUpdate((prev) => {
      const current =
        prev.kpisPorTurno?.[shiftKey] ?? createDefaultShiftKpis();
      return {
        ...prev,
        kpisPorTurno: {
          ...(prev.kpisPorTurno || {}),
          [shiftKey]: {
            ...current,
            [key]: value,
          },
        },
      };
    });
  };

  return (
    <div className="space-y-5">
      {/* Plano Paralelo */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ClipboardList className="h-4 w-4 text-amber-500" />
              Plano Paralelo · {formatDateKeyPT(activeDate)} (
              {LV_SHIFT_LABELS[lvState.turnoAtivo]})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tarefas de Limpeza, CMP (tarefas diárias) e Formação (FIMA – FA
              Posto) atribuídas neste turno.
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {PARALLEL_SECTIONS.map((sec) => {
            const secTasks = tasks.filter((t) => t.categoria === sec.cat);
            return (
              <div
                key={sec.cat}
                className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-700 dark:bg-slate-800/40"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    {sec.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => addTask(sec.cat)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-amber-50 hover:text-amber-900 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                  >
                    <Plus className="h-3 w-3" />
                    Linha
                  </button>
                </div>

                <div className="space-y-2">
                  {secTasks.length === 0 ? (
                    <p className="py-3 text-center text-[11px] text-slate-400">
                      Sem linhas. Clica em “+ Linha”.
                    </p>
                  ) : (
                    secTasks.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-lg border p-2 transition ${
                          t.concluida
                            ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                            : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              patchTask(t.id, { concluida: !t.concluida })
                            }
                            title={
                              t.concluida
                                ? 'Marcar como pendente'
                                : 'Marcar como concluída'
                            }
                            className={`shrink-0 rounded-md p-1 transition ${
                              t.concluida
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-300 hover:text-emerald-600 dark:text-slate-600'
                            }`}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <input
                            type="text"
                            value={t.tarefa}
                            onChange={(e) =>
                              patchTask(t.id, { tarefa: e.target.value })
                            }
                            placeholder={sec.taskPlaceholder}
                            className={`min-w-0 flex-1 bg-transparent text-xs font-medium text-slate-800 focus:outline-none dark:text-slate-100 ${
                              t.concluida ? 'line-through opacity-65' : ''
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => deleteTask(t.id)}
                            className="shrink-0 rounded p-1 text-slate-400 hover:text-rose-600"
                            title="Remover linha"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5 border-t border-slate-100 pt-1.5 dark:border-slate-800">
                          <span className="text-[10px] font-bold text-slate-400">
                            {sec.execHeader}:
                          </span>
                          <input
                            type="text"
                            value={t.executante}
                            onChange={(e) =>
                              patchTask(t.id, { executante: e.target.value })
                            }
                            placeholder={sec.execPlaceholder}
                            className="min-w-0 flex-1 bg-transparent text-[11px] font-semibold text-slate-700 focus:outline-none dark:text-slate-200"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Grid: Objetivos r2p/Delivery + Temperaturas de Referência */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Objetivos & Produtos */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:col-span-6">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Target className="h-4 w-4 text-amber-500" />
            Objetivos & Produtos (Resultados do Turno)
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                {
                  title: 'Obj. Anual r2p',
                  objKey: 'objAnualR2p',
                  curKey: 'atualAnualR2p',
                },
                {
                  title: 'Obj. Anual Rush',
                  objKey: 'objAnualRush',
                  curKey: 'atualAnualRush',
                },
                {
                  title: 'Obj. Trimestre r2p',
                  objKey: 'objTrimestreR2p',
                  curKey: 'atualTrimestreR2p',
                },
                {
                  title: 'Inexatidão Delivery',
                  objKey: 'objDeliveryInexatidao',
                  curKey: 'atualDeliveryInexatidao',
                },
              ] as const
            ).map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/50"
              >
                <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  {card.title}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500">
                      Objetivo
                    </label>
                    <input
                      type="text"
                      value={kpis[card.objKey]}
                      onChange={(e) => updateKpi(card.objKey, e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500">
                      Atual
                    </label>
                    <input
                      type="text"
                      value={kpis[card.curKey]}
                      onChange={(e) => updateKpi(card.curKey, e.target.value)}
                      placeholder="—"
                      className="mt-0.5 w-full rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-bold text-amber-900 dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-300"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs dark:border-amber-500/30 dark:bg-amber-500/10">
            <div className="font-extrabold text-amber-900 dark:text-amber-200">
              R2P 90&quot; (Receipt to Present)
            </div>
            <p className="mt-0.5 text-[11px] text-amber-900/80 dark:text-amber-200/85">
              O tempo começa quando o recibo é impresso e termina quando o
              pedido é entregue (Servido KVS Expeditor).
            </p>
          </div>
        </section>

        {/* Tabela de Temperaturas + Posicionamento Dinâmico */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:col-span-6">
          <div>
            <h2 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Thermometer className="h-4 w-4 text-rose-500" />
              Temperaturas de Referência (Tipologia Mall)
            </h2>
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
              {LV_REFERENCE_TEMPERATURES.map((row) => (
                <div
                  key={row.item}
                  className="flex items-center justify-between bg-slate-50/50 px-3 py-2 text-xs dark:bg-slate-800/40"
                >
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {row.item}
                  </span>
                  <span className="font-mono-num rounded-md bg-white px-2 py-0.5 font-extrabold text-slate-900 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-amber-300 dark:ring-slate-700">
                    {row.faixa}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/40">
              <div className="flex items-center gap-1.5 font-extrabold text-slate-800 dark:text-white">
                <Compass className="h-3.5 w-3.5 text-amber-500" />
                Trajecto Volta de Turno
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                Exterior (se aplicável) → Balcão → Cozinha → Copa → Multiplex →
                Arcas → Armazém → Sala de Pausa e WCs.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/40">
              <div className="flex items-center gap-1.5 font-extrabold text-slate-800 dark:text-white">
                <Users className="h-3.5 w-3.5 text-sky-500" />
                Posicionamento Dinâmico
              </div>
              <ul className="mt-1 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                <li>
                  • <strong>Linha 2:</strong> abrir com o 3º colaborador na
                  cozinha (apoia Linha 1 c/ monitor Linha 2 &ldquo;On&rdquo;).
                </li>
                <li>
                  • <strong>Linha 3:</strong> abrir com a 8ª pessoa na cozinha
                  (17 colaboradores em loja).
                </li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

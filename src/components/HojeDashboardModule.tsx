import React, { useMemo } from 'react';
import {
  ArrowRight,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  Map,
  Snowflake,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  AppNavKey,
  DashboardKPIs,
  FormacoesModuleState,
  LvModuleState,
  PlantaModuleState,
  ProductConfig,
  ProductProjection,
  StoreProfile,
} from '../types';
import {
  LV_SHIFT_LABELS,
  formatDateKeyPT,
  getTodayDateKey,
} from '../data/lvSeedData';
import { getCheckpointStatus } from './lv/lvHelpers';
import { isStaffTrainer } from './formacoes/formacoesHelpers';

interface HojeDashboardModuleProps {
  activeProfile: StoreProfile;
  projections: Record<string, ProductProjection>;
  kpis: DashboardKPIs;
  lvState: LvModuleState;
  formacoesState: FormacoesModuleState;
  plantaState: PlantaModuleState;
  onNavigate: (target: AppNavKey) => void;
  onResolveHandoverNote: (noteId: string) => void;
  onOpenAiAssistant?: () => void;
}

export const HojeDashboardModule: React.FC<HojeDashboardModuleProps> = ({
  activeProfile,
  projections,
  kpis,
  lvState,
  formacoesState,
  plantaState,
  onNavigate,
  onResolveHandoverNote,
  onOpenAiAssistant,
}) => {
  const todayKey = getTodayDateKey();
  const activeDate = lvState.dataAtiva || todayKey;

  // 1. LV metrics
  const unresolvedNotes = useMemo(
    () => lvState.notasPassagem.filter((n) => !n.resolvida),
    [lvState.notasPassagem]
  );

  const lvUrgent = useMemo(() => {
    const nowMs = Date.now();
    let overdue = 0;
    let anomalies = 0;
    for (const cp of lvState.checkpoints) {
      const st = getCheckpointStatus(cp, nowMs);
      if (st.status === 'overdue') overdue++;
      if (cp.comAnomalia) anomalies++;
    }
    const shiftDone = new Set(
      (lvState.logs || [])
        .filter(
          (l) => l.dataDia === activeDate && l.turno === lvState.turnoAtivo
        )
        .map((l) => l.checkpointId)
    ).size;
    return {
      overdue,
      anomalies,
      shiftDone,
      total: lvState.checkpoints.length,
    };
  }, [lvState.checkpoints, lvState.logs, activeDate, lvState.turnoAtivo]);

  // 2. Formações
  const presentStaff = useMemo(() => {
    const set = new Set(formacoesState.presentStaffIds);
    return formacoesState.staff.filter((s) => set.has(s.id));
  }, [formacoesState.staff, formacoesState.presentStaffIds]);

  const presentTrainersCount = useMemo(
    () => presentStaff.filter((s) => isStaffTrainer(s)).length,
    [presentStaff]
  );

  const urgentInitialItems = useMemo(() => {
    const list: Array<{ funcionario: string; itemNome: string; data: string }> =
      [];
    for (const plan of formacoesState.initialPlans || []) {
      for (const it of plan.items) {
        if (it.concluida || it.naoAplicavel || !it.dataPrevista) continue;
        if (it.dataPrevista <= todayKey) {
          list.push({
            funcionario: plan.funcionarioNome,
            itemNome: it.nome,
            data: it.dataPrevista,
          });
        }
      }
    }
    return list.sort((a, b) => a.data.localeCompare(b.data));
  }, [formacoesState.initialPlans, todayKey]);

  // 3. Planta positioning summary
  const shiftAssignedCount = useMemo(() => {
    const map = plantaState.shiftAssignments?.[lvState.turnoAtivo] || {};
    const ids = new Set<string>();
    for (const list of Object.values(map)) {
      for (const id of list) ids.add(id);
    }
    return ids.size;
  }, [plantaState.shiftAssignments, lvState.turnoAtivo]);

  // 4. StockChef alerts
  const freezerAlerts = useMemo(() => {
    return activeProfile.products
      .filter(
        (p): p is ProductConfig =>
          p.ativo &&
          p.category === 'congelado' &&
          Boolean(projections[p.id]?.alertaArca)
      )
      .map((p) => ({
        product: p,
        proj: projections[p.id],
      }));
  }, [activeProfile.products, projections]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      {/* Executive Hero Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-sm shadow-slate-900/5 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 sm:flex-row sm:items-center sm:p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
            <LayoutDashboard className="h-3.5 w-3.5" />
            Resumo Executivo de 10 Segundos
          </div>
          <h2 className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
            Hoje em {activeProfile.nome} · {formatDateKeyPT(activeDate)} (
            {LV_SHIFT_LABELS[lvState.turnoAtivo]})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Gerente em turno: <strong>{lvState.gerenteAtivo}</strong> ·{' '}
            {presentStaff.length} colaboradores presentes ({presentTrainersCount}{' '}
            treinador{presentTrainersCount === 1 ? '' : 'es'})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenAiAssistant && (
            <button
              type="button"
              onClick={onOpenAiAssistant}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-xs transition hover:bg-amber-400"
            >
              <Sparkles className="h-4 w-4" />
              Importar Horário / Folha 24/2 (IA)
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('planta')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Map className="h-4 w-4 text-violet-500" />
            Planta & Posicionamento
          </button>
        </div>
      </section>

      {/* 3 Core Pillars */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Card 1: LV & Passagem de Turno */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/95 sm:p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <ClipboardCheck className="h-4.5 w-4.5 text-emerald-500" />
                LV & Passagem de Turno
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('lv')}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
              >
                Abrir LV
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-xl bg-emerald-50 px-2.5 py-1 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
                {lvUrgent.shiftDone}/{lvUrgent.total} verificados no turno
              </span>
              {lvUrgent.overdue > 0 && (
                <span className="rounded-xl bg-rose-50 px-2.5 py-1 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30">
                  {lvUrgent.overdue} críticos
                </span>
              )}
              {lvUrgent.anomalies > 0 && (
                <span className="rounded-xl bg-orange-50 px-2.5 py-1 text-orange-800 ring-1 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30">
                  {lvUrgent.anomalies} anomalia(s)
                </span>
              )}
            </div>

            <div className="mt-3 space-y-2">
              {unresolvedNotes.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Sem notas de passagem pendentes para este turno.
                </p>
              ) : (
                unresolvedNotes.slice(0, 3).map((n) => (
                  <div
                    key={n.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs dark:border-amber-500/30 dark:bg-amber-500/10"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-slate-900 dark:text-white">
                        {n.texto}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {n.autor} · {n.dataDia}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onResolveHandoverNote(n.id)}
                      className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                    >
                      Resolver
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Card 2: Formações, Equipa & StockChef */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/95 sm:p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <GraduationCap className="h-4.5 w-4.5 text-sky-500" />
                Formações, Posicionamento & Arcas
              </h3>
              <div className="flex items-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => onNavigate('formacoes')}
                  className="text-sky-600 hover:underline dark:text-sky-400"
                >
                  Formações
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('stockchef')}
                  className="text-amber-600 hover:underline dark:text-amber-400"
                >
                  StockChef
                </button>
              </div>
            </div>

            {/* Initial Training Urgent */}
            {urgentInitialItems.length > 0 ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-xs dark:border-rose-500/30 dark:bg-rose-500/10">
                <div className="font-extrabold text-rose-800 dark:text-rose-200">
                  Formação Inicial Pendente / Atrasada ({urgentInitialItems.length})
                </div>
                <div className="mt-1 space-y-0.5 text-[11px] text-rose-700 dark:text-rose-300">
                  {urgentInitialItems.slice(0, 2).map((u, idx) => (
                    <div key={idx} className="truncate">
                      • <strong>{u.funcionario}</strong>: {u.itemNome} ({u.data})
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-sky-500" />
                  Formação Inicial em dia · {presentStaff.length} presentes
                </span>
                <span className="font-bold text-violet-600 dark:text-violet-400">
                  {shiftAssignedCount} posicionados
                </span>
              </div>
            )}

            {/* StockChef Freezer Refill Alerts */}
            <div
              className={`rounded-xl border p-2.5 text-xs ${
                freezerAlerts.length > 0
                  ? 'border-amber-200 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-500/10'
                  : 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10'
              }`}
            >
              <div className="flex items-center justify-between font-extrabold">
                <span className="flex items-center gap-1.5">
                  <Snowflake className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  Simulação Pico {activeProfile.params.vPico.toLocaleString('pt-PT')} €
                </span>
                <span>
                  {kpis.modelosComFalta > 0
                    ? `${kpis.modelosComFalta} modelos c/ falta`
                    : 'Stock OK'}
                </span>
              </div>
              {freezerAlerts.length > 0 ? (
                <p className="mt-1 text-[11px] text-amber-900 dark:text-amber-200">
                  Repor a meio do turno:{' '}
                  <strong>
                    {freezerAlerts
                      .slice(0, 3)
                      .map(
                        (f) =>
                          `${f.product.nome} (${f.proj.ocupacaoArcaPct}%)`
                      )
                      .join(', ')}
                  </strong>
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-emerald-800 dark:text-emerald-300">
                  Todas as arcas suportam o turno sem reposição intermédia.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HojeDashboardModule;

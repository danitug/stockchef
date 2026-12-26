import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  ClipboardCheck,
  Coffee,
  Droplets,
  GraduationCap,
  LayoutDashboard,
  Map,
  Snowflake,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import {
  AppNavKey,
  DashboardKPIs,
  FormacoesModuleState,
  HandwashEntry,
  LvModuleState,
  OperacoesModuleState,
  ProductConfig,
  ProductProjection,
  StoreProfile,
} from '../types';
import {
  LV_SHIFT_LABELS,
  formatDateKeyPT,
  getTodayDateKey,
} from '../data/lvSeedData';
import { generateId } from '../data/ocrSeedData';
import { getCheckpointStatus } from './lv/lvHelpers';
import { isStaffTrainer } from './formacoes/formacoesHelpers';
import { getHandwashStatusMeta } from './operacoes/HaccpHandwashTab';
import { OperacoesSubTab } from './operacoes/OperacoesModule';
import { formatCurrency } from '../utils/calculations';

interface HojeDashboardModuleProps {
  activeProfile: StoreProfile;
  projections: Record<string, ProductProjection>;
  kpis: DashboardKPIs;
  lvState: LvModuleState;
  formacoesState: FormacoesModuleState;
  operacoesState: OperacoesModuleState;
  onNavigate: (target: AppNavKey, operacoesTab?: OperacoesSubTab) => void;
  onResolveHandoverNote: (noteId: string) => void;
  onQuickHandwashLog: (entry: HandwashEntry) => void;
  onOpenAiAssistant?: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const HojeDashboardModule: React.FC<HojeDashboardModuleProps> = ({
  activeProfile,
  projections,
  kpis,
  lvState,
  formacoesState,
  operacoesState,
  onNavigate,
  onResolveHandoverNote,
  onQuickHandwashLog,
  onOpenAiAssistant,
  onToast,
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

  // 2. Maintenance open issues
  const openIssues = useMemo(
    () =>
      operacoesState.manutencao.filter((i) => i.estado !== 'resolvido'),
    [operacoesState.manutencao]
  );
  const criticalIssuesCount = openIssues.filter(
    (i) => i.severidade === 'critico'
  ).length;

  // 3. HACCP, Handwash, Safe & Breaks
  const hwMeta = useMemo(
    () =>
      getHandwashStatusMeta(
        operacoesState.handwashLogs,
        operacoesState.handwashIntervalMinutes,
        todayKey
      ),
    [
      operacoesState.handwashLogs,
      operacoesState.handwashIntervalMinutes,
      todayKey,
    ]
  );

  const todayHaccpAlerts = useMemo(
    () =>
      operacoesState.haccpLogs.filter(
        (h) => h.workDate === todayKey && h.isAlert
      ).length,
    [operacoesState.haccpLogs, todayKey]
  );

  const clockSummary = useMemo(() => {
    const todayEntries = operacoesState.picagens.filter(
      (p) => p.workDate === todayKey
    );
    return {
      active: todayEntries.filter((p) => p.status === 'ACTIVE').length,
      onBreak: todayEntries.filter((p) => p.status === 'ON_BREAK').length,
    };
  }, [operacoesState.picagens, todayKey]);

  const latestSafe = operacoesState.cofre[0] || null;

  // 4. Formações & StockChef alerts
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

  const handleOneClickWash = () => {
    const entry: HandwashEntry = {
      id: generateId('hw'),
      workDate: todayKey,
      washedAt: new Date().toISOString(),
      scope: 'ALL_TEAM',
      soapOk: true,
      paperOk: true,
      hotWaterOk: true,
      verifiedBy: lvState.gerenteAtivo || 'Gerente',
    };
    onQuickHandwashLog(entry);
    onToast('success', 'Lavagem de mãos HACCP da equipa registada!');
  };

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
              Foto Horário / Folha 24/2 (IA)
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

      {/* 4 Main Action Pillars */}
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

        {/* Card 2: Manutenção & Avarias */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/95 sm:p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <Wrench className="h-4.5 w-4.5 text-rose-500" />
                Manutenção & Avarias ({openIssues.length})
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('operacoes', 'manutencao')}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
              >
                Gerir Avarias
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {openIssues.length === 0 ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Todos os equipamentos operacionais (0 avarias abertas).
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {criticalIssuesCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                    <AlertTriangle className="h-3 w-3" />
                    {criticalIssuesCount} equipamento(s) parado(s) / crítico(s)
                  </span>
                )}
                {openIssues.slice(0, 3).map((i) => (
                  <div
                    key={i.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-slate-900 dark:text-white">
                        {i.equipamento}{' '}
                        <span className="text-[10px] font-normal text-slate-500">
                          ({i.zona})
                        </span>
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {i.descricao}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
                      {i.numeroChamado ? `#${i.numeroChamado}` : 'Sem chamado'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Card 3: HACCP, Cofre & Pausas (McEscala) */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/95 sm:p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <Droplets className="h-4.5 w-4.5 text-sky-500" />
                HACCP, Cofre & Pausas (McEscala)
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('operacoes', 'haccp')}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
              >
                Abrir Operações
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Quick Handwash Strip */}
            <div
              className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                hwMeta.status === 'OK'
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                  : hwMeta.status === 'OVERDUE'
                    ? 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200'
                    : 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'
              }`}
            >
              <div>
                <div className="font-extrabold">
                  Lavagem de Mãos: {hwMeta.label}
                </div>
                <div className="text-[11px] opacity-80">
                  {hwMeta.todayCount} registo(s) hoje · Intervalo{' '}
                  {operacoesState.handwashIntervalMinutes} min
                </div>
              </div>
              <button
                type="button"
                onClick={handleOneClickWash}
                className="rounded-lg bg-sky-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-sky-500"
              >
                Lavagem OK
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigate('operacoes', 'cofre')}
                className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70"
              >
                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  <Banknote className="h-3.5 w-3.5 text-emerald-500" />
                  Cofre
                </div>
                <div className="font-mono-num mt-0.5 font-extrabold text-slate-900 dark:text-white">
                  {latestSafe
                    ? `${latestSafe.discrepancyEur >= 0 ? '+' : ''}${formatCurrency(latestSafe.discrepancyEur)}`
                    : 'Por contar'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('operacoes', 'picagens')}
                className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70"
              >
                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  <Coffee className="h-3.5 w-3.5 text-amber-500" />
                  Em Pausa
                </div>
                <div className="font-mono-num mt-0.5 font-extrabold text-slate-900 dark:text-white">
                  {clockSummary.onBreak} / {clockSummary.active + clockSummary.onBreak}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('operacoes', 'haccp')}
                className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70"
              >
                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  Desvios Temp.
                </div>
                <div
                  className={`font-mono-num mt-0.5 font-extrabold ${
                    todayHaccpAlerts > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {todayHaccpAlerts > 0 ? `${todayHaccpAlerts} alerta(s)` : '0 OK'}
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Card 4: Formações Urgentes & Arcas StockChef */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/95 sm:p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <GraduationCap className="h-4.5 w-4.5 text-sky-500" />
                Formações de Hoje & Alertas de Arca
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
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                <Users className="h-4 w-4 text-sky-500" />
                <span>
                  Formação Inicial em dia · {presentStaff.length} presentes hoje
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

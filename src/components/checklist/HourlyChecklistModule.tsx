import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Filter,
  MapPin,
  Maximize2,
  Menu,
  Minimize2,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { PlantaModuleState } from '../../types';
import { ThemeMode } from '../../hooks/useStoreProfiles';
import {
  DEMO_HOURLY_TASKS,
  HOURLY_SLOTS,
  HourlyTask,
  formatHourSlot,
  resolveTaskZone,
} from '../../data/hourlyChecklistSeedData';
import {
  HourlyPlantaCanvas,
  HourlyZoneSeverity,
  HourlyZoneStatus,
} from './HourlyPlantaCanvas';

interface HourlyChecklistModuleProps {
  plantaState: PlantaModuleState;
  lojaNome: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSidebar: () => void;
  onToast?: (type: 'success' | 'error', text: string) => void;
}

const INITIAL_DEMO_COMPLETIONS: Record<string, string> = {
  'ht-08-1': '08:11',
  'ht-08-2': '08:14',
  'ht-08-3': '08:19',
  'ht-08-4': '08:26',
};

function clampShiftHour(h: number): number {
  return Math.max(8, Math.min(23, h));
}

function getRealTimeInfo(): { hour: number; minute: number; hhmm: string } {
  const now = new Date();
  const hour = now.getHours();
  const minute = now.getMinutes();
  return {
    hour,
    minute,
    hhmm: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
}

export const HourlyChecklistModule: React.FC<HourlyChecklistModuleProps> = ({
  plantaState,
  lojaNome,
  theme,
  onToggleTheme,
  onOpenSidebar,
  onToast,
}) => {
  const [realTime, setRealTime] = useState(getRealTimeInfo);
  const [simulatedHour, setSimulatedHour] = useState<number | null>(null);
  const [demoBarOpen, setDemoBarOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    Boolean(
      typeof document !== 'undefined' &&
        (document.fullscreenElement ||
          (document as Document & { webkitFullscreenElement?: Element })
            .webkitFullscreenElement)
    )
  );

  const effectiveHour = clampShiftHour(
    simulatedHour !== null ? simulatedHour : realTime.hour
  );
  const activeClockLabel =
    simulatedHour !== null
      ? `${String(simulatedHour).padStart(2, '0')}:15`
      : realTime.hhmm;

  const [selectedHour, setSelectedHour] = useState<number>(effectiveHour);
  const [viewFilter, setViewFilter] = useState<'hour' | 'overdue'>('hour');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [highlightedZoneId, setHighlightedZoneId] = useState<string | null>(
    null
  );
  const [completedAtById, setCompletedAtById] = useState<
    Record<string, string>
  >(INITIAL_DEMO_COMPLETIONS);

  const timelineBtnRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  // Keep real time ticking every 30s
  useEffect(() => {
    const id = window.setInterval(() => setRealTime(getRealTimeInfo()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Track browser fullscreen state
  useEffect(() => {
    const syncFs = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element })
          .webkitFullscreenElement;
      setIsFullscreen(Boolean(fsEl));
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const activeFs = doc.fullscreenElement || doc.webkitFullscreenElement;

    try {
      if (activeFs) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else if (rootEl.requestFullscreen) {
        await rootEl.requestFullscreen({ navigationUI: 'hide' });
      } else if (rootEl.webkitRequestFullscreen) {
        await rootEl.webkitRequestFullscreen();
      } else {
        onToast?.(
          'error',
          'Este browser bloqueia ecrã inteiro direto. Usa "Adicionar ao ecrã principal" no menu do browser para abrir sem barra.'
        );
      }
    } catch {
      onToast?.(
        'error',
        'Não foi possível ativar ecrã inteiro. No tablet, instala a app ("Adicionar ao ecrã principal") para abrir sem a barra do Google.'
      );
    }
  };

  // Follow simulated hour when user changes simulator
  useEffect(() => {
    if (simulatedHour !== null) {
      setSelectedHour(clampShiftHour(simulatedHour));
      setViewFilter('hour');
    }
  }, [simulatedHour]);

  // Smoothly center selected hour on timeline
  useEffect(() => {
    const el = timelineBtnRefs.current[selectedHour];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedHour]);

  // Resolve each task to an actual zone in plantaState.zones
  const enrichedTasks = useMemo(() => {
    return DEMO_HOURLY_TASKS.map((task) => {
      const zone = resolveTaskZone(task, plantaState.zones);
      const completedAt = completedAtById[task.id] || null;
      const isDone = Boolean(completedAt);
      const isOverdue = !isDone && task.hour < effectiveHour;
      const isCurrentHour = task.hour === effectiveHour;
      const isFuture = task.hour > effectiveHour;
      return {
        task,
        zoneId: zone?.id || task.zoneId,
        zoneName: zone?.nome || task.fallbackLvZona,
        completedAt,
        isDone,
        isOverdue,
        isCurrentHour,
        isFuture,
      };
    });
  }, [plantaState.zones, completedAtById, effectiveHour]);

  // Per-hour timeline stats
  const hourStats = useMemo(() => {
    const map: Record<
      number,
      { total: number; done: number; overdue: number }
    > = {};
    for (const h of HOURLY_SLOTS) {
      map[h] = { total: 0, done: 0, overdue: 0 };
    }
    for (const item of enrichedTasks) {
      const bucket = map[item.task.hour];
      if (!bucket) continue;
      bucket.total += 1;
      if (item.isDone) bucket.done += 1;
      if (item.isOverdue) bucket.overdue += 1;
    }
    return map;
  }, [enrichedTasks]);

  // Global shift stats (up to current effective hour + overall)
  const shiftStats = useMemo(() => {
    const upToNow = enrichedTasks.filter((t) => t.task.hour <= effectiveHour);
    const doneUpToNow = upToNow.filter((t) => t.isDone).length;
    const overdueList = enrichedTasks.filter((t) => t.isOverdue);
    const totalDone = enrichedTasks.filter((t) => t.isDone).length;
    const pct =
      upToNow.length > 0
        ? Math.round((doneUpToNow / upToNow.length) * 100)
        : 100;
    return {
      upToNowTotal: upToNow.length,
      doneUpToNow,
      overdueList,
      totalDone,
      totalAll: enrichedTasks.length,
      pct,
    };
  }, [enrichedTasks, effectiveHour]);

  // Compute zone statuses for the floor plan based on active/selected hour + overdue tasks
  const zoneStatusById = useMemo(() => {
    const map: Record<string, HourlyZoneStatus> = {};
    for (const z of plantaState.zones) {
      map[z.id] = {
        severity: 'idle',
        overdueCount: 0,
        pendingCount: 0,
        doneCount: 0,
        totalCount: 0,
      };
    }

    for (const item of enrichedTasks) {
      const st = map[item.zoneId];
      if (!st) continue;
      if (item.isOverdue) {
        st.overdueCount += 1;
      }
      if (item.task.hour === selectedHour) {
        st.totalCount += 1;
        if (item.isDone) st.doneCount += 1;
        else st.pendingCount += 1;
      }
    }

    for (const st of Object.values(map)) {
      let severity: HourlyZoneSeverity = 'idle';
      if (st.overdueCount > 0) severity = 'red';
      else if (st.pendingCount > 0) severity = 'amber';
      else if (st.totalCount > 0 && st.doneCount === st.totalCount)
        severity = 'green';
      st.severity = severity;
    }

    return map;
  }, [plantaState.zones, enrichedTasks, selectedHour]);

  // Filtered task lists for right panel
  const selectedHourTasks = useMemo(() => {
    return enrichedTasks.filter(
      (item) =>
        item.task.hour === selectedHour &&
        (!selectedZoneId || item.zoneId === selectedZoneId)
    );
  }, [enrichedTasks, selectedHour, selectedZoneId]);

  const overdueTasksForPanel = useMemo(() => {
    return enrichedTasks.filter(
      (item) =>
        item.isOverdue &&
        (viewFilter === 'overdue' || item.task.hour !== selectedHour) &&
        (!selectedZoneId || item.zoneId === selectedZoneId)
    );
  }, [enrichedTasks, viewFilter, selectedHour, selectedZoneId]);

  const selectedZoneName = useMemo(() => {
    if (!selectedZoneId) return null;
    return (
      plantaState.zones.find((z) => z.id === selectedZoneId)?.nome || null
    );
  }, [plantaState.zones, selectedZoneId]);

  const handleToggleTask = (task: HourlyTask) => {
    setCompletedAtById((prev) => {
      if (prev[task.id]) {
        const next = { ...prev };
        delete next[task.id];
        return next;
      }
      return {
        ...prev,
        [task.id]: activeClockLabel,
      };
    });
  };

  const stepSimulatedHour = (delta: number) => {
    setSimulatedHour((prev) => {
      const base = prev !== null ? prev : clampShiftHour(realTime.hour);
      return clampShiftHour(base + delta);
    });
  };

  const handleResetDemo = () => {
    setCompletedAtById(INITIAL_DEMO_COMPLETIONS);
    setSelectedZoneId(null);
    setHighlightedZoneId(null);
  };

  const renderTaskCard = (
    item: (typeof enrichedTasks)[number],
    emphasisOverdue = false
  ) => {
    const { task, zoneId, zoneName, completedAt, isDone, isOverdue } = item;
    const isZoneHighlighted = highlightedZoneId === zoneId;

    return (
      <div
        key={task.id}
        onClick={() =>
          setHighlightedZoneId((prev) => (prev === zoneId ? null : zoneId))
        }
        className={`group flex cursor-pointer items-center gap-3.5 rounded-2xl border p-3.5 transition-all select-none active:scale-[0.99] ${
          isDone
            ? 'border-emerald-200/90 bg-emerald-50/55 dark:border-emerald-500/30 dark:bg-emerald-500/10'
            : isOverdue || emphasisOverdue
              ? 'border-rose-300 bg-rose-50/75 shadow-xs dark:border-rose-500/45 dark:bg-rose-500/15'
              : 'border-slate-200/90 bg-white shadow-xs hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-500/40'
        } ${
          isZoneHighlighted
            ? 'ring-2 ring-amber-400 dark:ring-amber-400'
            : ''
        }`}
      >
        {/* Big 1-Tap Check Button (48x48px+) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleToggleTask(task);
          }}
          aria-label={
            isDone
              ? `Desmarcar tarefa ${task.titulo}`
              : `Concluir tarefa ${task.titulo}`
          }
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 transition-all active:scale-90 ${
            isDone
              ? 'border-emerald-500 bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
              : isOverdue
                ? 'border-rose-400 bg-white text-rose-500 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-600 dark:border-rose-500/60 dark:bg-slate-950'
                : 'border-slate-300 bg-slate-50 text-slate-400 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-600 dark:border-slate-600 dark:bg-slate-800'
          }`}
        >
          <Check
            className={`h-6 w-6 stroke-[3] transition-transform ${
              isDone ? 'scale-100' : 'scale-75 opacity-35 group-hover:opacity-80'
            }`}
          />
        </button>

        {/* Task Info */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-num rounded-md bg-slate-900/8 px-1.5 py-0.5 text-[11px] font-extrabold text-slate-700 dark:bg-white/10 dark:text-slate-200">
              {formatHourSlot(task.hour)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <MapPin className="h-3 w-3 text-amber-500" />
              {zoneName}
            </span>
            {isOverdue && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                <AlertTriangle className="h-3 w-3" />
                Em Atraso
              </span>
            )}
            {task.critica && !isDone && !isOverdue && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                Prioritária
              </span>
            )}
          </div>

          <p
            className={`mt-1 text-sm font-bold leading-snug ${
              isDone
                ? 'text-emerald-950/75 line-through dark:text-emerald-200/75'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {task.titulo}
          </p>

          {isDone && completedAt && (
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Concluída às {completedAt} · Toca no check para desfazer
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-dvh w-full flex-col gap-2.5 bg-slate-100/80 p-2.5 dark:bg-slate-950 md:h-dvh md:overflow-hidden sm:p-3">
      {/* TOP BAR: Menu (Sidebar) + Shift Progress + Demo Clock + Fullscreen */}
      <div className="shrink-0 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 py-2 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95">
          {/* Left: Sidebar Menu Button + Store Title + Global Progress */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenSidebar}
              aria-label="Abrir menu de módulos"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-extrabold text-slate-800 transition hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Menu className="h-4 w-4 text-amber-500" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            <div className="hidden border-r border-slate-200 pr-3 dark:border-slate-800 xl:block">
              <div className="text-xs font-extrabold leading-tight text-slate-900 dark:text-white">
                Checklist por Hora
              </div>
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {lojaNome} · Demo
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="font-mono-num text-lg font-black text-slate-900 dark:text-white sm:text-xl">
                {shiftStats.pct}%
              </span>
              <div className="w-24 sm:w-32">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      shiftStats.overdueList.length > 0
                        ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${shiftStats.pct}%` }}
                  />
                </div>
                <div className="mt-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {shiftStats.doneUpToNow}/{shiftStats.upToNowTotal} até às{' '}
                  {formatHourSlot(effectiveHour)}
                </div>
              </div>
            </div>

            {shiftStats.overdueList.length > 0 ? (
              <button
                type="button"
                onClick={() =>
                  setViewFilter((prev) =>
                    prev === 'overdue' ? 'hour' : 'overdue'
                  )
                }
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition active:scale-95 ${
                  viewFilter === 'overdue'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-rose-100 text-rose-800 hover:bg-rose-200 dark:bg-rose-500/20 dark:text-rose-200'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {shiftStats.overdueList.length} Em Atraso
              </button>
            ) : (
              <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-100 px-3 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Sem atrasos
              </span>
            )}
          </div>

          {/* Right: Demo Clock + Theme + True Fullscreen Button */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setDemoBarOpen((v) => !v)}
              className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-xs font-bold transition active:scale-95 ${
                simulatedHour !== null
                  ? 'border-amber-400 bg-amber-100 text-amber-950 shadow-xs dark:border-amber-500/60 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Clock className="h-4 w-4 text-amber-500" />
              <span className="font-mono-num">{activeClockLabel}</span>
              <span className="hidden text-[10px] font-extrabold uppercase opacity-75 lg:inline">
                {simulatedHour !== null ? '· Simulada' : '· Real'}
              </span>
              <SlidersHorizontal className="h-3.5 w-3.5 opacity-70" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Alternar modo claro/escuro"
              title="Alternar modo claro/escuro"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              aria-label={
                isFullscreen ? 'Sair do ecrã inteiro' : 'Abrir em ecrã inteiro'
              }
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition active:scale-95 ${
                isFullscreen
                  ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-700 dark:text-white'
                  : 'bg-amber-500 text-slate-950 shadow-xs hover:bg-amber-400'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Sair</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Ecrã Inteiro</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Demo Time Simulator Bar */}
        {demoBarOpen && (
          <div className="animate-panel-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/95 px-4 py-2.5 text-xs dark:border-amber-500/40 dark:bg-amber-500/15">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-amber-950 dark:text-amber-200">
                Modo Demo · Simular Hora:
              </span>
              <button
                type="button"
                onClick={() => stepSimulatedHour(-1)}
                disabled={effectiveHour <= 8}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-white px-2.5 font-bold text-slate-800 ring-1 ring-amber-300 hover:bg-amber-100 disabled:opacity-40 dark:bg-slate-900 dark:text-white dark:ring-amber-500/40"
              >
                <Minus className="h-3.5 w-3.5" />
                1h
              </button>
              <input
                type="range"
                min={8}
                max={23}
                step={1}
                value={effectiveHour}
                onChange={(e) => setSimulatedHour(Number(e.target.value))}
                aria-label="Simular hora do turno"
                className="sim-slider w-32 sm:w-44"
              />
              <button
                type="button"
                onClick={() => stepSimulatedHour(1)}
                disabled={effectiveHour >= 23}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-white px-2.5 font-bold text-slate-800 ring-1 ring-amber-300 hover:bg-amber-100 disabled:opacity-40 dark:bg-slate-900 dark:text-white dark:ring-amber-500/40"
              >
                <Plus className="h-3.5 w-3.5" />
                1h
              </button>
              <span className="font-mono-num rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-extrabold text-white dark:bg-amber-500 dark:text-slate-950">
                {formatHourSlot(effectiveHour)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { h: 8, label: '08h Abertura' },
                { h: 11, label: '11h Pré-Pico' },
                { h: 13, label: '13h Almoço' },
                { h: 18, label: '18h Pré-Jantar' },
                { h: 22, label: '22h Fecho' },
              ].map((p) => (
                <button
                  key={p.h}
                  type="button"
                  onClick={() => setSimulatedHour(p.h)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    effectiveHour === p.h && simulatedHour !== null
                      ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                      : 'bg-white/80 text-amber-950 ring-1 ring-amber-300/70 hover:bg-white dark:bg-slate-900/80 dark:text-amber-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}

              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
              >
                <RotateCcw className="h-3 w-3" />
                Repor Demo
              </button>

              {simulatedHour !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setSimulatedHour(null);
                    setSelectedHour(clampShiftHour(getRealTimeInfo().hour));
                  }}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-emerald-500"
                >
                  Hora Real
                </button>
              )}
            </div>
          </div>
        )}

        {/* HOURLY TIMELINE BAR */}
        <div
          role="tablist"
          aria-label="Timeline horária do turno"
          className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white/90 p-1.5 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/90"
        >
          {HOURLY_SLOTS.map((hour) => {
            const st = hourStats[hour];
            const isSelected = viewFilter === 'hour' && selectedHour === hour;
            const isNow = hour === effectiveHour;
            const allDone = st.total > 0 && st.done === st.total;
            const hasOverdue = st.overdue > 0;
            const isFuture = hour > effectiveHour;

            return (
              <button
                key={hour}
                ref={(el) => {
                  timelineBtnRefs.current[hour] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setViewFilter('hour');
                  setSelectedHour(hour);
                }}
                className={`relative flex min-h-[52px] min-w-[72px] shrink-0 flex-col items-center justify-center rounded-xl px-2.5 py-1.5 transition-all active:scale-95 ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-md dark:bg-amber-500 dark:text-slate-950'
                    : isNow
                      ? 'bg-amber-100/90 text-amber-950 ring-2 ring-amber-400 dark:bg-amber-500/20 dark:text-amber-200'
                      : hasOverdue
                        ? 'bg-rose-50 text-rose-900 ring-1 ring-rose-300 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/40'
                        : allDone
                          ? 'bg-emerald-50/80 text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/30'
                          : isFuture
                            ? 'bg-slate-50/80 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:bg-slate-800/50 dark:text-slate-500 dark:hover:text-slate-300'
                            : 'bg-slate-100/80 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {isNow && (
                  <span
                    className={`absolute -top-1.5 rounded-full px-1.5 py-0 text-[8px] font-black uppercase tracking-wider ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 dark:bg-slate-950 dark:text-amber-300'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    Agora
                  </span>
                )}
                <span className="font-mono-num text-xs font-extrabold">
                  {formatHourSlot(hour)}
                </span>
                <div className="mt-0.5 flex items-center gap-1 text-[10px] font-bold">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      allDone
                        ? 'bg-emerald-500'
                        : hasOverdue
                          ? 'bg-rose-500'
                          : isNow
                            ? 'bg-amber-500'
                            : 'bg-slate-400/60'
                    }`}
                  />
                  <span className="font-mono-num">
                    {st.done}/{st.total}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN SPLIT WORKSPACE (Tablet Landscape from 768px+: Map Left ~58% | Tasks Right ~42%) */}
      <div className="grid min-h-0 flex-1 gap-2.5 md:grid-cols-12">
        {/* LEFT COLUMN: Interactive Floor Plan */}
        <section className="flex min-h-0 flex-col gap-2 md:col-span-7">
          <div className="min-h-0 flex-1">
            <HourlyPlantaCanvas
              plantaState={plantaState}
              zoneStatusById={zoneStatusById}
              selectedZoneId={selectedZoneId}
              highlightedZoneId={highlightedZoneId}
              onSelectZone={(zId) => {
                setSelectedZoneId(zId);
                setHighlightedZoneId(null);
              }}
            />
          </div>

          {/* Compact Map Footer: Legend + Active Zone Filter */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/90">
            <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
                Em atraso
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Pendente ({formatHourSlot(selectedHour)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                Concluída
              </span>
            </div>

            {selectedZoneName ? (
              <button
                type="button"
                onClick={() => setSelectedZoneId(null)}
                className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-extrabold text-amber-950 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-200"
              >
                <Filter className="h-3 w-3" />
                {selectedZoneName}
                <X className="h-3 w-3" />
              </button>
            ) : (
              <span className="text-slate-400 dark:text-slate-500">
                Toca numa zona para filtrar tarefas
              </span>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Scrollable 1-Tap Task List */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/90 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/90 md:col-span-5">
          {/* Task Column Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {viewFilter === 'overdue'
                  ? `Todas as Tarefas em Atraso (${overdueTasksForPanel.length})`
                  : `Tarefas das ${formatHourSlot(selectedHour)}`}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {selectedZoneName
                  ? `Filtrado pela zona: ${selectedZoneName}`
                  : '1 toque no botão grande para concluir · toca no cartão para destacar na planta'}
              </p>
            </div>

            {viewFilter === 'overdue' && (
              <button
                type="button"
                onClick={() => setViewFilter('hour')}
                className="shrink-0 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white dark:bg-amber-500 dark:text-slate-950"
              >
                Ver {formatHourSlot(selectedHour)}
              </button>
            )}
          </div>

          {/* Scrollable Cards */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {viewFilter === 'overdue' ? (
              overdueTasksForPanel.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/50 py-10 text-center dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  <p className="mt-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    Tudo em dia! Zero tarefas em atraso.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {overdueTasksForPanel.map((item) =>
                    renderTaskCard(item, true)
                  )}
                </div>
              )
            ) : (
              <>
                {/* Pinned Overdue Tasks from Earlier Hours (when viewing current hour) */}
                {selectedHour === effectiveHour &&
                  overdueTasksForPanel.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Em Atraso de Horas Anteriores (
                          {overdueTasksForPanel.length})
                        </span>
                      </div>
                      {overdueTasksForPanel.map((item) =>
                        renderTaskCard(item, true)
                      )}
                    </div>
                  )}

                {/* Selected Hour Tasks */}
                <div className="space-y-2.5">
                  {selectedHour === effectiveHour &&
                    overdueTasksForPanel.length > 0 && (
                      <div className="px-1 pt-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Hora Atual · {formatHourSlot(selectedHour)}
                      </div>
                    )}

                  {selectedHourTasks.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      Sem tarefas nesta zona às {formatHourSlot(selectedHour)}.
                      {selectedZoneName && (
                        <button
                          type="button"
                          onClick={() => setSelectedZoneId(null)}
                          className="mt-2 block mx-auto font-bold text-amber-600 hover:underline dark:text-amber-400"
                        >
                          Mostrar todas as zonas
                        </button>
                      )}
                    </div>
                  ) : (
                    selectedHourTasks.map((item) => renderTaskCard(item))
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default HourlyChecklistModule;

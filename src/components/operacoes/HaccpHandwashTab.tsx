import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  Plus,
  Thermometer,
  Trash2,
} from 'lucide-react';
import {
  HaccpCategory,
  HaccpEntry,
  HandwashEntry,
} from '../../types';
import { getTodayDateKey } from '../../data/lvSeedData';
import { generateId } from '../../data/ocrSeedData';
import {
  HACCP_CHECKLIST_PRESETS,
  HACCP_TEMP_PRESETS,
} from '../../data/operacoesSeedData';

interface HaccpHandwashTabProps {
  intervalMinutes: 30 | 60;
  handwashLogs: HandwashEntry[];
  haccpLogs: HaccpEntry[];
  activeManager: string;
  onUpdateHandwash: (
    nextInterval: 30 | 60,
    nextLogs: HandwashEntry[]
  ) => void;
  onUpdateHaccp: (nextLogs: HaccpEntry[]) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const CATEGORY_LABELS: Record<HaccpCategory, string> = {
  TEMPERATURE: 'Temperatura',
  OPENING_CHECKLIST: 'Checklist Abertura',
  SHIFT_CHECKLIST: 'Checklist Troca de Turno',
  CLOSING_CHECKLIST: 'Checklist Fecho',
};

export function getHandwashStatusMeta(
  logs: HandwashEntry[],
  intervalMinutes: 30 | 60,
  todayKey: string,
  nowMs = Date.now()
) {
  const todayLogs = logs.filter((l) => l.workDate === todayKey);
  if (todayLogs.length === 0) {
    return {
      status: 'NO_LOGS_TODAY' as const,
      label: 'Sem registos hoje',
      todayCount: 0,
      lastWashIso: null as string | null,
      minutesSince: null as number | null,
      nextDueMinutes: null as number | null,
    };
  }
  const latest = [...todayLogs].sort((a, b) =>
    b.washedAt.localeCompare(a.washedAt)
  )[0];
  const mins = Math.max(
    0,
    Math.floor((nowMs - Date.parse(latest.washedAt)) / 60000)
  );
  const due = intervalMinutes - mins;
  const status =
    due < 0
      ? ('OVERDUE' as const)
      : due <= 10
        ? ('DUE_SOON' as const)
        : ('OK' as const);
  const label =
    status === 'OK'
      ? `Em conformidade (próxima em ${due} min)`
      : status === 'DUE_SOON'
        ? `A vencer em ${due} min`
        : `Em atraso há ${Math.abs(due)} min!`;

  return {
    status,
    label,
    todayCount: todayLogs.length,
    lastWashIso: latest.washedAt,
    minutesSince: mins,
    nextDueMinutes: due,
  };
}

export const HaccpHandwashTab: React.FC<HaccpHandwashTabProps> = ({
  intervalMinutes,
  handwashLogs,
  haccpLogs,
  activeManager,
  onUpdateHandwash,
  onUpdateHaccp,
  onToast,
}) => {
  const todayKey = getTodayDateKey();
  const [soapOk, setSoapOk] = useState(true);
  const [paperOk, setPaperOk] = useState(true);
  const [hotWaterOk, setHotWaterOk] = useState(true);

  const [itemName, setItemName] = useState('Câmara de Frios');
  const [measuredTemp, setMeasuredTemp] = useState('2.5');
  const [minTemp, setMinTemp] = useState('1');
  const [maxTemp, setMaxTemp] = useState('4');
  const [correctiveAction, setCorrectiveAction] = useState('');

  const hwMeta = useMemo(
    () => getHandwashStatusMeta(handwashLogs, intervalMinutes, todayKey),
    [handwashLogs, intervalMinutes, todayKey]
  );

  const tempDeviation = useMemo(() => {
    const val = Number(measuredTemp);
    if (measuredTemp.trim() === '' || Number.isNaN(val)) return false;
    const minV = minTemp.trim() !== '' ? Number(minTemp) : null;
    const maxV = maxTemp.trim() !== '' ? Number(maxTemp) : null;
    if (minV !== null && !Number.isNaN(minV) && val < minV) return true;
    if (maxV !== null && !Number.isNaN(maxV) && val > maxV) return true;
    return false;
  }, [measuredTemp, minTemp, maxTemp]);

  const handleLogHandwash = () => {
    const entry: HandwashEntry = {
      id: generateId('hw'),
      workDate: todayKey,
      washedAt: new Date().toISOString(),
      scope: 'ALL_TEAM',
      soapOk,
      paperOk,
      hotWaterOk,
      verifiedBy: activeManager || 'Gerente',
    };
    onUpdateHandwash(intervalMinutes, [entry, ...handwashLogs]);
    onToast('success', 'Lavagem de mãos HACCP da equipa registada!');
  };

  const applyTempPreset = (preset: (typeof HACCP_TEMP_PRESETS)[number]) => {
    setItemName(preset.itemName);
    setMinTemp(preset.minTempC !== null ? String(preset.minTempC) : '');
    setMaxTemp(preset.maxTempC !== null ? String(preset.maxTempC) : '');
    const sug =
      preset.minTempC !== null && preset.maxTempC !== null
        ? ((preset.minTempC + preset.maxTempC) / 2).toFixed(1)
        : preset.minTempC !== null
          ? String(preset.minTempC + 2)
          : '';
    setMeasuredTemp(sug);
  };

  const handleSaveTemp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    if (tempDeviation && !correctiveAction.trim()) {
      onToast(
        'error',
        'Temperatura fora do intervalo HACCP! Indica a ação corretiva tomada.'
      );
      return;
    }

    const entry: HaccpEntry = {
      id: generateId('haccp'),
      workDate: todayKey,
      category: 'TEMPERATURE',
      itemName: itemName.trim(),
      measuredTempC: Number(measuredTemp),
      minTempC: minTemp.trim() !== '' ? Number(minTemp) : null,
      maxTempC: maxTemp.trim() !== '' ? Number(maxTemp) : null,
      passed: !tempDeviation,
      isAlert: tempDeviation,
      correctiveAction: correctiveAction.trim() || undefined,
      checkedBy: activeManager || 'Gerente',
      createdAt: new Date().toISOString(),
    };
    onUpdateHaccp([entry, ...haccpLogs]);
    setCorrectiveAction('');
    onToast(
      tempDeviation ? 'error' : 'success',
      `Temperatura de "${entry.itemName}" (${entry.measuredTempC}°C) registada.`
    );
  };

  const handleQuickChecklist = (
    preset: (typeof HACCP_CHECKLIST_PRESETS)[number]
  ) => {
    const nowIso = new Date().toISOString();
    const entries: HaccpEntry[] = preset.items.map((it) => ({
      id: generateId('haccp'),
      workDate: todayKey,
      category: preset.category,
      itemName: it,
      passed: true,
      isAlert: false,
      checkedBy: activeManager || 'Gerente',
      createdAt: nowIso,
    }));
    onUpdateHaccp([...entries, ...haccpLogs]);
    onToast(
      'success',
      `Checklist HACCP de ${preset.label} (${entries.length} pontos) validada!`
    );
  };

  const todayHaccp = useMemo(
    () => haccpLogs.filter((l) => l.workDate === todayKey),
    [haccpLogs, todayKey]
  );

  const hwBanner =
    hwMeta.status === 'OK'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-100'
      : hwMeta.status === 'OVERDUE'
        ? 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100'
        : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100';

  return (
    <div className="space-y-4">
      {/* Handwash Timer Banner */}
      <section className={`rounded-2xl border p-4 shadow-xs sm:p-5 ${hwBanner}`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 shadow-2xs dark:bg-slate-900/80">
              <Droplets className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-extrabold sm:text-base">
                  Lavagem de Mãos HACCP — {hwMeta.label}
                </h2>
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-extrabold dark:bg-slate-900/80">
                  {hwMeta.todayCount} hoje
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={soapOk}
                    onChange={(e) => setSoapOk(e.target.checked)}
                  />
                  Sabonete OK
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={paperOk}
                    onChange={(e) => setPaperOk(e.target.checked)}
                  />
                  Papel OK
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={hotWaterOk}
                    onChange={(e) => setHotWaterOk(e.target.checked)}
                  />
                  Água Quente OK
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-black/10 bg-white/80 p-0.5 dark:border-white/10 dark:bg-slate-900/80">
              {([30, 60] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateHandwash(m, handwashLogs)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    intervalMinutes === m
                      ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleLogHandwash}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-sky-500"
            >
              <CheckCircle2 className="h-4 w-4" />
              Registar Lavagem — Toda a Equipa
            </button>
          </div>
        </div>
      </section>

      {/* HACCP Temperatures & Quick Checklists */}
      <div className="grid gap-4 lg:grid-cols-12">
        <form
          onSubmit={handleSaveTemp}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7"
        >
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <Thermometer className="h-4 w-4 text-rose-500" />
            Registo Rápido de Temperatura Crítica (McEscala HACCP)
          </h3>

          <div className="flex flex-wrap gap-1.5">
            {HACCP_TEMP_PRESETS.map((p) => (
              <button
                key={p.itemName}
                type="button"
                onClick={() => applyTempPreset(p)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  itemName === p.itemName
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Equipamento
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Medido (°C)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={measuredTemp}
                onChange={(e) => setMeasuredTemp(e.target.value)}
                className={`font-mono-num w-full rounded-xl border px-2.5 py-1.5 text-xs font-extrabold ${
                  tempDeviation
                    ? 'border-rose-400 bg-rose-50 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                    : 'border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                }`}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Mín (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={minTemp}
                onChange={(e) => setMinTemp(e.target.value)}
                placeholder="—"
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Máx (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={maxTemp}
                onChange={(e) => setMaxTemp(e.target.value)}
                placeholder="—"
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {tempDeviation && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-2.5 dark:border-rose-500/40 dark:bg-rose-500/15">
              <label className="mb-1 flex items-center gap-1 text-[11px] font-extrabold text-rose-800 dark:text-rose-200">
                <AlertTriangle className="h-3.5 w-3.5" />
                Desvio Detetado — Ação Corretiva Obrigatória *
              </label>
              <input
                type="text"
                required
                value={correctiveAction}
                onChange={(e) => setCorrectiveAction(e.target.value)}
                placeholder="Ex: Produto descartado e termostato ajustado..."
                className="w-full rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-rose-500/40 dark:bg-slate-900 dark:text-white"
              />
            </div>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-xs hover:bg-amber-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Registar Temperatura
          </button>
        </form>

        {/* Quick Shift Checklists */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <ClipboardCheck className="h-4 w-4 text-emerald-500" />
            Checklists HACCP Rápidas (1-Clique)
          </h3>
          <div className="space-y-2">
            {HACCP_CHECKLIST_PRESETS.map((preset) => (
              <div
                key={preset.category}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Checklist {preset.label}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {preset.items.join(' · ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickChecklist(preset)}
                  className="shrink-0 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  Validar
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Today's HACCP Logs */}
      {todayHaccp.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Registos HACCP de Hoje ({todayHaccp.length})
          </h3>
          <div className="space-y-1.5">
            {todayHaccp.slice(0, 16).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      item.isAlert
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                    }`}
                  >
                    {item.isAlert ? 'DESVIO' : 'OK'}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {item.itemName}
                  </span>
                  {typeof item.measuredTempC === 'number' && (
                    <span className="font-mono-num font-bold text-sky-700 dark:text-sky-300">
                      {item.measuredTempC}°C
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">
                    {CATEGORY_LABELS[item.category]} ·{' '}
                    {new Date(item.createdAt).toLocaleTimeString('pt-PT', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {item.correctiveAction && (
                    <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      Ação: {item.correctiveAction}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateHaccp(haccpLogs.filter((x) => x.id !== item.id))
                  }
                  className="rounded-lg p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

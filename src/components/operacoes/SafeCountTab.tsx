import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Coins,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  SafeCountEntry,
  SafeCountStatus,
  SafeShiftPeriod,
} from '../../types';
import { getTodayDateKey } from '../../data/lvSeedData';
import { generateId } from '../../data/ocrSeedData';
import {
  ALL_SAFE_DENOMS,
  SAFE_COINS_DENOMS,
  SAFE_NOTES_DENOMS,
} from '../../data/operacoesSeedData';
import { formatCurrency } from '../../utils/calculations';

interface SafeCountTabProps {
  expectedSafeEur: number;
  counts: SafeCountEntry[];
  activeManager: string;
  onUpdateSafe: (
    nextExpected: number,
    nextCounts: SafeCountEntry[]
  ) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const SHIFT_LABELS: Record<SafeShiftPeriod, string> = {
  ABERTURA: 'Abertura',
  TROCA_TURNO: 'Troca de Turno',
  FECHO: 'Fecho',
};

export const SafeCountTab: React.FC<SafeCountTabProps> = ({
  expectedSafeEur,
  counts,
  activeManager,
  onUpdateSafe,
  onToast,
}) => {
  const [countDate, setCountDate] = useState(getTodayDateKey());
  const [shiftPeriod, setShiftPeriod] =
    useState<SafeShiftPeriod>('TROCA_TURNO');
  const [expectedInput, setExpectedInput] = useState(String(expectedSafeEur));
  const [rollsAndFloats, setRollsAndFloats] = useState('0');
  const [denominations, setDenominations] = useState<Record<string, number>>(
    {}
  );
  const [notes, setNotes] = useState('');

  const {
    notesSubtotal,
    coinsSubtotal,
    rollsVal,
    totalCounted,
    expectedVal,
    discrepancy,
    status,
  } = useMemo(() => {
    let nSum = 0;
    for (const d of SAFE_NOTES_DENOMS) {
      nSum += (denominations[d.key] || 0) * d.value;
    }
    let cSum = 0;
    for (const d of SAFE_COINS_DENOMS) {
      cSum += (denominations[d.key] || 0) * d.value;
    }
    const rVal = Math.max(0, Number(rollsAndFloats) || 0);
    const total = Math.round((nSum + cSum + rVal) * 100) / 100;
    const exp = Math.max(0, Number(expectedInput) || 0);
    const diff = Math.round((total - exp) * 100) / 100;
    const absDiff = Math.abs(diff);
    const st: SafeCountStatus =
      absDiff <= 0.5 ? 'OK' : absDiff <= 5.0 ? 'WARNING' : 'ALERT';

    return {
      notesSubtotal: Math.round(nSum * 100) / 100,
      coinsSubtotal: Math.round(cSum * 100) / 100,
      rollsVal: Math.round(rVal * 100) / 100,
      totalCounted: total,
      expectedVal: exp,
      discrepancy: diff,
      status: st,
    };
  }, [denominations, expectedInput, rollsAndFloats]);

  const handleClear = () => {
    setDenominations({});
    setRollsAndFloats('0');
    setNotes('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDenoms: Record<string, number> = {};
    for (const d of ALL_SAFE_DENOMS) {
      const q = Math.max(0, Math.floor(Number(denominations[d.key] || 0)));
      if (q > 0) cleanDenoms[d.key] = q;
    }

    const entry: SafeCountEntry = {
      id: generateId('safe'),
      countDate,
      shiftPeriod,
      expectedEur: expectedVal,
      denominations: cleanDenoms,
      rollsAndFloatsEur: rollsVal,
      totalCountedEur: totalCounted,
      discrepancyEur: discrepancy,
      status,
      countedBy: activeManager || 'Gerente',
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onUpdateSafe(expectedVal, [entry, ...counts]);
    setNotes('');
    onToast(
      status === 'ALERT' ? 'error' : 'success',
      `Cofre registado: ${formatCurrency(totalCounted)} (Dif: ${
        discrepancy >= 0 ? '+' : ''
      }${formatCurrency(discrepancy)})`
    );
  };

  const handleDelete = (id: string) => {
    onUpdateSafe(
      expectedVal,
      counts.filter((c) => c.id !== id)
    );
    onToast('success', 'Contagem de cofre removida.');
  };

  const bannerTone =
    status === 'OK'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-100'
      : status === 'WARNING'
        ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100'
        : 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-100';

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Banknote className="h-5 w-5 text-emerald-500" />
              Contagem de Cofre (McEscala)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cálculo automático de notas, moedas e rolos/fundos com validação de diferença (OK ≤ 0,50€ · Aviso ≤ 5,00€).
            </p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpar Quantidades
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Data
            </label>
            <input
              type="date"
              value={countDate}
              onChange={(e) => setCountDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Momento do Turno
            </label>
            <select
              value={shiftPeriod}
              onChange={(e) =>
                setShiftPeriod(e.target.value as SafeShiftPeriod)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {(Object.keys(SHIFT_LABELS) as SafeShiftPeriod[]).map((k) => (
                <option key={k} value={k}>
                  {SHIFT_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Fundo Esperado (€)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={expectedInput}
              onChange={(e) => setExpectedInput(e.target.value)}
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Rolos Fechados & Gavetas (€)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={rollsAndFloats}
              onChange={(e) => setRollsAndFloats(e.target.value)}
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {/* Notes & Coins Grids */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Banknote className="h-4 w-4 text-emerald-600" />
                Notas (qtd.)
              </span>
              <span className="font-mono-num">{formatCurrency(notesSubtotal)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {SAFE_NOTES_DENOMS.map((d) => (
                <label key={d.key} className="block">
                  <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {d.label}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={denominations[d.key] ?? ''}
                    placeholder="0"
                    onChange={(e) =>
                      setDenominations((prev) => ({
                        ...prev,
                        [d.key]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      }))
                    }
                    className="font-mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-amber-500" />
                Moedas Soltas (qtd.)
              </span>
              <span className="font-mono-num">{formatCurrency(coinsSubtotal)}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {SAFE_COINS_DENOMS.map((d) => (
                <label key={d.key} className="block">
                  <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {d.label}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={denominations[d.key] ?? ''}
                    placeholder="0"
                    onChange={(e) =>
                      setDenominations((prev) => ({
                        ...prev,
                        [d.key]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      }))
                    }
                    className="font-mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Live Summary Banner + Submit */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${bannerTone}`}
        >
          <div className="flex items-center gap-3">
            {status === 'OK' ? (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertTriangle className="h-6 w-6 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <div>
              <div className="font-mono-num text-sm font-extrabold">
                Total Contado: {formatCurrency(totalCounted)} · Esperado:{' '}
                {formatCurrency(expectedVal)}
              </div>
              <div className="font-mono-num text-xs font-bold">
                Diferença: {discrepancy >= 0 ? '+' : ''}
                {formatCurrency(discrepancy)} (
                {status === 'OK'
                  ? 'Cofre Certo'
                  : status === 'WARNING'
                    ? 'Desvio Ligeiro'
                    : 'Quebra / Sobra > 5€'}
                )
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observação / justificação..."
              className="min-w-[180px] rounded-xl border border-slate-300/80 bg-white/90 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <Save className="h-3.5 w-3.5" />
              Guardar Contagem
            </button>
          </div>
        </div>
      </form>

      {/* History */}
      {counts.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Últimas Contagens de Cofre ({counts.length})
          </h3>
          <div className="space-y-2">
            {counts.slice(0, 15).map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      c.status === 'OK'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : c.status === 'WARNING'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                    }`}
                  >
                    {c.discrepancyEur >= 0 ? '+' : ''}
                    {formatCurrency(c.discrepancyEur)}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {c.countDate} · {SHIFT_LABELS[c.shiftPeriod]}
                  </span>
                  <span className="font-mono-num text-slate-600 dark:text-slate-300">
                    Contado: <strong>{formatCurrency(c.totalCountedEur)}</strong>
                  </span>
                  <span className="text-slate-400">({c.countedBy})</span>
                  {c.notes && (
                    <span className="italic text-slate-500">“{c.notes}”</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="rounded-lg p-1 text-slate-400 hover:text-rose-600"
                  title="Apagar"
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

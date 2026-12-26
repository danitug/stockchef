import React, { useMemo } from 'react';
import { Award, Users } from 'lucide-react';
import { FormacoesModuleState } from '../../types';

interface PlantaStationsViewProps {
  formacoesState: FormacoesModuleState;
}

export const PlantaStationsView: React.FC<PlantaStationsViewProps> = ({
  formacoesState,
}) => {
  const totalStaff = formacoesState.staff.length;

  const stationStats = useMemo(() => {
    const sorted = [...formacoesState.stations].sort(
      (a, b) => a.prioridade - b.prioridade
    );
    return sorted.map((station) => {
      const level3Members = formacoesState.staff.filter(
        (m) => (m.skills[station.id] ?? 0) === 3
      );
      const pct =
        totalStaff > 0
          ? Math.round((level3Members.length / totalStaff) * 100)
          : 0;
      return {
        station,
        level3Members,
        count: level3Members.length,
        pct,
      };
    });
  }, [formacoesState.stations, formacoesState.staff, totalStaff]);

  const avgPct = useMemo(() => {
    if (stationStats.length === 0) return 0;
    const sum = stationStats.reduce((acc, s) => acc + s.pct, 0);
    return Math.round(sum / stationStats.length);
  }, [stationStats]);

  const getTone = (pct: number) => {
    if (pct >= 50) {
      return {
        text: 'text-emerald-600 dark:text-emerald-400',
        bar: 'bg-emerald-500',
        badge:
          'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
      };
    }
    if (pct >= 25) {
      return {
        text: 'text-amber-600 dark:text-amber-400',
        bar: 'bg-amber-500',
        badge:
          'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
      };
    }
    return {
      text: 'text-rose-600 dark:text-rose-400',
      bar: 'bg-rose-500',
      badge:
        'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
    };
  };

  return (
    <div className="space-y-4">
      {/* Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Award className="h-5 w-5 text-amber-500" />
            Cobertura por Posto · Nível 3 (Confiança)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Percentagem da equipa com nível 3 (Confiança) em cada posto da loja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center dark:border-slate-700 dark:bg-slate-800">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Equipa
            </div>
            <div className="flex items-center justify-center gap-1 text-sm font-extrabold text-slate-900 dark:text-white">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              {totalStaff}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center dark:border-slate-700 dark:bg-slate-800">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Postos
            </div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
              {stationStats.length}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center dark:border-amber-500/40 dark:bg-amber-500/15">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Média Confiança
            </div>
            <div className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
              {avgPct}%
            </div>
          </div>
        </div>
      </div>

      {/* Stations Grid */}
      {stationStats.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          Nenhum posto configurado nas Formações.
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {stationStats.map(({ station, level3Members, count, pct }) => {
            const tone = getTone(pct);
            return (
              <div
                key={station.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        {station.nome}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {count} de {totalStaff} colaboradores em Confiança
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-2xl font-black tabular-nums ${tone.text}`}
                    >
                      {pct}%
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${tone.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Members at Level 3 */}
                <div className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {level3Members.length === 0 ? (
                    <span className="text-[11px] italic text-slate-400 dark:text-slate-500">
                      Sem colaboradores em nível 3 (Confiança)
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {level3Members.map((m) => (
                        <span
                          key={m.id}
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone.badge}`}
                        >
                          {m.nome}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React from 'react';
import {
  AlertTriangle,
  Box,
  Crosshair,
  Euro,
  Layers,
  PackagePlus,
  Sliders,
} from 'lucide-react';
import { DashboardKPIs, GlobalParams } from '../types';
import { formatCurrency } from '../utils/calculations';

interface SimulationHeaderProps {
  params: GlobalParams;
  kpis: DashboardKPIs;
  sheetsCount: number;
  onUpdateParams: (patch: Partial<GlobalParams>) => void;
  onJumpToFreezers: () => void;
}

export const SimulationHeader: React.FC<SimulationHeaderProps> = ({
  params,
  kpis,
  sheetsCount,
  onUpdateParams,
  onJumpToFreezers,
}) => {
  const sliderMin = 8000;
  const sliderMax = Math.max(25000, Math.ceil(params.vPico / 1000) * 1000);

  const handleNumber = (field: keyof GlobalParams, raw: string) => {
    const val = raw === '' ? 0 : Number(raw);
    if (Number.isNaN(val)) return;
    onUpdateParams({ [field]: Math.max(0, val) });
  };

  return (
    <section className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/85">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        {/* Controls Row */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* V_pico Slider + Input */}
          <div className="flex flex-1 flex-wrap items-center gap-3 rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50/90 via-amber-50/60 to-orange-50/50 px-3.5 py-2.5 shadow-2xs dark:border-amber-500/30 dark:from-amber-500/10 dark:via-amber-500/5 dark:to-transparent">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <label
                htmlFor="input-vpico"
                className="text-xs font-bold uppercase tracking-wide text-amber-950 dark:text-amber-200"
              >
                Vendas Dia de Pico (€)
              </label>
            </div>

            <div className="relative w-28 shrink-0">
              <input
                id="input-vpico"
                type="number"
                min={0}
                step={250}
                value={params.vPico}
                onChange={(e) => handleNumber('vPico', e.target.value)}
                className="font-mono-num w-full rounded-lg border border-amber-300 bg-white py-1 pl-2.5 pr-6 text-sm font-bold text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-amber-500/40 dark:bg-slate-900 dark:text-white"
              />
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                €
              </span>
            </div>

            <div className="min-w-[140px] flex-1">
              <input
                aria-label="Simular vendas do dia de pico"
                type="range"
                min={sliderMin}
                max={sliderMax}
                step={250}
                value={Math.max(sliderMin, Math.min(params.vPico, sliderMax))}
                onChange={(e) => handleNumber('vPico', e.target.value)}
                className="sim-slider w-full"
              />
              <div className="mt-0.5 flex justify-between text-[10px] font-medium text-slate-500 dark:text-slate-400">
                <span>8k €</span>
                <span>16k €</span>
                <span>{(sliderMax / 1000).toFixed(0)}k €</span>
              </div>
            </div>

            <div className="hidden items-center gap-1 sm:flex">
              {[13707, 18197, 20000, 25000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onUpdateParams({ vPico: preset })}
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold transition ${
                    params.vPico === preset
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-amber-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-amber-500/20'
                  }`}
                >
                  {preset === 13707
                    ? '17/12'
                    : preset === 18197
                      ? '19/12'
                      : `${preset / 1000}k`}
                </button>
              ))}
            </div>
          </div>

          {/* Buffer Copa (%) */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/70 lg:justify-start">
            <div>
              <label
                htmlFor="input-buffer"
                className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300"
              >
                Buffer Copa (%)
              </label>
              <span className="text-[10px] text-slate-400">
                Base: {sheetsCount} folha(s) OCR
              </span>
            </div>
            <div className="relative w-18">
              <input
                id="input-buffer"
                type="number"
                min={0}
                max={200}
                step={5}
                value={params.bufferCopa}
                onChange={(e) => handleNumber('bufferCopa', e.target.value)}
                className="font-mono-num w-full rounded-lg border border-slate-200 bg-white py-1 pl-2 pr-5 text-sm font-bold text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              />
              <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                %
              </span>
            </div>
            <div className="flex gap-1">
              {[15, 25, 35].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => onUpdateParams({ bufferCopa: pct })}
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold transition ${
                    params.bufferCopa === pct
                      ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-600'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 6 Live KPI Cards */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2.5 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-700/80 dark:text-slate-300">
              <Box className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Recipientes
              </p>
              <p className="font-mono-num text-base font-extrabold leading-tight text-slate-900 dark:text-white">
                {kpis.totalRecipientesNecessarios}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2.5 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                kpis.totalCaixasAComprar > 0
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'
                  : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
              }`}
            >
              <PackagePlus className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Caixas
              </p>
              <p
                className={`font-mono-num text-base font-extrabold leading-tight ${
                  kpis.totalCaixasAComprar > 0
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {kpis.totalCaixasAComprar}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2.5 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                kpis.totalTampasAComprar > 0
                  ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400'
                  : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
              }`}
            >
              <Layers className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Tampas
              </p>
              <p
                className={`font-mono-num text-base font-extrabold leading-tight ${
                  kpis.totalTampasAComprar > 0
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {kpis.totalTampasAComprar}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2.5 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                kpis.totalPistolasAComprar > 0
                  ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400'
                  : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
              }`}
            >
              <Crosshair className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Pistolas
              </p>
              <p
                className={`font-mono-num text-base font-extrabold leading-tight ${
                  kpis.totalPistolasAComprar > 0
                    ? 'text-indigo-700 dark:text-indigo-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {kpis.totalPistolasAComprar}
                <span className="ml-1 text-[10px] font-medium text-slate-400">
                  / {kpis.totalPistolasNecessarias}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onJumpToFreezers}
            className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-sm ${
              kpis.alertasArca > 0
                ? 'border-rose-300/90 bg-rose-50/90 hover:bg-rose-100/90 dark:border-rose-500/50 dark:bg-rose-500/15 dark:hover:bg-rose-500/25'
                : 'border-emerald-200/90 bg-emerald-50/80 hover:bg-emerald-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/10'
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                kpis.alertasArca > 0
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/25 dark:text-rose-300'
                  : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/25 dark:text-emerald-300'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Arcas
              </p>
              <p
                className={`font-mono-num text-sm font-extrabold leading-tight ${
                  kpis.alertasArca > 0
                    ? 'text-rose-700 dark:text-rose-300'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {kpis.alertasArca > 0 ? `${kpis.alertasArca} alerta(s)` : 'OK'}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-800 px-3 py-2.5 text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-amber-500/30 dark:from-slate-900 dark:to-slate-950">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
              <Euro className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                Custo Est.
              </p>
              <p className="font-mono-num truncate text-base font-extrabold leading-tight text-white">
                {formatCurrency(kpis.custoEstimadoTotal)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

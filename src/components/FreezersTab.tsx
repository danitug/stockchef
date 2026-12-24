import React from 'react';
import { AlertTriangle, CheckCircle2, Snowflake } from 'lucide-react';
import { GlobalParams, ProductConfig, ProductProjection } from '../types';
import { formatNumber } from '../utils/calculations';

interface FreezersTabProps {
  products: ProductConfig[];
  params: GlobalParams;
  projections: Record<string, ProductProjection>;
  onUpdateProduct: (id: string, patch: Partial<Omit<ProductConfig, 'id'>>) => void;
}

export const FreezersTab: React.FC<FreezersTabProps> = ({
  products,
  params,
  projections,
  onUpdateProduct,
}) => {
  const frozenProducts = products.filter(
    (p) => p.ativo && p.category === 'congelado'
  );

  // Order alerts first
  const sorted = [...frozenProducts].sort((a, b) => {
    const pa = projections[a.id]?.ocupacaoArcaPct ?? 0;
    const pb = projections[b.id]?.ocupacaoArcaPct ?? 0;
    return pb - pa;
  });

  const alertCount = sorted.filter(
    (p) => projections[p.id]?.alertaArca
  ).length;

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
          alertCount > 0
            ? 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100'
            : 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100'
        }`}
      >
        <div className="flex items-center gap-3">
          {alertCount > 0 ? (
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          )}
          <div>
            <p className="text-sm font-bold">
              {alertCount > 0
                ? `${alertCount} produto(s) exigem reabastecimento a meio do turno`
                : 'Todas as arcas suportam o maior turno sem reabastecimento intermédio'}
            </p>
            <p className="text-xs opacity-80">
              Simulação para vendas de pico de{' '}
              <strong>{params.vPico.toLocaleString('pt-PT')} €</strong> (Tabela
              2 — Preparação, maior turno).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />≤ 85%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            85–100%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            &gt; 100% (Reabastecer)
          </span>
        </div>
      </div>

      {/* Freezer Cards Grid (mobile-friendly!) */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {sorted.map((p) => {
          const proj = projections[p.id];
          const pct = proj?.ocupacaoArcaPct ?? 0;
          const clampedBar = Math.min(100, Math.max(0, pct));
          const isOver = proj?.alertaArca ?? false;
          const isWarn = !isOver && pct > 85;
          const isMeatBox = p.id === 'carne-reg' || p.id === 'carne-royal';

          const barColor = isOver
            ? 'bg-rose-500'
            : isWarn
              ? 'bg-amber-500'
              : 'bg-emerald-500';

          const cardBorder = isOver
            ? 'border-rose-300 dark:border-rose-500/50'
            : isWarn
              ? 'border-amber-300 dark:border-amber-500/40'
              : 'border-slate-200 dark:border-slate-800';

          return (
            <div
              key={p.id}
              className={`rounded-2xl border bg-white p-4 shadow-xs transition dark:bg-slate-900 ${cardBorder}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      isOver
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                        : isWarn
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                          : 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                    }`}
                  >
                    <Snowflake className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {p.nome}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Folha em: <strong>{p.unidade}</strong> · Proj. Maior Turno:{' '}
                      <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                        {formatNumber(proj?.qPicoProjetada ?? 0, 1)}{' '}
                        {p.unidade.toLowerCase()}
                      </strong>
                    </p>
                  </div>
                </div>

                {isOver ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
                    <AlertTriangle className="h-3 w-3" />
                    Reabastecer a meio do turno — {proj.vezesStockagem}x stockagens / excede em +
                    {formatNumber(proj.excessoArca, 1)}
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isWarn
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                    }`}
                  >
                    1 stockagem chega ({formatNumber(pct, 0)}%)
                  </span>
                )}
              </div>

              {/* Progress bar */}
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    Ocupação da arca:{' '}
                    <strong className="font-mono-num">
                      {formatNumber(proj?.qPicoEmSacos ?? 0, 1)}
                    </strong>{' '}
                    / <strong className="font-mono-num">{p.capacidadeArca}</strong>{' '}
                    sacos
                  </span>
                  <span
                    className={`font-mono-num font-extrabold ${
                      isOver
                        ? 'text-rose-600 dark:text-rose-400'
                        : isWarn
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {formatNumber(pct, 0)}%
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${clampedBar}%` }}
                  />
                </div>
              </div>

              {/* Inline editable capacity + optional sacosPorCaixa */}
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span>Capacidade da arca (sacos):</span>
                  <input
                    type="number"
                    min={0.5}
                    step="any"
                    value={p.capacidadeArca}
                    onChange={(e) =>
                      onUpdateProduct(p.id, {
                        capacidadeArca: Math.max(
                          0.1,
                          Number(e.target.value) || 0.1
                        ),
                      })
                    }
                    className="font-mono-num w-18 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right font-bold text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>

                {(isMeatBox || p.sacosPorCaixa !== 1) && (
                  <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <span>Sacos / caixa:</span>
                    <input
                      type="number"
                      min={0.1}
                      step="any"
                      value={p.sacosPorCaixa}
                      onChange={(e) =>
                        onUpdateProduct(p.id, {
                          sacosPorCaixa: Math.max(
                            0.1,
                            Number(e.target.value) || 1
                          ),
                        })
                      }
                      className="font-mono-num w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right font-bold text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

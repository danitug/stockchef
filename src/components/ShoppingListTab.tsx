import React, { useState } from 'react';
import {
  Box,
  Check,
  ClipboardCopy,
  Crosshair,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import {
  ContainerAggregation,
  DashboardKPIs,
  GunAggregation,
  StoreProfile,
} from '../types';
import { formatCurrency } from '../utils/calculations';
import {
  buildClipboardSummary,
  exportShoppingListCSV,
} from '../utils/exportUtils';

interface ShoppingListTabProps {
  profile: StoreProfile;
  containerAggs: ContainerAggregation[];
  gunAggs: GunAggregation[];
  kpis: DashboardKPIs;
}

export const ShoppingListTab: React.FC<ShoppingListTabProps> = ({
  profile,
  containerAggs,
  gunAggs,
  kpis,
}) => {
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [copied, setCopied] = useState(false);

  const visibleContainers = onlyMissing
    ? containerAggs.filter((a) => a.aComprarCaixas > 0 || a.aComprarTampas > 0)
    : containerAggs;

  const visibleGuns = onlyMissing
    ? gunAggs.filter((a) => a.aComprar > 0)
    : gunAggs;

  const handleCopy = async () => {
    const text = buildClipboardSummary(profile, containerAggs, gunAggs, kpis);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const renderBadge = (balance: number) => {
    if (balance < 0) {
      return (
        <span className="font-mono-num inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/40">
          {balance} em falta
        </span>
      );
    }
    if (balance === 0) {
      return (
        <span className="font-mono-num inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-500/40">
          0 (exato)
        </span>
      );
    }
    return (
      <span className="font-mono-num inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-500/40">
        +{balance} exced.
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Print-only executive header */}
      <div className="print-only hidden border-b-2 border-slate-900 pb-3">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Lista de Compras — Cozinha McDonald&apos;s
            </h1>
            <p className="text-sm font-medium text-slate-600">
              Loja: {profile.nome}
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p>Data: {new Date().toLocaleDateString('pt-PT')}</p>
            <p>Folhas base OCR: {profile.sheets.length}</p>
            <p className="font-bold text-slate-900">
              Dia de Pico: {formatCurrency(profile.params.vPico)} | Buffer Copa:{' '}
              {profile.params.bufferCopa}%
            </p>
          </div>
        </div>
      </div>

      {/* Action bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          <input
            type="checkbox"
            checked={onlyMissing}
            onChange={(e) => setOnlyMissing(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500"
          />
          Mostrar apenas modelos em falta ({kpis.modelosComFalta})
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportShoppingListCSV(profile, containerAggs, gunAggs, kpis)
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-emerald-500/20"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
              copied
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-amber-500/20'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Resumo Copiado!
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4 text-amber-500" />
                Copiar Resumo
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            <Printer className="h-4 w-4" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Table 1: Recipientes */}
      <div className="print-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <Box className="h-4 w-4 text-amber-500" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Recipientes (Agregação Global por Modelo)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-4 py-2.5">Modelo</th>
                <th className="px-4 py-2.5">Produtos Incluídos</th>
                <th className="px-3 py-2.5 text-right">Necessário</th>
                <th className="px-3 py-2.5 text-center">Stock Atual</th>
                <th className="px-3 py-2.5 text-center">Balanço</th>
                <th className="bg-rose-50/60 px-3 py-2.5 text-right text-rose-900 dark:bg-rose-500/10 dark:text-rose-300">
                  Comprar Cx
                </th>
                <th className="bg-amber-50/60 px-3 py-2.5 text-right text-amber-900 dark:bg-amber-500/10 dark:text-amber-300">
                  Comprar Tp
                </th>
                <th className="px-4 py-2.5 text-right">Subtotal (€)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleContainers.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-8 text-center text-sm text-slate-500"
                  >
                    Sem recipientes em falta.
                  </td>
                </tr>
              ) : (
                visibleContainers.map((agg) => (
                  <tr
                    key={agg.container.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                      {agg.container.nome}
                      {!agg.container.usaTampa && (
                        <span className="ml-1.5 text-[10px] font-medium text-slate-400">
                          (sem tampa)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {agg.produtos.length === 0 && agg.fixosLinha === 0 ? (
                        <span className="text-xs italic text-slate-400">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {agg.fixosLinha > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                              Linha Fixa
                              <strong className="font-mono-num">
                                ({agg.fixosLinha})
                              </strong>
                            </span>
                          )}
                          {agg.produtos.map(({ product, proj }) => (
                            <span
                              key={product.id}
                              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {product.nome}
                              <strong className="font-mono-num">
                                ({proj.nTotalRecipientes})
                              </strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="font-mono-num px-3 py-3 text-right text-base font-bold text-slate-900 dark:text-white">
                      {agg.totalNecessario}
                    </td>
                    <td className="px-3 py-3 text-center text-xs">
                      <div className="font-mono-num">
                        Cx: <strong>{agg.stockCaixas}</strong>
                      </div>
                      {agg.container.usaTampa && (
                        <div className="font-mono-num text-slate-500 dark:text-slate-400">
                          Tp: <strong>{agg.stockTampas}</strong>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-center gap-1">
                        {renderBadge(agg.balancoCaixas)}
                        {agg.container.usaTampa &&
                          agg.balancoTampas !== null && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-400">
                              <span>Tp:</span>
                              {renderBadge(agg.balancoTampas)}
                            </div>
                          )}
                      </div>
                    </td>
                    <td className="bg-rose-50/30 px-3 py-3 text-right dark:bg-rose-500/5">
                      <span
                        className={`font-mono-num text-base font-extrabold ${
                          agg.aComprarCaixas > 0
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      >
                        {agg.aComprarCaixas}
                      </span>
                    </td>
                    <td className="bg-amber-50/30 px-3 py-3 text-right dark:bg-amber-500/5">
                      {agg.container.usaTampa ? (
                        <span
                          className={`font-mono-num text-base font-extrabold ${
                            agg.aComprarTampas > 0
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        >
                          {agg.aComprarTampas}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                      {agg.hasPricing
                        ? formatCurrency(agg.subtotalCusto)
                        : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Table 2: Pistolas de Molho */}
      <div className="print-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <Crosshair className="h-4 w-4 text-indigo-500" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Pistolas de Molho (Agregação Global por Modelo)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-4 py-2.5">Modelo de Pistola</th>
                <th className="px-4 py-2.5">Molhos Incluídos</th>
                <th className="px-3 py-2.5 text-right">Necessário</th>
                <th className="px-3 py-2.5 text-right">Stock Atual</th>
                <th className="px-3 py-2.5 text-center">Balanço</th>
                <th className="bg-indigo-50/60 px-3 py-2.5 text-right text-indigo-900 dark:bg-indigo-500/10 dark:text-indigo-300">
                  A Comprar
                </th>
                <th className="px-4 py-2.5 text-right">Subtotal (€)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleGuns.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-8 text-center text-sm text-slate-500"
                  >
                    Sem pistolas em falta.
                  </td>
                </tr>
              ) : (
                visibleGuns.map((agg) => (
                  <tr
                    key={agg.gun.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                      {agg.gun.nome}
                    </td>
                    <td className="px-4 py-3">
                      {agg.produtos.length === 0 ? (
                        <span className="text-xs italic text-slate-400">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {agg.produtos.map(({ product, proj }) => (
                            <span
                              key={product.id}
                              className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-200"
                            >
                              {product.nome}
                              <strong className="font-mono-num">
                                ({proj.nTotalPistolas})
                              </strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="font-mono-num px-3 py-3 text-right text-base font-bold text-slate-900 dark:text-white">
                      {agg.totalNecessario}
                    </td>
                    <td className="font-mono-num px-3 py-3 text-right font-semibold text-slate-700 dark:text-slate-300">
                      {agg.stockAtual}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {renderBadge(agg.balanco)}
                    </td>
                    <td className="bg-indigo-50/30 px-3 py-3 text-right dark:bg-indigo-500/5">
                      <span
                        className={`font-mono-num text-base font-extrabold ${
                          agg.aComprar > 0
                            ? 'text-indigo-700 dark:text-indigo-300'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      >
                        {agg.aComprar}
                      </span>
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                      {agg.hasPricing
                        ? formatCurrency(agg.subtotalCusto)
                        : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grand Total Bar */}
      <div className="print-card flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 px-5 py-4 text-white dark:border dark:border-amber-500/30 dark:bg-slate-950">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Global da Encomenda
          </p>
          <p className="text-sm font-bold text-white">{profile.nome}</p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="text-right">
            <p className="text-[11px] text-slate-400">Caixas</p>
            <p className="font-mono-num text-xl font-extrabold text-rose-300">
              {kpis.totalCaixasAComprar}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-400">Tampas</p>
            <p className="font-mono-num text-xl font-extrabold text-amber-300">
              {kpis.totalTampasAComprar}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-400">Pistolas</p>
            <p className="font-mono-num text-xl font-extrabold text-indigo-300">
              {kpis.totalPistolasAComprar}
            </p>
          </div>
          <div className="border-l border-slate-700 pl-6 text-right">
            <p className="text-[11px] text-slate-400">Custo Estimado</p>
            <p className="font-mono-num text-2xl font-extrabold text-white">
              {formatCurrency(kpis.custoEstimadoTotal)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

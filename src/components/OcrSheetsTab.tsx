import React, { useState } from 'react';
import { CalendarPlus, FileSpreadsheet, Trash2 } from 'lucide-react';
import {
  OcrProductDayValue,
  OcrSheetDay,
  ProductConfig,
  SourceTable,
} from '../types';

interface OcrSheetsTabProps {
  sheets: OcrSheetDay[];
  products: ProductConfig[];
  onAddSheet: (dataLabel: string, vendas: number) => void;
  onUpdateSheetMeta: (
    sheetId: string,
    patch: Partial<Pick<OcrSheetDay, 'dataLabel' | 'vendas'>>
  ) => void;
  onUpdateSheetValue: (
    sheetId: string,
    productId: string,
    patch: Partial<OcrProductDayValue>
  ) => void;
  onDeleteSheet: (sheetId: string) => void;
}

const SECTION_META: Array<{
  table: SourceTable;
  title: string;
  subtitle: string;
}> = [
  {
    table: 'tabela1_ambientacao',
    title: 'Tabela 1 — Ambientação (Linha Ambientação)',
    subtitle:
      'Valores extraídos: pico de 2 vagas consecutivas (default) e maior vaga isolada.',
  },
  {
    table: 'tabela2_preparacao',
    title: 'Tabela 2 — Preparação (Maior Turno)',
    subtitle:
      'Ignora a linha Consumo e coluna Dia. Usa apenas o valor mais alto da linha Preparação.',
  },
  {
    table: 'tabela3_abastecimento',
    title: 'Tabela 3 — Abastecimento 24h (Maior Turno)',
    subtitle: 'Usa o máximo entre 1º turno, 2º turno e 3º turno.',
  },
];

export const OcrSheetsTab: React.FC<OcrSheetsTabProps> = ({
  sheets,
  products,
  onAddSheet,
  onUpdateSheetMeta,
  onUpdateSheetValue,
  onDeleteSheet,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [newSales, setNewSales] = useState('21000');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    onAddSheet(newLabel.trim(), Math.max(0, Number(newSales) || 0));
    setNewLabel('');
  };

  return (
    <div className="space-y-5">
      {/* Add New Day Sheet Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-amber-500" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Folhas Base Carregadas ({sheets.length} dia(s))
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Qualquer correção aqui recalcula instantaneamente a Regressão
                Linear em toda a aplicação.
              </p>
            </div>
          </div>

          <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Data (ex: 20/12)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="w-32 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              min={0}
              step={100}
              placeholder="Vendas €"
              value={newSales}
              onChange={(e) => setNewSales(e.target.value)}
              className="font-mono-num w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={!newLabel.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Adicionar Folha
            </button>
          </form>
        </div>

        {/* Sheet Header Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sheets.map((sheet) => (
            <div
              key={sheet.id}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70"
            >
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Dia
                  </span>
                  <input
                    type="text"
                    value={sheet.dataLabel}
                    onChange={(e) =>
                      onUpdateSheetMeta(sheet.id, { dataLabel: e.target.value })
                    }
                    className="w-24 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-bold text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Vendas
                  </span>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={sheet.vendas}
                      onChange={(e) =>
                        onUpdateSheetMeta(sheet.id, {
                          vendas: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="font-mono-num w-28 rounded-md border border-amber-300 bg-white py-0.5 pl-2 pr-5 text-xs font-bold text-slate-900 dark:border-amber-500/40 dark:bg-slate-900 dark:text-white"
                    />
                    <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
                      €
                    </span>
                  </div>
                </div>
              </div>
              {sheets.length > 1 && (
                <button
                  type="button"
                  title="Remover folha"
                  onClick={() => onDeleteSheet(sheet.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Editable Matrices per Source Table */}
      {SECTION_META.map((sec) => {
        const list = products.filter((p) => p.sourceTable === sec.table);
        const isTab1 = sec.table === 'tabela1_ambientacao';

        return (
          <div
            key={sec.table}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {sec.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {sec.subtitle}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                    <th className="px-4 py-2.5">Produto</th>
                    <th className="px-2.5 py-2.5">Unidade</th>
                    {sheets.map((s) => (
                      <th
                        key={s.id}
                        colSpan={isTab1 ? 2 : 1}
                        className="border-l border-slate-200 px-3 py-2.5 text-center dark:border-slate-700"
                      >
                        <div>{s.dataLabel}</div>
                        <div className="font-mono-num text-[10px] font-medium text-amber-600 dark:text-amber-400">
                          {s.vendas.toLocaleString('pt-PT')} €
                        </div>
                      </th>
                    ))}
                  </tr>
                  {isTab1 && (
                    <tr className="border-b border-slate-200 bg-slate-50/50 text-[10px] font-semibold text-slate-400 dark:border-slate-800 dark:bg-slate-800/40">
                      <th colSpan={2} />
                      {sheets.map((s) => (
                        <React.Fragment key={s.id}>
                          <th className="border-l border-slate-200 px-2 py-1 text-center dark:border-slate-700">
                            2 Vagas
                          </th>
                          <th className="px-2 py-1 text-center">1 Vaga</th>
                        </React.Fragment>
                      ))}
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {list.map((p) => (
                    <tr
                      key={p.id}
                      className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                        !p.ativo ? 'opacity-60' : ''
                      }`}
                    >
                      <td className="px-4 py-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {p.nome}
                        </span>
                        {!p.ativo && (
                          <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800">
                            Ignorado
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-xs text-slate-500 dark:text-slate-400">
                        {p.unidade}
                      </td>

                      {sheets.map((s) => {
                        const entry = s.values[p.id] || {};
                        if (isTab1) {
                          return (
                            <React.Fragment key={s.id}>
                              <td className="border-l border-slate-100 px-2 py-1.5 text-center dark:border-slate-800">
                                <input
                                  type="number"
                                  step="any"
                                  min={0}
                                  value={entry.pico2Vagas ?? ''}
                                  onChange={(e) =>
                                    onUpdateSheetValue(s.id, p.id, {
                                      pico2Vagas:
                                        e.target.value === ''
                                          ? undefined
                                          : Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="font-mono-num w-16 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-right text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <input
                                  type="number"
                                  step="any"
                                  min={0}
                                  value={entry.pico1Vaga ?? ''}
                                  onChange={(e) =>
                                    onUpdateSheetValue(s.id, p.id, {
                                      pico1Vaga:
                                        e.target.value === ''
                                          ? undefined
                                          : Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="font-mono-num w-16 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-right text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                />
                              </td>
                            </React.Fragment>
                          );
                        }

                        return (
                          <td
                            key={s.id}
                            className="border-l border-slate-100 px-2 py-1.5 text-center dark:border-slate-800"
                          >
                            <input
                              type="number"
                              step="any"
                              min={0}
                              value={entry.maiorTurno ?? ''}
                              onChange={(e) =>
                                onUpdateSheetValue(s.id, p.id, {
                                  maiorTurno:
                                    e.target.value === ''
                                      ? undefined
                                      : Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="font-mono-num w-20 rounded-md border border-slate-200 bg-white px-2 py-1 text-right text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
};

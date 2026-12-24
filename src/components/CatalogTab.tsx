import React, { useMemo, useState } from 'react';
import { Box, Crosshair, Plus, Trash2 } from 'lucide-react';
import { ContainerModel, GunModel, ProductConfig } from '../types';

interface CatalogTabProps {
  containers: ContainerModel[];
  guns: GunModel[];
  products: ProductConfig[];
  onAddContainer: (item: Omit<ContainerModel, 'id'>) => void;
  onUpdateContainer: (
    id: string,
    patch: Partial<Omit<ContainerModel, 'id'>>
  ) => void;
  onDeleteContainer: (id: string) => void;
  onAddGun: (item: Omit<GunModel, 'id'>) => void;
  onUpdateGun: (id: string, patch: Partial<Omit<GunModel, 'id'>>) => void;
  onDeleteGun: (id: string) => void;
}

export const CatalogTab: React.FC<CatalogTabProps> = ({
  containers,
  guns,
  products,
  onAddContainer,
  onUpdateContainer,
  onDeleteContainer,
  onAddGun,
  onUpdateGun,
  onDeleteGun,
}) => {
  const [newContainerName, setNewContainerName] = useState('');
  const [newGunName, setNewGunName] = useState('');

  const productsByContainer = useMemo(() => {
    const map: Record<string, ProductConfig[]> = {};
    for (const p of products) {
      if (p.ativo && p.category === 'recipiente') {
        if (!map[p.containerId]) map[p.containerId] = [];
        map[p.containerId].push(p);
      }
    }
    return map;
  }, [products]);

  const productsByGun = useMemo(() => {
    const map: Record<string, ProductConfig[]> = {};
    for (const p of products) {
      if (p.ativo && p.category === 'pistola') {
        if (!map[p.gunId]) map[p.gunId] = [];
        map[p.gunId].push(p);
      }
    }
    return map;
  }, [products]);

  const parseOptionalPrice = (raw: string): number | null => {
    if (raw.trim() === '') return null;
    const n = Number(raw);
    return Number.isNaN(n) ? null : Math.max(0, n);
  };

  const handleCreateContainer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContainerName.trim()) return;
    onAddContainer({
      nome: newContainerName.trim(),
      usaTampa: true,
      fixosLinha: 0,
      stockCaixas: 0,
      stockTampas: 0,
      precoUnitCaixa: null,
      precoUnitTampa: null,
    });
    setNewContainerName('');
  };

  const handleCreateGun = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGunName.trim()) return;
    onAddGun({
      nome: newGunName.trim(),
      stockAtual: 0,
      precoUnit: null,
    });
    setNewGunName('');
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Containers */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Box className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Modelos de Recipientes & Stock Atual ({containers.length})
            </h2>
          </div>

          <form onSubmit={handleCreateContainer} className="flex gap-2">
            <input
              type="text"
              placeholder="Novo modelo..."
              value={newContainerName}
              onChange={(e) => setNewContainerName(e.target.value)}
              className="w-40 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={!newContainerName.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-4 py-2.5">Modelo</th>
                <th className="px-3 py-2.5 text-center">Usa Tampa?</th>
                <th className="bg-amber-50/70 px-3 py-2.5 text-right text-amber-900 dark:bg-amber-500/10 dark:text-amber-300">
                  Fixos na Linha
                </th>
                <th className="px-3 py-2.5 text-right">Stock Caixas</th>
                <th className="px-3 py-2.5 text-right">Stock Tampas</th>
                <th className="px-3 py-2.5 text-right">Preço Caixa (€)</th>
                <th className="px-3 py-2.5 text-right">Preço Tampa (€)</th>
                <th className="px-4 py-2.5">Produtos Associados</th>
                <th className="px-3 py-2.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {containers.map((c) => {
                const linked = productsByContainer[c.id] || [];
                return (
                  <tr
                    key={c.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        value={c.nome}
                        onChange={(e) =>
                          onUpdateContainer(c.id, { nome: e.target.value })
                        }
                        className="w-full min-w-[130px] rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm font-bold text-slate-900 hover:border-slate-200 focus:border-amber-400 focus:bg-white focus:outline-none dark:text-white dark:hover:border-slate-700 dark:focus:bg-slate-800"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={c.usaTampa}
                        onClick={() =>
                          onUpdateContainer(c.id, { usaTampa: !c.usaTampa })
                        }
                        className={`relative inline-flex h-5 w-10 items-center rounded-full transition ${
                          c.usaTampa
                            ? 'bg-amber-500'
                            : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                            c.usaTampa ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="bg-amber-50/40 px-3 py-2.5 text-right dark:bg-amber-500/5">
                      <input
                        type="number"
                        aria-label={`Fixos na linha para ${c.nome}`}
                        min={0}
                        value={c.fixosLinha ?? 0}
                        onChange={(e) =>
                          onUpdateContainer(c.id, {
                            fixosLinha: Math.max(
                              0,
                              Math.floor(Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="font-mono-num w-18 rounded-lg border border-amber-300/80 bg-white px-2 py-1 text-right text-sm font-bold text-amber-950 focus:border-amber-500 focus:outline-none dark:border-amber-500/40 dark:bg-slate-800 dark:text-amber-200"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={c.stockCaixas}
                        onChange={(e) =>
                          onUpdateContainer(c.id, {
                            stockCaixas: Math.max(
                              0,
                              Math.floor(Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="font-mono-num w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {c.usaTampa ? (
                        <input
                          type="number"
                          min={0}
                          value={c.stockTampas}
                          onChange={(e) =>
                            onUpdateContainer(c.id, {
                              stockTampas: Math.max(
                                0,
                                Math.floor(Number(e.target.value) || 0)
                              ),
                            })
                          }
                          className="font-mono-num w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      ) : (
                        <span className="text-xs text-slate-400">N/A</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        step="0.05"
                        placeholder="—"
                        value={c.precoUnitCaixa ?? ''}
                        onChange={(e) =>
                          onUpdateContainer(c.id, {
                            precoUnitCaixa: parseOptionalPrice(e.target.value),
                          })
                        }
                        className="font-mono-num w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {c.usaTampa ? (
                        <input
                          type="number"
                          min={0}
                          step="0.05"
                          placeholder="—"
                          value={c.precoUnitTampa ?? ''}
                          onChange={(e) =>
                            onUpdateContainer(c.id, {
                              precoUnitTampa: parseOptionalPrice(
                                e.target.value
                              ),
                            })
                          }
                          className="font-mono-num w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {linked.length === 0 ? (
                        <span className="text-xs italic text-slate-400">
                          Sem produtos ativos
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {linked.map((p) => (
                            <span
                              key={p.id}
                              className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {p.nome}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={containers.length <= 1}
                        onClick={() => onDeleteContainer(c.id)}
                        title="Apagar modelo"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 dark:hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: Sauce Guns */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Crosshair className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Modelos de Pistolas de Molho & Stock Atual ({guns.length})
            </h2>
          </div>

          <form onSubmit={handleCreateGun} className="flex gap-2">
            <input
              type="text"
              placeholder="Nova pistola..."
              value={newGunName}
              onChange={(e) => setNewGunName(e.target.value)}
              className="w-40 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={!newGunName.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-4 py-2.5">Modelo de Pistola</th>
                <th className="px-3 py-2.5 text-right">Stock Atual</th>
                <th className="px-3 py-2.5 text-right">Preço Unit. (€)</th>
                <th className="px-4 py-2.5">Molhos Associados</th>
                <th className="px-3 py-2.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {guns.map((g) => {
                const linked = productsByGun[g.id] || [];
                return (
                  <tr
                    key={g.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        value={g.nome}
                        onChange={(e) =>
                          onUpdateGun(g.id, { nome: e.target.value })
                        }
                        className="w-full min-w-[160px] rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-400 focus:bg-white focus:outline-none dark:text-white dark:hover:border-slate-700 dark:focus:bg-slate-800"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={g.stockAtual}
                        onChange={(e) =>
                          onUpdateGun(g.id, {
                            stockAtual: Math.max(
                              0,
                              Math.floor(Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="font-mono-num w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        step="0.05"
                        placeholder="—"
                        value={g.precoUnit ?? ''}
                        onChange={(e) =>
                          onUpdateGun(g.id, {
                            precoUnit: parseOptionalPrice(e.target.value),
                          })
                        }
                        className="font-mono-num w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      {linked.length === 0 ? (
                        <span className="text-xs italic text-slate-400">
                          Sem molhos associados
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {linked.map((p) => (
                            <span
                              key={p.id}
                              className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200"
                            >
                              {p.nome}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={guns.length <= 1}
                        onClick={() => onDeleteGun(g.id)}
                        title="Apagar modelo de pistola"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 dark:hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

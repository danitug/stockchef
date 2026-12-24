import React, { useMemo, useState } from 'react';
import {
  Crosshair,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ContainerModel,
  GlobalParams,
  GunModel,
  ProductCategory,
  ProductConfig,
  ProductProjection,
  SourceTable,
} from '../types';
import { CONTAINER_IDS } from '../data/ocrSeedData';
import { formatNumber } from '../utils/calculations';

interface PlanningTabProps {
  products: ProductConfig[];
  containers: ContainerModel[];
  guns: GunModel[];
  params: GlobalParams;
  projections: Record<string, ProductProjection>;
  onUpdateProduct: (id: string, patch: Partial<Omit<ProductConfig, 'id'>>) => void;
  onAddProduct: (item: Omit<ProductConfig, 'id'>) => void;
  onDeleteProduct: (id: string) => void;
}

export const PlanningTab: React.FC<PlanningTabProps> = ({
  products,
  containers,
  guns,
  params,
  projections,
  onUpdateProduct,
  onAddProduct,
  onDeleteProduct,
}) => {
  const [search, setSearch] = useState('');
  const [showIgnored, setShowIgnored] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newUnidade, setNewUnidade] = useState('Saco');
  const [newCategory, setNewCategory] = useState<ProductCategory>('recipiente');
  const [newSource, setNewSource] = useState<SourceTable>('tabela2_preparacao');
  const [newContainerId, setNewContainerId] = useState(
    containers[0]?.id ?? ''
  );
  const [newCap, setNewCap] = useState('1');
  const [newGunId, setNewGunId] = useState(guns[0]?.id ?? '');
  const [newPostos, setNewPostos] = useState('2');
  const [newReserva, setNewReserva] = useState('1');
  const [newCapArca, setNewCapArca] = useState('20');

  const matchesSearch = (p: ProductConfig) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nome.toLowerCase().includes(q) || p.unidade.toLowerCase().includes(q)
    );
  };

  const activeContainers = useMemo(
    () =>
      products.filter(
        (p) => p.ativo && p.category === 'recipiente' && matchesSearch(p)
      ),
    [products, search]
  );

  const activeGuns = useMemo(
    () =>
      products.filter(
        (p) => p.ativo && p.category === 'pistola' && matchesSearch(p)
      ),
    [products, search]
  );

  const ignoredProducts = useMemo(
    () => products.filter((p) => !p.ativo && matchesSearch(p)),
    [products, search]
  );

  const totalIgnoredCount = useMemo(
    () => products.filter((p) => !p.ativo).length,
    [products]
  );

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddProduct({
      nome: newName.trim(),
      unidade: newUnidade.trim() || 'Unid',
      sourceTable: newSource,
      category: newCategory,
      ativo: true,
      vagaMode: '2_vagas',
      containerId: newContainerId || containers[0]?.id || '',
      capacidadePorRecipiente: Math.max(0.01, Number(newCap) || 1),
      bufferOverride: null,
      gunId: newGunId || guns[0]?.id || '',
      postosAtivosLinha: Math.max(0, Math.floor(Number(newPostos) || 0)),
      reservaTrocaLavagem: Math.max(0, Math.floor(Number(newReserva) || 0)),
      capacidadeArca: Math.max(0.1, Number(newCapArca) || 20),
      sacosPorCaixa: 1,
    });
    setNewName('');
    setModalOpen(false);
  };

  const renderRuleBadge = (p: ProductConfig) => {
    if (p.sourceTable === 'tabela1_ambientacao') {
      return (
        <button
          type="button"
          title="Alternar entre pico de 2 vagas consecutivas ou 1 vaga isolada"
          onClick={() =>
            onUpdateProduct(p.id, {
              vagaMode: p.vagaMode === '2_vagas' ? '1_vaga' : '2_vagas',
            })
          }
          className="inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 ring-1 ring-amber-300/70 transition hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40"
        >
          {p.vagaMode === '2_vagas' ? '2 Vagas ⇄' : '1 Vaga ⇄'}
        </button>
      );
    }
    return (
      <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        Maior Turno
      </span>
    );
  };

  const setAlfaceL6Mode = (p: ProductConfig, mode: 'A' | 'B') => {
    if (mode === 'A') {
      onUpdateProduct(p.id, {
        containerId: CONTAINER_IDS.MEDIO_FUNDO,
        capacidadePorRecipiente: 1,
      });
    } else {
      onUpdateProduct(p.id, {
        containerId: CONTAINER_IDS.MEDIO,
        capacidadePorRecipiente: 0.5,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Pesquisar produto ou molho..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowIgnored((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
              showIgnored
                ? 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {showIgnored ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
            <span>Mostrar Ignorados ({totalIgnoredCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xs transition hover:bg-amber-400 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            Adicionar Produto
          </button>
        </div>
      </div>

      {/* Section A: Recipientes */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            A) Recipientes Ativos ({activeContainers.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Projeção para{' '}
            <strong className="font-mono-num text-slate-800 dark:text-slate-200">
              {params.vPico.toLocaleString('pt-PT')} €
            </strong>{' '}
            · Buffer Copa global: <strong>{params.bufferCopa}%</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-4 py-2.5">Produto & Regra</th>
                <th className="px-3 py-2.5">Modelo de Recipiente</th>
                <th className="px-3 py-2.5 text-right">Cap. / Recip.</th>
                <th className="px-3 py-2.5 text-center">Máx. Uso</th>
                <th className="px-3 py-2.5 text-center">Buffer</th>
                <th className="bg-amber-50/70 px-3 py-2.5 text-right text-amber-900 dark:bg-amber-500/10 dark:text-amber-300">
                  Pico Projetado
                </th>
                <th className="bg-amber-50/70 px-3 py-2.5 text-right text-amber-900 dark:bg-amber-500/10 dark:text-amber-300">
                  Operac.
                </th>
                <th className="bg-amber-100/70 px-3 py-2.5 text-right text-amber-950 dark:bg-amber-500/20 dark:text-amber-200">
                  Total c/ Buffer
                </th>
                <th className="px-3 py-2.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeContainers.map((p) => {
                const proj = projections[p.id];
                const isAlfaceL6 = p.id === 'alface-l6';
                const isModeA =
                  p.containerId === CONTAINER_IDS.MEDIO_FUNDO &&
                  Math.abs(p.capacidadePorRecipiente - 1) < 0.01;
                const isModeB =
                  p.containerId === CONTAINER_IDS.MEDIO &&
                  Math.abs(p.capacidadePorRecipiente - 0.5) < 0.01;

                return (
                  <tr
                    key={p.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {p.nome}
                        </span>
                        {renderRuleBadge(p)}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Unidade: {p.unidade}</span>
                        {p.id === 'alface-apollo' && (
                          <span className="text-amber-700 dark:text-amber-400">
                            (3 Médios Rasos por saco)
                          </span>
                        )}
                        {p.id === 'shakes-cebola' && (
                          <span className="text-amber-700 dark:text-amber-400">
                            (2 sacos = 12 shakes)
                          </span>
                        )}
                        {isAlfaceL6 && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setAlfaceL6Mode(p, 'A')}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                                isModeA
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-slate-100 text-slate-600 hover:bg-amber-100 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              Médio Fundo (1)
                            </button>
                            <button
                              type="button"
                              onClick={() => setAlfaceL6Mode(p, 'B')}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                                isModeB
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-slate-100 text-slate-600 hover:bg-amber-100 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              2x Médio (0,5)
                            </button>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <select
                        aria-label={`Recipiente para ${p.nome}`}
                        value={p.containerId}
                        onChange={(e) =>
                          onUpdateProduct(p.id, { containerId: e.target.value })
                        }
                        className="w-full min-w-[140px] rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {containers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nome}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-3 py-3 text-right">
                      <input
                        type="number"
                        aria-label={`Capacidade por recipiente de ${p.nome}`}
                        min={0.01}
                        step="any"
                        value={Number(p.capacidadePorRecipiente.toFixed(4))}
                        onChange={(e) =>
                          onUpdateProduct(p.id, {
                            capacidadePorRecipiente: Math.max(
                              0.01,
                              Number(e.target.value) || 0.01
                            ),
                          })
                        }
                        className="font-mono-num w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs font-semibold text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </td>

                    <td className="px-3 py-3 text-center">
                      {p.maxOperacional !== null &&
                      p.maxOperacional !== undefined ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            aria-label={`Limite máximo de uso para ${p.nome}`}
                            min={1}
                            step={1}
                            value={p.maxOperacional}
                            onChange={(e) =>
                              onUpdateProduct(p.id, {
                                maxOperacional: Math.max(
                                  1,
                                  Math.floor(Number(e.target.value) || 1)
                                ),
                              })
                            }
                            className="font-mono-num w-14 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-1 text-right text-xs font-bold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200"
                          />
                          <button
                            type="button"
                            title="Remover limite máximo"
                            onClick={() =>
                              onUpdateProduct(p.id, { maxOperacional: null })
                            }
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          title="Definir limite máximo de recipientes em uso"
                          onClick={() =>
                            onUpdateProduct(p.id, {
                              maxOperacional: Math.max(
                                1,
                                proj?.nOperacional || 10
                              ),
                            })
                          }
                          className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-amber-50 hover:text-amber-800 dark:bg-slate-800 dark:text-slate-400"
                        >
                          Sem lim.
                        </button>
                      )}
                    </td>

                    <td className="px-3 py-3 text-center">
                      {p.bufferOverride !== null ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={200}
                            step={5}
                            value={p.bufferOverride}
                            onChange={(e) =>
                              onUpdateProduct(p.id, {
                                bufferOverride: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="font-mono-num w-14 rounded-md border border-indigo-300 bg-indigo-50 px-1.5 py-1 text-right text-xs font-bold text-indigo-900 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                          />
                          <button
                            type="button"
                            title="Voltar ao Buffer Global"
                            onClick={() =>
                              onUpdateProduct(p.id, { bufferOverride: null })
                            }
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProduct(p.id, {
                              bufferOverride: params.bufferCopa,
                            })
                          }
                          className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          Global ({params.bufferCopa}%)
                        </button>
                      )}
                    </td>

                    <td className="bg-amber-50/40 px-3 py-3 text-right dark:bg-amber-500/5">
                      <span className="font-mono-num text-xs font-bold text-slate-900 dark:text-white">
                        {formatNumber(proj?.qPicoProjetada ?? 0, 2)}
                      </span>
                      <span className="ml-1 text-[11px] text-slate-400">
                        {p.unidade}
                      </span>
                    </td>

                    <td className="bg-amber-50/40 px-3 py-3 text-right dark:bg-amber-500/5">
                      <span className="font-mono-num text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {proj?.nOperacional ?? 0}
                      </span>
                      {proj?.isCapped && (
                        <span className="ml-1 rounded bg-amber-200/80 px-1 py-0.5 text-[9px] font-bold uppercase text-amber-900 dark:bg-amber-500/30 dark:text-amber-200">
                          Máx
                        </span>
                      )}
                    </td>

                    <td className="bg-amber-100/40 px-3 py-3 text-right dark:bg-amber-500/15">
                      <span className="font-mono-num inline-flex min-w-[2.25rem] justify-center rounded-lg bg-amber-500/20 px-2 py-0.5 text-sm font-extrabold text-amber-950 dark:text-amber-200">
                        {proj?.nTotalRecipientes ?? 0}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          title="Mover para Ignorados"
                          onClick={() => onUpdateProduct(p.id, { ativo: false })}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Apagar produto"
                          onClick={() => onDeleteProduct(p.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section B: Pistolas de Molho */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Crosshair className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              B) Pistolas de Molho — Tabela 3 ({activeGuns.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Total = Postos ativos na linha + Reserva de troca/lavagem
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-4 py-2.5">Molho</th>
                <th className="px-3 py-2.5">Modelo de Pistola</th>
                <th className="px-3 py-2.5 text-center">Postos Linha</th>
                <th className="px-3 py-2.5 text-center">Reserva</th>
                <th className="bg-indigo-50/70 px-3 py-2.5 text-right text-indigo-900 dark:bg-indigo-500/10 dark:text-indigo-300">
                  Carga Maior Turno
                </th>
                <th className="bg-indigo-100/70 px-3 py-2.5 text-right text-indigo-950 dark:bg-indigo-500/20 dark:text-indigo-200">
                  Total Pistolas
                </th>
                <th className="px-3 py-2.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeGuns.map((p) => {
                const proj = projections[p.id];
                return (
                  <tr
                    key={p.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {p.nome}
                        </span>
                        <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">
                          Pistola
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <select
                        aria-label={`Pistola para ${p.nome}`}
                        value={p.gunId}
                        onChange={(e) =>
                          onUpdateProduct(p.id, { gunId: e.target.value })
                        }
                        className="w-full min-w-[165px] rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {guns.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.nome}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-3 py-3 text-center">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={p.postosAtivosLinha}
                        onChange={(e) =>
                          onUpdateProduct(p.id, {
                            postosAtivosLinha: Math.max(
                              0,
                              Math.floor(Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="font-mono-num w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </td>

                    <td className="px-3 py-3 text-center">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={p.reservaTrocaLavagem}
                        onChange={(e) =>
                          onUpdateProduct(p.id, {
                            reservaTrocaLavagem: Math.max(
                              0,
                              Math.floor(Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="font-mono-num w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </td>

                    <td className="bg-indigo-50/40 px-3 py-3 text-right dark:bg-indigo-500/5">
                      <span className="font-mono-num text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {formatNumber(proj?.qPicoProjetada ?? 0, 1)}
                      </span>
                      <span className="ml-1 text-[11px] text-slate-400">
                        {p.unidade}(s)
                      </span>
                    </td>

                    <td className="bg-indigo-100/40 px-3 py-3 text-right dark:bg-indigo-500/15">
                      <span className="font-mono-num inline-flex min-w-[2.25rem] justify-center rounded-lg bg-indigo-500/20 px-2 py-0.5 text-sm font-extrabold text-indigo-950 dark:text-indigo-200">
                        {proj?.nTotalPistolas ?? 0}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        title="Mover para Ignorados"
                        onClick={() => onUpdateProduct(p.id, { ativo: false })}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ignored Products Drawer */}
      {showIgnored && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-900/60">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Produtos Ignorados por Defeito ({ignoredProducts.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Pode reativar qualquer item a qualquer momento como Recipiente,
            Pistola ou Congelado.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ignoredProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {p.nome}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {p.unidade} ·{' '}
                    {formatNumber(projections[p.id]?.qPicoProjetada ?? 0, 1)}{' '}
                    proj.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateProduct(p.id, { ativo: true })}
                  className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Ativar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Adicionar Novo Produto
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-3 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nome
                  </label>
                  <input
                    required
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex: Molho Especial, Jalapeños..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Categoria
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as ProductCategory)
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="recipiente">Recipiente</option>
                    <option value="pistola">Pistola de Molho</option>
                    <option value="congelado">Congelado / Arca</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Tabela de Origem
                  </label>
                  <select
                    value={newSource}
                    onChange={(e) =>
                      setNewSource(e.target.value as SourceTable)
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="tabela1_ambientacao">
                      Tab 1 — Ambientação
                    </option>
                    <option value="tabela2_preparacao">
                      Tab 2 — Preparação
                    </option>
                    <option value="tabela3_abastecimento">
                      Tab 3 — Abastecimento 24h
                    </option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Unidade
                  </label>
                  <input
                    type="text"
                    value={newUnidade}
                    onChange={(e) => setNewUnidade(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                {newCategory === 'recipiente' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Modelo de Recipiente
                      </label>
                      <select
                        value={newContainerId}
                        onChange={(e) => setNewContainerId(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        {containers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Cap. por Recipiente
                      </label>
                      <input
                        type="number"
                        step="any"
                        min={0.01}
                        value={newCap}
                        onChange={(e) => setNewCap(e.target.value)}
                        className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {newCategory === 'pistola' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Modelo de Pistola
                      </label>
                      <select
                        value={newGunId}
                        onChange={(e) => setNewGunId(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        {guns.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Postos
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={newPostos}
                          onChange={(e) => setNewPostos(e.target.value)}
                          className="font-mono-num w-full rounded-lg border border-slate-200 px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Reserva
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={newReserva}
                          onChange={(e) => setNewReserva(e.target.value)}
                          className="font-mono-num w-full rounded-lg border border-slate-200 px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {newCategory === 'congelado' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Capacidade da Arca (sacos)
                    </label>
                    <input
                      type="number"
                      min={1}
                      step="any"
                      value={newCapArca}
                      onChange={(e) => setNewCapArca(e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
                >
                  Adicionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

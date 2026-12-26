import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Copy,
  Plus,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  InterStoreRequestItem,
  InterStoreRequestType,
  InterStoreStatus,
  InterStoreUrgency,
  SalesLaborConfig,
} from '../../types';
import { getTodayDateKey } from '../../data/lvSeedData';
import { generateId } from '../../data/ocrSeedData';
import {
  INTER_STORE_MONEY_CHIPS,
  MCESCALA_EVENT_TAGS,
} from '../../data/operacoesSeedData';
import { formatCurrency } from '../../utils/calculations';

interface SalesInterStoreTabProps {
  salesConfig: SalesLaborConfig;
  interStore: InterStoreRequestItem[];
  currentStockChefVPico: number;
  stations: string[];
  activeManager: string;
  onUpdateSalesConfig: (next: SalesLaborConfig) => void;
  onApplySalesToStockChef: (vPicoEur: number) => void;
  onUpdateInterStore: (next: InterStoreRequestItem[]) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const STATUS_LABELS: Record<InterStoreStatus, { label: string; cls: string }> =
  {
    PENDING: {
      label: 'Pendente',
      cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    },
    APPROVED: {
      label: 'Aprovado',
      cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    },
    COMPLETED: {
      label: 'Concluído',
      cls: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
    },
    CANCELLED: {
      label: 'Cancelado',
      cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    },
  };

export const SalesInterStoreTab: React.FC<SalesInterStoreTabProps> = ({
  salesConfig,
  interStore,
  currentStockChefVPico,
  stations,
  activeManager,
  onUpdateSalesConfig,
  onApplySalesToStockChef,
  onUpdateInterStore,
  onToast,
}) => {
  // Inter-store form
  const [reqType, setReqType] = useState<InterStoreRequestType>('MONEY');
  const [partnerStore, setPartnerStore] = useState('');
  const [urgency, setUrgency] = useState<InterStoreUrgency>('NORMAL');
  const [timeWindow, setTimeWindow] = useState('12:00 - 15:00');
  const [moneyBreakdown, setMoneyBreakdown] = useState<Record<string, number>>(
    {}
  );
  const [manualAmountEur, setManualAmountEur] = useState('200');
  const [staffCount, setStaffCount] = useState('1');
  const [requiredStation, setRequiredStation] = useState(
    stations[0] || 'Cozinha'
  );
  const [notes, setNotes] = useState('');

  // Sales & SPMH calculations (McEscala engine)
  const metrics = useMemo(() => {
    const activeImpactPct = salesConfig.activeEventTags.reduce((sum, tag) => {
      const found = MCESCALA_EVENT_TAGS.find((e) => e.tag === tag);
      return sum + (found?.impactPct || 0);
    }, 0);

    const predictedSales = Math.max(
      0,
      Math.round(salesConfig.baseSalesEur * (1 + activeImpactPct / 100))
    );
    const hrs = Math.max(1, salesConfig.scheduledHours);
    const projectedSpmh = predictedSales / hrs;
    const laborCost = hrs * salesConfig.hourlyLaborCostEur;
    const laborPct =
      predictedSales > 0 ? (laborCost / predictedSales) * 100 : 0;
    const idealHours =
      salesConfig.targetSpmhEur > 0
        ? Math.round(predictedSales / salesConfig.targetSpmhEur)
        : hrs;
    const deltaHours = Math.round(hrs - idealHours);

    const status: 'green' | 'yellow' | 'red' =
      laborPct <= salesConfig.maxLaborPct &&
      projectedSpmh >= salesConfig.targetSpmhEur * 0.96
        ? 'green'
        : laborPct <= salesConfig.maxLaborPct + 2
          ? 'yellow'
          : 'red';

    return {
      activeImpactPct,
      predictedSales,
      projectedSpmh,
      laborCost,
      laborPct,
      idealHours,
      deltaHours,
      status,
    };
  }, [salesConfig]);

  const toggleEventTag = (tag: string) => {
    const exists = salesConfig.activeEventTags.includes(tag);
    onUpdateSalesConfig({
      ...salesConfig,
      activeEventTags: exists
        ? salesConfig.activeEventTags.filter((t) => t !== tag)
        : [...salesConfig.activeEventTags, tag],
    });
  };

  const breakdownSum = useMemo(() => {
    return INTER_STORE_MONEY_CHIPS.reduce(
      (sum, c) => sum + (moneyBreakdown[c.key] || 0) * c.unitEur,
      0
    );
  }, [moneyBreakdown]);

  const effectiveAmountEur =
    breakdownSum > 0 ? breakdownSum : Math.max(0, Number(manualAmountEur) || 0);

  const handleCreateInterStore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerStore.trim()) {
      onToast('error', 'Indica o nome do restaurante parceiro.');
      return;
    }

    const item: InterStoreRequestItem = {
      id: generateId('ist'),
      direction: 'SENT',
      partnerStoreName: partnerStore.trim(),
      requestType: reqType,
      urgency,
      status: 'PENDING',
      neededDate: getTodayDateKey(),
      timeWindow: timeWindow.trim() || 'Hoje',
      amountEur: reqType === 'MONEY' ? effectiveAmountEur : undefined,
      moneyBreakdown:
        reqType === 'MONEY' && breakdownSum > 0 ? moneyBreakdown : undefined,
      staffCount:
        reqType === 'STAFF'
          ? Math.max(1, Math.floor(Number(staffCount) || 1))
          : undefined,
      requiredStation: reqType === 'STAFF' ? requiredStation : undefined,
      createdBy: activeManager || 'Gerente',
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onUpdateInterStore([item, ...interStore]);
    setMoneyBreakdown({});
    setNotes('');
    onToast('success', `Pedido para ${item.partnerStoreName} registado!`);
  };

  const copyInterStoreWhatsApp = async (item: InterStoreRequestItem) => {
    const lines = [
      `🔄 *PEDIDO ENTRE RESTAURANTES → ${item.partnerStoreName.toUpperCase()}*`,
      `Urgência: ${item.urgency === 'URGENT' ? '🔴 Urgente' : item.urgency === 'NORMAL' ? '🔵 Normal' : '⚪ Baixa'}`,
      `Janela: ${item.neededDate} (${item.timeWindow})`,
    ];
    if (item.requestType === 'MONEY') {
      lines.push(`💶 *Trocos / Fundo*: ${formatCurrency(item.amountEur || 0)}`);
      if (item.moneyBreakdown) {
        const parts = INTER_STORE_MONEY_CHIPS.filter(
          (c) => (item.moneyBreakdown?.[c.key] || 0) > 0
        ).map((c) => `${item.moneyBreakdown?.[c.key]}× ${c.label}`);
        if (parts.length > 0) lines.push(`Detalhe: ${parts.join(', ')}`);
      }
    } else {
      lines.push(
        `👥 *Apoio Equipa*: ${item.staffCount || 1} colaborador(es) (${item.requiredStation || 'Geral'})`
      );
    }
    if (item.notes) lines.push(`Obs: _${item.notes}_`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onToast('success', 'Pedido copiado para enviar por WhatsApp!');
    } catch {
      onToast('error', 'Erro ao copiar para a área de transferência.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Section 1: McEscala Sales, Events & SPMH / Labor % */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <TrendingUp className="h-5 w-5 text-amber-500" />
              Previsão de Vendas, Eventos & Mão de Obra / SPMH (McEscala)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ajusta a venda base com eventos reais do dia, controla SPMH e % Mão de Obra e sincroniza direto com o StockChef.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onApplySalesToStockChef(metrics.predictedSales);
              onToast(
                'success',
                `StockChef atualizado para vendas de pico ${formatCurrency(metrics.predictedSales)}!`
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-xs transition hover:bg-amber-400"
          >
            <ArrowUpRight className="h-4 w-4" />
            Aplicar {metrics.predictedSales.toLocaleString('pt-PT')} € ao StockChef (atual:{' '}
            {currentStockChefVPico.toLocaleString('pt-PT')} €)
          </button>
        </div>

        {/* Event Tags Chips */}
        <div>
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Etiquetas de Evento do Dia (Impacto acumulado:{' '}
            {metrics.activeImpactPct >= 0 ? '+' : ''}
            {metrics.activeImpactPct}%)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {MCESCALA_EVENT_TAGS.map((ev) => {
              const active = salesConfig.activeEventTags.includes(ev.tag);
              return (
                <button
                  key={ev.tag}
                  type="button"
                  onClick={() => toggleEventTag(ev.tag)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span>{ev.label}</span>
                  <span className="font-mono-num text-[10px] opacity-80">
                    {ev.impactPct >= 0 ? `+${ev.impactPct}%` : `${ev.impactPct}%`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Venda Base (€)
            </label>
            <input
              type="number"
              step={250}
              min={0}
              value={salesConfig.baseSalesEur}
              onChange={(e) =>
                onUpdateSalesConfig({
                  ...salesConfig,
                  baseSalesEur: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Horas Escala Hoje (h)
            </label>
            <input
              type="number"
              step={5}
              min={1}
              value={salesConfig.scheduledHours}
              onChange={(e) =>
                onUpdateSalesConfig({
                  ...salesConfig,
                  scheduledHours: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Custo Médio Hora (€)
            </label>
            <input
              type="number"
              step={0.1}
              min={0}
              value={salesConfig.hourlyLaborCostEur}
              onChange={(e) =>
                onUpdateSalesConfig({
                  ...salesConfig,
                  hourlyLaborCostEur: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Alvo SPMH (€/h)
            </label>
            <input
              type="number"
              step={1}
              min={1}
              value={salesConfig.targetSpmhEur}
              onChange={(e) =>
                onUpdateSalesConfig({
                  ...salesConfig,
                  targetSpmhEur: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Máx. Mão de Obra (%)
            </label>
            <input
              type="number"
              step={0.5}
              min={1}
              value={salesConfig.maxLaborPct}
              onChange={(e) =>
                onUpdateSalesConfig({
                  ...salesConfig,
                  maxLaborPct: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {/* Output KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-500/30 dark:bg-amber-500/10">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Venda Prevista
            </div>
            <div className="font-mono-num mt-0.5 text-lg font-extrabold text-amber-950 dark:text-white">
              {formatCurrency(metrics.predictedSales)}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              SPMH Projetado
            </div>
            <div
              className={`font-mono-num mt-0.5 text-lg font-extrabold ${
                metrics.projectedSpmh >= salesConfig.targetSpmhEur
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {metrics.projectedSpmh.toFixed(1)} €
              <span className="ml-1 text-[10px] font-semibold text-slate-400">
                (alvo {salesConfig.targetSpmhEur}€)
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              % Mão de Obra
            </div>
            <div
              className={`font-mono-num mt-0.5 text-lg font-extrabold ${
                metrics.status === 'green'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : metrics.status === 'yellow'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {metrics.laborPct.toFixed(1)}%
              <span className="ml-1 text-[10px] font-semibold text-slate-400">
                ({formatCurrency(metrics.laborCost)})
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Horas Ideais p/ Alvo
            </div>
            <div className="font-mono-num mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
              {metrics.idealHours}h{' '}
              <span
                className={`text-xs font-bold ${
                  metrics.deltaHours > 6
                    ? 'text-rose-600 dark:text-rose-400'
                    : metrics.deltaHours < -6
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                ({metrics.deltaHours >= 0 ? '+' : ''}
                {metrics.deltaHours}h)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Pedidos Entre Restaurantes (McEscala InterStore) */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <ArrowLeftRight className="h-5 w-5 text-violet-500" />
            Pedidos Entre Restaurantes — Trocos & Pessoal (McEscala)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gere empréstimos de rolos/notas de troco ou cedência temporária de colaboradores entre lojas próximas.
          </p>
        </div>

        <form onSubmit={handleCreateInterStore} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Tipo de Pedido
              </label>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setReqType('MONEY')}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold ${
                    reqType === 'MONEY'
                      ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Banknote className="h-3.5 w-3.5" />
                  Trocos
                </button>
                <button
                  type="button"
                  onClick={() => setReqType('STAFF')}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold ${
                    reqType === 'STAFF'
                      ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Pessoal
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Loja Parceira *
              </label>
              <input
                type="text"
                required
                value={partnerStore}
                onChange={(e) => setPartnerStore(e.target.value)}
                placeholder="Ex: McDonald's NorteShopping"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Janela Horária
              </label>
              <input
                type="text"
                value={timeWindow}
                onChange={(e) => setTimeWindow(e.target.value)}
                placeholder="12:00 - 15:00"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Urgência
              </label>
              <select
                value={urgency}
                onChange={(e) =>
                  setUrgency(e.target.value as InterStoreUrgency)
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgente</option>
                <option value="LOW">Baixa</option>
              </select>
            </div>
          </div>

          {reqType === 'MONEY' ? (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  Clica nos rolos/maços pretendidos (Total:{' '}
                  <strong className="font-mono-num">
                    {formatCurrency(effectiveAmountEur)}
                  </strong>
                  )
                </span>
                {breakdownSum === 0 && (
                  <input
                    type="number"
                    min={0}
                    value={manualAmountEur}
                    onChange={(e) => setManualAmountEur(e.target.value)}
                    className="font-mono-num w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                    placeholder="Valor €"
                  />
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {INTER_STORE_MONEY_CHIPS.map((c) => {
                  const qty = moneyBreakdown[c.key] || 0;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() =>
                        setMoneyBreakdown((prev) => ({
                          ...prev,
                          [c.key]: (prev[c.key] || 0) + 1,
                        }))
                      }
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setMoneyBreakdown((prev) => ({
                          ...prev,
                          [c.key]: Math.max(0, (prev[c.key] || 0) - 1),
                        }));
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                        qty > 0
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                      }`}
                    >
                      <span>{c.label}</span>
                      {qty > 0 && (
                        <span className="rounded-full bg-black/25 px-1.5 text-[10px]">
                          ×{qty}
                        </span>
                      )}
                    </button>
                  );
                })}
                {breakdownSum > 0 && (
                  <button
                    type="button"
                    onClick={() => setMoneyBreakdown({})}
                    className="rounded-full px-2.5 py-1 text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Limpar seleção
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Nº Colaboradores
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={staffCount}
                  onChange={(e) => setStaffCount(e.target.value)}
                  className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Posto Principal
                </label>
                <select
                  value={requiredStation}
                  onChange={(e) => setRequiredStation(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {stations.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Nota adicional (ex: quem vai buscar o troco / horário de saída)..."
              className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              Registar Pedido
            </button>
          </div>
        </form>

        {interStore.length > 0 && (
          <div className="space-y-2 pt-2">
            {interStore.map((item) => {
              const st = STATUS_LABELS[item.status];
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${st.cls}`}
                    >
                      {st.label}
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {item.partnerStoreName}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {item.requestType === 'MONEY'
                        ? `Trocos: ${formatCurrency(item.amountEur || 0)}`
                        : `Pessoal: ${item.staffCount}× (${item.requiredStation})`}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {item.neededDate} · {item.timeWindow}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copyInterStoreWhatsApp(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                    >
                      <Copy className="h-3 w-3" />
                      WhatsApp
                    </button>
                    {item.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateInterStore(
                            interStore.map((x) =>
                              x.id === item.id
                                ? { ...x, status: 'COMPLETED' }
                                : x
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        Concluir
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateInterStore(
                          interStore.filter((x) => x.id !== item.id)
                        )
                      }
                      className="rounded p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

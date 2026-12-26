import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Clock,
  Droplets,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import {
  FormacoesModuleState,
  LvModuleState,
  LvShiftPeriod,
  OperacoesModuleState,
} from '../../types';
import { getTodayDateKey } from '../../data/lvSeedData';
import { MaintenanceTab } from './MaintenanceTab';
import { SafeCountTab } from './SafeCountTab';
import { HaccpHandwashTab, getHandwashStatusMeta } from './HaccpHandwashTab';
import { TimeClockAbsenceTab } from './TimeClockAbsenceTab';
import { SalesInterStoreTab } from './SalesInterStoreTab';

export type OperacoesSubTab =
  | 'manutencao'
  | 'cofre'
  | 'haccp'
  | 'picagens'
  | 'vendas_lojas';

interface OperacoesModuleProps {
  operacoesState: OperacoesModuleState;
  lvState: LvModuleState;
  formacoesState: FormacoesModuleState;
  currentStockChefVPico: number;
  initialTab?: OperacoesSubTab;
  onUpdateOperacoes: (
    updater: (prev: OperacoesModuleState) => OperacoesModuleState
  ) => void;
  onUpdateFormacoes: (
    updater: (prev: FormacoesModuleState) => FormacoesModuleState
  ) => void;
  onAssignStaffToStation: (
    shift: LvShiftPeriod,
    stationId: string,
    staffId: string
  ) => void;
  onApplySalesToStockChef: (vPicoEur: number) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const OperacoesModule: React.FC<OperacoesModuleProps> = ({
  operacoesState,
  lvState,
  formacoesState,
  currentStockChefVPico,
  initialTab = 'manutencao',
  onUpdateOperacoes,
  onUpdateFormacoes,
  onAssignStaffToStation,
  onApplySalesToStockChef,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<OperacoesSubTab>(initialTab);
  const todayKey = getTodayDateKey();

  const openIssuesCount = useMemo(
    () =>
      operacoesState.manutencao.filter((i) => i.estado !== 'resolvido').length,
    [operacoesState.manutencao]
  );

  const hwMeta = useMemo(
    () =>
      getHandwashStatusMeta(
        operacoesState.handwashLogs,
        operacoesState.handwashIntervalMinutes,
        todayKey
      ),
    [
      operacoesState.handwashLogs,
      operacoesState.handwashIntervalMinutes,
      todayKey,
    ]
  );

  const onBreakCount = useMemo(
    () =>
      operacoesState.picagens.filter(
        (p) => p.workDate === todayKey && p.status === 'ON_BREAK'
      ).length,
    [operacoesState.picagens, todayKey]
  );

  const pendingInterStoreCount = useMemo(
    () =>
      operacoesState.interStore.filter((r) => r.status === 'PENDING').length,
    [operacoesState.interStore]
  );

  const tabs: Array<{
    key: OperacoesSubTab;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    danger?: boolean;
  }> = [
    {
      key: 'manutencao',
      label: 'Manutenção & Avarias',
      icon: <Wrench className="h-4 w-4" />,
      badge: openIssuesCount > 0 ? openIssuesCount : undefined,
      danger: openIssuesCount > 0,
    },
    {
      key: 'haccp',
      label: 'HACCP & Lavagem Mãos',
      icon: <Droplets className="h-4 w-4" />,
      badge: hwMeta.status === 'OVERDUE' ? 'Atraso!' : hwMeta.todayCount,
      danger: hwMeta.status === 'OVERDUE',
    },
    {
      key: 'cofre',
      label: 'Cofre',
      icon: <Banknote className="h-4 w-4" />,
      badge:
        operacoesState.cofre[0]?.status === 'ALERT' ? 'Alerta' : undefined,
      danger: operacoesState.cofre[0]?.status === 'ALERT',
    },
    {
      key: 'picagens',
      label: 'Picagens, Pausas & Faltas',
      icon: <Clock className="h-4 w-4" />,
      badge: onBreakCount > 0 ? `${onBreakCount} pausa` : undefined,
    },
    {
      key: 'vendas_lojas',
      label: 'Vendas/SPMH & Entre Lojas',
      icon: <TrendingUp className="h-4 w-4" />,
      badge: pendingInterStoreCount > 0 ? pendingInterStoreCount : undefined,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      {/* Sub-navigation */}
      <nav className="inline-flex max-w-full flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white/80 p-1.5 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                active
                  ? 'bg-slate-900 text-white shadow-sm dark:bg-amber-500 dark:text-slate-950'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    tab.danger
                      ? 'bg-rose-500 text-white'
                      : active
                        ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {activeTab === 'manutencao' && (
        <MaintenanceTab
          issues={operacoesState.manutencao}
          activeManager={lvState.gerenteAtivo}
          onUpdateIssues={(updater) =>
            onUpdateOperacoes((prev) => ({
              ...prev,
              manutencao: updater(prev.manutencao),
            }))
          }
          onToast={onToast}
        />
      )}

      {activeTab === 'cofre' && (
        <SafeCountTab
          expectedSafeEur={operacoesState.expectedSafeEur}
          counts={operacoesState.cofre}
          activeManager={lvState.gerenteAtivo}
          onUpdateSafe={(nextExpected, nextCounts) =>
            onUpdateOperacoes((prev) => ({
              ...prev,
              expectedSafeEur: nextExpected,
              cofre: nextCounts,
            }))
          }
          onToast={onToast}
        />
      )}

      {activeTab === 'haccp' && (
        <HaccpHandwashTab
          intervalMinutes={operacoesState.handwashIntervalMinutes}
          handwashLogs={operacoesState.handwashLogs}
          haccpLogs={operacoesState.haccpLogs}
          activeManager={lvState.gerenteAtivo}
          onUpdateHandwash={(nextInterval, nextLogs) =>
            onUpdateOperacoes((prev) => ({
              ...prev,
              handwashIntervalMinutes: nextInterval,
              handwashLogs: nextLogs,
            }))
          }
          onUpdateHaccp={(nextLogs) =>
            onUpdateOperacoes((prev) => ({
              ...prev,
              haccpLogs: nextLogs,
            }))
          }
          onToast={onToast}
        />
      )}

      {activeTab === 'picagens' && (
        <TimeClockAbsenceTab
          picagens={operacoesState.picagens}
          formacoesState={formacoesState}
          activeShift={lvState.turnoAtivo}
          onUpdatePicagens={(next) =>
            onUpdateOperacoes((prev) => ({ ...prev, picagens: next }))
          }
          onUpdateFormacoes={onUpdateFormacoes}
          onAssignStaffToStation={onAssignStaffToStation}
          onToast={onToast}
        />
      )}

      {activeTab === 'vendas_lojas' && (
        <SalesInterStoreTab
          salesConfig={operacoesState.previsaoVendas}
          interStore={operacoesState.interStore}
          currentStockChefVPico={currentStockChefVPico}
          stations={formacoesState.stations.map((s) => s.nome)}
          activeManager={lvState.gerenteAtivo}
          onUpdateSalesConfig={(next) =>
            onUpdateOperacoes((prev) => ({ ...prev, previsaoVendas: next }))
          }
          onApplySalesToStockChef={onApplySalesToStockChef}
          onUpdateInterStore={(next) =>
            onUpdateOperacoes((prev) => ({ ...prev, interStore: next }))
          }
          onToast={onToast}
        />
      )}
    </div>
  );
};

export default OperacoesModule;

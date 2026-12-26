import React, { useState } from 'react';
import {
  ClipboardList,
  FileSpreadsheet,
  Package,
  ShoppingCart,
  Snowflake,
} from 'lucide-react';
import {
  ContainerAggregation,
  ContainerModel,
  DashboardKPIs,
  GlobalParams,
  GunAggregation,
  GunModel,
  OcrProductDayValue,
  OcrSheetDay,
  ProductConfig,
  ProductProjection,
  StoreProfile,
} from '../types';
import { SimulationHeader } from './SimulationHeader';
import { PlanningTab } from './PlanningTab';
import { FreezersTab } from './FreezersTab';
import { CatalogTab } from './CatalogTab';
import { ShoppingListTab } from './ShoppingListTab';
import { OcrSheetsTab } from './OcrSheetsTab';

type TabKey = 'planning' | 'freezers' | 'catalog' | 'shopping' | 'ocr';

interface StockChefModuleProps {
  activeProfile: StoreProfile;
  projections: Record<string, ProductProjection>;
  containerAggs: ContainerAggregation[];
  gunAggs: GunAggregation[];
  kpis: DashboardKPIs;
  onUpdateParams: (patch: Partial<GlobalParams>) => void;
  onAddProduct: (item: Omit<ProductConfig, 'id'>) => ProductConfig;
  onUpdateProduct: (id: string, patch: Partial<Omit<ProductConfig, 'id'>>) => void;
  onDeleteProduct: (id: string) => void;
  onAddContainer: (item: Omit<ContainerModel, 'id'>) => ContainerModel;
  onUpdateContainer: (
    id: string,
    patch: Partial<Omit<ContainerModel, 'id'>>
  ) => void;
  onDeleteContainer: (id: string) => void;
  onAddGun: (item: Omit<GunModel, 'id'>) => GunModel;
  onUpdateGun: (id: string, patch: Partial<Omit<GunModel, 'id'>>) => void;
  onDeleteGun: (id: string) => void;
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

export const StockChefModule: React.FC<StockChefModuleProps> = ({
  activeProfile,
  projections,
  containerAggs,
  gunAggs,
  kpis,
  onUpdateParams,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAddContainer,
  onUpdateContainer,
  onDeleteContainer,
  onAddGun,
  onUpdateGun,
  onDeleteGun,
  onAddSheet,
  onUpdateSheetMeta,
  onUpdateSheetValue,
  onDeleteSheet,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('planning');

  const totalToBuyItems =
    kpis.totalCaixasAComprar +
    kpis.totalTampasAComprar +
    kpis.totalPistolasAComprar;

  const tabs: Array<{
    key: TabKey;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: string | number;
    badgeTone?: 'neutral' | 'danger' | 'ok';
  }> = [
    {
      key: 'planning',
      label: 'Recipientes & Pistolas',
      shortLabel: 'Planeamento',
      icon: <ClipboardList className="h-4 w-4" />,
      badge: activeProfile.products.filter(
        (p) => p.ativo && (p.category === 'recipiente' || p.category === 'pistola')
      ).length,
      badgeTone: 'neutral',
    },
    {
      key: 'freezers',
      label: 'Congelados & Arcas',
      shortLabel: 'Arcas',
      icon: <Snowflake className="h-4 w-4" />,
      badge: kpis.alertasArca > 0 ? `${kpis.alertasArca} alerta` : 'OK',
      badgeTone: kpis.alertasArca > 0 ? 'danger' : 'ok',
    },
    {
      key: 'catalog',
      label: 'Catálogo & Stock Atual',
      shortLabel: 'Stock',
      icon: <Package className="h-4 w-4" />,
      badge: activeProfile.containers.length + activeProfile.guns.length,
      badgeTone: 'neutral',
    },
    {
      key: 'shopping',
      label: 'Lista de Compras',
      shortLabel: 'Compras',
      icon: <ShoppingCart className="h-4 w-4" />,
      badge: totalToBuyItems > 0 ? `${totalToBuyItems}` : 'OK',
      badgeTone: totalToBuyItems > 0 ? 'danger' : 'ok',
    },
    {
      key: 'ocr',
      label: 'Folhas Base (Dados OCR)',
      shortLabel: 'Dados OCR',
      icon: <FileSpreadsheet className="h-4 w-4" />,
      badge: `${activeProfile.sheets.length} dias`,
      badgeTone: 'neutral',
    },
  ];

  const getBadgeClass = (isActive: boolean, tone?: string) => {
    if (tone === 'danger') {
      return isActive
        ? 'bg-rose-500 text-white'
        : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300';
    }
    if (tone === 'ok') {
      return isActive
        ? 'bg-emerald-500 text-slate-950'
        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300';
    }
    return isActive
      ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  };

  return (
    <>
      <SimulationHeader
        params={activeProfile.params}
        kpis={kpis}
        sheetsCount={activeProfile.sheets.length}
        onUpdateParams={onUpdateParams}
        onJumpToFreezers={() => setActiveTab('freezers')}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6">
        {/* 5 Tabs Navigation */}
        <nav
          aria-label="Secções principais"
          className="no-print mb-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/80 p-1.5 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:px-4 sm:py-2 sm:text-sm ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm dark:bg-amber-500 dark:text-slate-950'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getBadgeClass(
                      isActive,
                      tab.badgeTone
                    )}`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {activeTab === 'planning' && (
          <PlanningTab
            products={activeProfile.products}
            containers={activeProfile.containers}
            guns={activeProfile.guns}
            params={activeProfile.params}
            projections={projections}
            onUpdateProduct={onUpdateProduct}
            onAddProduct={onAddProduct}
            onDeleteProduct={onDeleteProduct}
          />
        )}

        {activeTab === 'freezers' && (
          <FreezersTab
            products={activeProfile.products}
            params={activeProfile.params}
            projections={projections}
            onUpdateProduct={onUpdateProduct}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogTab
            containers={activeProfile.containers}
            guns={activeProfile.guns}
            products={activeProfile.products}
            onAddContainer={onAddContainer}
            onUpdateContainer={onUpdateContainer}
            onDeleteContainer={onDeleteContainer}
            onAddGun={onAddGun}
            onUpdateGun={onUpdateGun}
            onDeleteGun={onDeleteGun}
          />
        )}

        {activeTab === 'shopping' && (
          <ShoppingListTab
            profile={activeProfile}
            containerAggs={containerAggs}
            gunAggs={gunAggs}
            kpis={kpis}
          />
        )}

        {activeTab === 'ocr' && (
          <OcrSheetsTab
            sheets={activeProfile.sheets}
            products={activeProfile.products}
            onAddSheet={onAddSheet}
            onUpdateSheetMeta={onUpdateSheetMeta}
            onUpdateSheetValue={onUpdateSheetValue}
            onDeleteSheet={onDeleteSheet}
          />
        )}
      </main>
    </>
  );
};

export default StockChefModule;

import React from 'react';
import {
  ChefHat,
  ClipboardCheck,
  GraduationCap,
  Map,
  RotateCcw,
  Store,
  X,
} from 'lucide-react';
import { AppModuleKey } from '../types';

interface SidebarProps {
  activeModule: AppModuleKey;
  onSelectModule: (mod: AppModuleKey) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  lvOverdueCount: number;
  formacoesSuggestionCount: number;
  lojaNome: string;
  onResetDemoData?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  mobileOpen,
  onCloseMobile,
  lvOverdueCount,
  formacoesSuggestionCount,
  lojaNome,
  onResetDemoData,
}) => {
  const navItems: Array<{
    key: AppModuleKey;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    badge?: number;
    badgeClass?: string;
  }> = [
    {
      key: 'stockchef',
      label: 'StockChef',
      subtitle: 'Recipientes, Pistolas & Arcas',
      icon: <ChefHat className="h-4 w-4" />,
    },
    {
      key: 'lv',
      label: 'LV — Volta de Gerente',
      subtitle: 'Radar de recência & passagem',
      icon: <ClipboardCheck className="h-4 w-4" />,
      badge: lvOverdueCount > 0 ? lvOverdueCount : undefined,
      badgeClass:
        'bg-rose-500 text-white dark:bg-rose-500 dark:text-white',
    },
    {
      key: 'formacoes',
      label: 'Formações',
      subtitle: 'Plano de turno & matriz',
      icon: <GraduationCap className="h-4 w-4" />,
      badge: formacoesSuggestionCount > 0 ? formacoesSuggestionCount : undefined,
      badgeClass:
        'bg-sky-500 text-white dark:bg-sky-500 dark:text-white',
    },
    {
      key: 'planta',
      label: 'Planta da Loja',
      subtitle: 'Mapa interativo, LV & treino',
      icon: <Map className="h-4 w-4" />,
    },
  ];

  const handleSelect = (mod: AppModuleKey) => {
    onSelectModule(mod);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/25">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
              Centro de Operações
            </div>
            <div className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {lojaNome}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
          aria-label="Fechar menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Módulos
        </p>
        <nav className="space-y-1.5" aria-label="Módulos principais">
          {navItems.map((item) => {
            const active = activeModule === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelect(item.key)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    active
                      ? 'bg-white/15 text-amber-400 dark:bg-slate-950/15 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {item.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold sm:text-[13px]">
                    {item.label}
                  </div>
                  <div
                    className={`truncate text-[10px] ${
                      active
                        ? 'text-slate-300 dark:text-slate-900/75'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${item.badgeClass}`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer / Reset Demo (DEV only) */}
      {import.meta.env.DEV && onResetDemoData && (
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onResetDemoData}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-amber-500/40 dark:hover:bg-amber-500/10 dark:hover:text-amber-300"
            title="Repor os dados iniciais de demonstração de LV e Formações"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Repor Dados de Demo (LV/Form.)
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="no-print hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-slate-200 dark:lg:border-slate-800">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 shadow-2xl dark:border-slate-800">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};

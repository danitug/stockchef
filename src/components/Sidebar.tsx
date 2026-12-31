import React from 'react';
import {
  ChefHat,
  ClipboardCheck,
  Clock,
  GraduationCap,
  LayoutDashboard,
  Map,
  RotateCcw,
  Store,
  X,
} from 'lucide-react';
import { AppNavKey } from '../types';

interface SidebarProps {
  activeModule: AppNavKey;
  onSelectModule: (mod: AppNavKey) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  lvOverdueCount: number;
  formacoesSuggestionCount: number;
  lojaNome: string;
  onResetDemoData?: () => void;
  forceDrawer?: boolean;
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
  forceDrawer = false,
}) => {
  const navItems: Array<{
    key: AppNavKey;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    accentIcon: string;
    activeIconBg: string;
    indicator: string;
    badge?: number;
    badgeClass?: string;
  }> = [
    {
      key: 'hoje',
      label: 'Hoje na Loja',
      subtitle: 'Resumo executivo de 10s',
      icon: <LayoutDashboard className="h-4 w-4" />,
      accentIcon:
        'bg-orange-50 text-orange-600 ring-1 ring-orange-200/70 dark:bg-orange-500/15 dark:text-orange-400 dark:ring-orange-500/25',
      activeIconBg:
        'bg-orange-500/25 text-orange-300 dark:bg-orange-500/25 dark:text-orange-300',
      indicator: 'bg-orange-400',
    },
    {
      key: 'stockchef',
      label: 'StockChef',
      subtitle: 'Recipientes, Pistolas & Arcas',
      icon: <ChefHat className="h-4 w-4" />,
      accentIcon:
        'bg-amber-50 text-amber-600 ring-1 ring-amber-200/70 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/25',
      activeIconBg:
        'bg-amber-500/25 text-amber-300 dark:bg-amber-500/25 dark:text-amber-300',
      indicator: 'bg-amber-400',
    },
    {
      key: 'lv',
      label: 'LV — Volta de Gerente',
      subtitle: 'Radar de recência & passagem',
      icon: <ClipboardCheck className="h-4 w-4" />,
      accentIcon:
        'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/25',
      activeIconBg:
        'bg-emerald-500/25 text-emerald-300 dark:bg-emerald-500/25 dark:text-emerald-300',
      indicator: 'bg-emerald-400',
      badge: lvOverdueCount > 0 ? lvOverdueCount : undefined,
      badgeClass:
        'bg-rose-500 text-white shadow-xs dark:bg-rose-500 dark:text-white',
    },
    {
      key: 'checklist_hora',
      label: 'Checklist por Hora',
      subtitle: 'Painel tablet · Modo Demo',
      icon: <Clock className="h-4 w-4" />,
      accentIcon:
        'bg-teal-50 text-teal-600 ring-1 ring-teal-200/70 dark:bg-teal-500/15 dark:text-teal-400 dark:ring-teal-500/25',
      activeIconBg:
        'bg-teal-500/25 text-teal-300 dark:bg-teal-500/25 dark:text-teal-300',
      indicator: 'bg-teal-400',
    },
    {
      key: 'formacoes',
      label: 'Formações',
      subtitle: 'Plano de turno & matriz',
      icon: <GraduationCap className="h-4 w-4" />,
      accentIcon:
        'bg-sky-50 text-sky-600 ring-1 ring-sky-200/70 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-sky-500/25',
      activeIconBg:
        'bg-sky-500/25 text-sky-300 dark:bg-sky-500/25 dark:text-sky-300',
      indicator: 'bg-sky-400',
      badge: formacoesSuggestionCount > 0 ? formacoesSuggestionCount : undefined,
      badgeClass:
        'bg-sky-500 text-white shadow-xs dark:bg-sky-500 dark:text-white',
    },
    {
      key: 'planta',
      label: 'Planta da Loja',
      subtitle: 'Mapa LV · Postos & Turno',
      icon: <Map className="h-4 w-4" />,
      accentIcon:
        'bg-violet-50 text-violet-600 ring-1 ring-violet-200/70 dark:bg-violet-500/15 dark:text-violet-400 dark:ring-violet-500/25',
      activeIconBg:
        'bg-violet-500/25 text-violet-300 dark:bg-violet-500/25 dark:text-violet-300',
      indicator: 'bg-violet-400',
    },
  ];

  const handleSelect = (mod: AppNavKey) => {
    onSelectModule(mod);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white/95 backdrop-blur-md dark:bg-slate-900/95">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-md shadow-amber-500/25 ring-1 ring-amber-300/60 dark:ring-amber-400/40">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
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
          className={`rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 ${
            forceDrawer ? '' : 'lg:hidden'
          }`}
          aria-label="Fechar menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="mb-2.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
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
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-md shadow-slate-900/15 dark:bg-amber-500/15 dark:text-amber-200 dark:shadow-none dark:ring-1 dark:ring-amber-500/35'
                    : 'text-slate-700 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-800/70'
                }`}
              >
                {active && (
                  <span
                    className={`absolute left-1 top-2.5 bottom-2.5 w-1 rounded-full ${item.indicator}`}
                  />
                )}
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    active ? item.activeIconBg : item.accentIcon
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
                        ? 'text-slate-300 dark:text-amber-200/70'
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
        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800">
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
      {/* Desktop sidebar (hidden when module uses full-viewport tablet drawer mode) */}
      {!forceDrawer && (
        <aside className="no-print hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-slate-200 dark:lg:border-slate-800">
          {sidebarContent}
        </aside>
      )}

      {/* Slide-over drawer (mobile, or any viewport when forceDrawer is active) */}
      {mobileOpen && (
        <div
          className={`no-print fixed inset-0 z-50 flex ${
            forceDrawer ? '' : 'lg:hidden'
          }`}
        >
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

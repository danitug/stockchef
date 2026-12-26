import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  ClipboardCheck,
  Cloud,
  Database,
  Download,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  Map,
  Menu,
  Moon,
  RefreshCw,
  RotateCcw,
  Settings2,
  Sparkles,
  Store,
  Sun,
  Upload,
  Wrench,
} from 'lucide-react';
import { AppNavKey, SaveStatus, StoreProfile } from '../types';
import { ThemeMode } from '../hooks/useStoreProfiles';

interface TopBarProps {
  activeModule: AppNavKey;
  onOpenMobileMenu: () => void;
  profiles: StoreProfile[];
  activeProfile: StoreProfile;
  theme: ThemeMode;
  storageLabel: string;
  saveStatus: SaveStatus;
  onToggleTheme: () => void;
  onSwitchProfile: (id: string) => void;
  onOpenProfileModal: () => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onResetOrigin: () => void;
  userEmail?: string | null;
  onSignOut?: (() => void) | null;
  pendingSyncCount?: number;
  onRetrySync?: () => void;
  onOpenAiAssistant?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeModule,
  onOpenMobileMenu,
  profiles,
  activeProfile,
  theme,
  storageLabel,
  saveStatus,
  onToggleTheme,
  onSwitchProfile,
  onOpenProfileModal,
  onExportJSON,
  onImportJSON,
  onResetOrigin,
  userEmail,
  onSignOut,
  pendingSyncCount = 0,
  onRetrySync,
  onOpenAiAssistant,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dataMenuRef = useRef<HTMLDivElement | null>(null);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);

  useEffect(() => {
    if (!dataMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dataMenuRef.current &&
        !dataMenuRef.current.contains(event.target as Node)
      ) {
        setDataMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDataMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dataMenuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJSON(file);
      e.target.value = '';
    }
  };

  const renderModeIcon = () => {
    return <Cloud className="h-3 w-3 text-sky-500" />;
  };

  const renderStatus = () => {
    if (saveStatus === 'saving') {
      return (
        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
          <Loader2 className="h-3 w-3 animate-spin" />
          A guardar...
        </span>
      );
    }
    if (saveStatus === 'loading') {
      return (
        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
          <Loader2 className="h-3 w-3 animate-spin" />
          A carregar...
        </span>
      );
    }
    if (saveStatus === 'error') {
      return (
        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
          <AlertCircle className="h-3 w-3" />
          {pendingSyncCount > 0
            ? `${pendingSyncCount} por sincronizar`
            : 'Erro ao sincronizar'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-3 w-3" />
        Guardado
      </span>
    );
  };

  const moduleTitles: Record<
    AppNavKey,
    {
      title: string;
      accent: string;
      sub: string;
      icon: React.ReactNode;
      badgeBg: string;
    }
  > = {
    hoje: {
      title: 'Hoje na Loja',
      accent: '',
      sub: 'Resumo executivo em tempo real: LV, Manutenção, HACCP, Formações e StockChef',
      icon: <LayoutDashboard className="h-5 w-5" />,
      badgeBg:
        'bg-gradient-to-br from-orange-400 to-amber-500 text-slate-950 shadow-orange-500/25 ring-1 ring-orange-300/60',
    },
    stockchef: {
      title: 'StockChef',
      accent: 'Mc',
      sub: 'Regressão linear a partir das folhas reais “Abastecimento 24/2 e Ambientação”',
      icon: <ChefHat className="h-5 w-5" />,
      badgeBg:
        'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-amber-500/25 ring-1 ring-amber-300/60',
    },
    lv: {
      title: 'LV — Volta de Gerente',
      accent: '',
      sub: 'Passagem de turno, radar de verificação por recência e objetivos semanais',
      icon: <ClipboardCheck className="h-5 w-5" />,
      badgeBg:
        'bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-emerald-500/25 ring-1 ring-emerald-300/40',
    },
    formacoes: {
      title: 'Formações',
      accent: '',
      sub: 'Plano de turno, matriz de competências e histórico de formação',
      icon: <GraduationCap className="h-5 w-5" />,
      badgeBg:
        'bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-sky-500/25 ring-1 ring-sky-300/40',
    },
    planta: {
      title: 'Planta da Loja',
      accent: '',
      sub: 'Mapa LV, cobertura de Postos Confiança e posicionamento do turno no pico',
      icon: <Map className="h-5 w-5" />,
      badgeBg:
        'bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-violet-500/25 ring-1 ring-violet-300/40',
    },
    operacoes: {
      title: 'Operações & Escala',
      accent: 'Mc',
      sub: 'Manutenção & avarias, cofre, lavagem de mãos & HACCP, picagens/faltas e vendas/SPMH',
      icon: <Wrench className="h-5 w-5" />,
      badgeBg:
        'bg-gradient-to-br from-rose-500 to-orange-600 text-white shadow-rose-500/25 ring-1 ring-rose-300/40',
    },
  };
  const currentMeta = moduleTitles[activeModule];

  return (
    <header className="no-print relative z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/85">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand + Storage Status */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menu de módulos"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div
            className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-md sm:flex ${currentMeta.badgeBg}`}
          >
            {currentMeta.icon}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-base font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                {currentMeta.title}{' '}
                {currentMeta.accent && (
                  <span className="text-amber-500">{currentMeta.accent}</span>
                )}
              </h1>
              <div
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-slate-50/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700/90 dark:bg-slate-800/90 dark:text-slate-300"
                title={`Modo de armazenamento: ${storageLabel}`}
              >
                {renderModeIcon()}
                <span>{storageLabel}</span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                {renderStatus()}
                {saveStatus === 'error' && onRetrySync && (
                  <button
                    type="button"
                    onClick={onRetrySync}
                    className="ml-1 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 transition hover:bg-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:hover:bg-rose-500/30"
                  >
                    <RefreshCw className="h-2.5 w-2.5" />
                    Tentar novamente
                  </button>
                )}
              </div>
            </div>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
              {currentMeta.sub}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Store Profile Switcher */}
          <div className="flex items-center rounded-xl border border-slate-200/90 bg-slate-50/90 p-1 shadow-2xs dark:border-slate-700 dark:bg-slate-800/90">
            <Store className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <select
              aria-label="Selecionar perfil de loja"
              value={activeProfile.id}
              onChange={(e) => onSwitchProfile(e.target.value)}
              className="max-w-[140px] truncate bg-transparent pr-1.5 text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-100 sm:max-w-[175px] sm:text-sm"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id} className="dark:bg-slate-800">
                  {p.nome}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onOpenProfileModal}
              title="Gerir perfis de loja"
              className="flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/90 transition hover:bg-slate-100 dark:bg-slate-700 dark:text-slate-100 dark:ring-slate-600 dark:hover:bg-slate-600"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Perfis</span>
            </button>
          </div>

          {/* Dados Dropdown (Backup / Import / Reset) */}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <div ref={dataMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setDataMenuOpen((prev) => !prev)}
              aria-expanded={dataMenuOpen}
              aria-haspopup="menu"
              className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Database className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span className="hidden sm:inline">Dados</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                  dataMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dataMenuOpen && (
              <div
                role="menu"
                className="animate-panel-in absolute right-0 top-full z-50 mt-1.5 w-56 rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 dark:shadow-black/40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDataMenuOpen(false);
                    onExportJSON();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  <div>
                    <div className="font-semibold">Exportar Backup</div>
                    <div className="text-[10px] text-slate-400">
                      Descarregar dados_loja.json
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDataMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Upload className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  <div>
                    <div className="font-semibold">Importar Backup</div>
                    <div className="text-[10px] text-slate-400">
                      Restaurar ficheiro JSON
                    </div>
                  </div>
                </button>
                {activeModule === 'stockchef' && (
                  <>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setDataMenuOpen(false);
                        onResetOrigin();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-amber-800 transition hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-500/15"
                    >
                      <RotateCcw className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <div>
                        <div className="font-semibold">Repor Dados de Origem</div>
                        <div className="text-[10px] opacity-75">
                          3 folhas OCR base
                        </div>
                      </div>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* AI Assistant */}
          {onOpenAiAssistant && (
            <button
              type="button"
              onClick={onOpenAiAssistant}
              title="Abrir Assistente IA (BD + Fotos)"
              className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-amber-300/90 bg-gradient-to-r from-amber-50 to-orange-50 px-3 text-xs font-bold text-amber-900 shadow-2xs transition hover:from-amber-100 hover:to-orange-100 dark:border-amber-500/40 dark:from-amber-500/15 dark:to-orange-500/15 dark:text-amber-200 dark:hover:from-amber-500/25 dark:hover:to-orange-500/25"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">Assistente IA</span>
            </button>
          )}

          {/* Dark / Light Mode */}
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            aria-label={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Authenticated user + Sign Out */}
          {onSignOut && (
            <div className="flex items-center gap-1.5 border-l border-slate-200/90 pl-2 dark:border-slate-700/90">
              {userEmail && (
                <span
                  title={userEmail}
                  className="hidden max-w-[130px] truncate text-[11px] font-medium text-slate-500 xl:inline dark:text-slate-400"
                >
                  {userEmail}
                </span>
              )}
              <button
                type="button"
                onClick={onSignOut}
                title={
                  userEmail
                    ? `Terminar sessão (${userEmail})`
                    : 'Terminar sessão'
                }
                aria-label="Terminar sessão"
                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 shadow-2xs transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-500/50 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Sair</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

import React, { useRef } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChefHat,
  Cloud,
  Download,
  Loader2,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  RotateCcw,
  Settings2,
  Sparkles,
  Store,
  Sun,
  Upload,
} from 'lucide-react';
import { AppModuleKey, SaveStatus, StoreProfile } from '../types';
import { ThemeMode } from '../hooks/useStoreProfiles';

interface TopBarProps {
  activeModule: AppModuleKey;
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
    AppModuleKey,
    { title: string; accent: string; sub: string }
  > = {
    stockchef: {
      title: 'StockChef',
      accent: 'Mc',
      sub: 'Regressão linear a partir das folhas reais “Abastecimento 24/2 e Ambientação”',
    },
    lv: {
      title: 'LV — Volta de Gerente',
      accent: '',
      sub: 'Passagem de turno, radar de verificação por recência e objetivos semanais',
    },
    formacoes: {
      title: 'Formações',
      accent: '',
      sub: 'Plano de turno, matriz de competências e histórico de formação',
    },
    planta: {
      title: 'Planta da Loja',
      accent: '',
      sub: 'Mapa interativo integrado com LV, Formações e StockChef',
    },
  };
  const currentMeta = moduleTitles[activeModule];

  return (
    <header className="no-print border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand + Storage Status */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menu de módulos"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/25 sm:flex">
            <ChefHat className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                {currentMeta.title}{' '}
                {currentMeta.accent && (
                  <span className="text-amber-500">{currentMeta.accent}</span>
                )}
              </h1>
              <div
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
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
            <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
              {currentMeta.sub}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Store Profile Switcher */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <Store className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <select
              aria-label="Selecionar perfil de loja"
              value={activeProfile.id}
              onChange={(e) => onSwitchProfile(e.target.value)}
              className="max-w-[150px] truncate bg-transparent pr-1.5 text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-100 sm:max-w-[190px] sm:text-sm"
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
              className="flex items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100 dark:bg-slate-700 dark:text-slate-100 dark:ring-slate-600 dark:hover:bg-slate-600"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Perfis</span>
            </button>
          </div>

          {/* Dark / Light Mode */}
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            aria-label={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Export JSON */}
          <button
            type="button"
            onClick={onExportJSON}
            title="Exportar backup em JSON"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden md:inline">Backup</span>
          </button>

          {/* Import JSON */}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Importar backup em JSON"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Upload className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden md:inline">Importar</span>
          </button>

          {/* Reset Origin Data (StockChef only) */}
          {activeModule === 'stockchef' && (
            <button
              type="button"
              onClick={onResetOrigin}
              title="Repor Dados de Origem (3 folhas OCR)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-amber-500/50 dark:hover:bg-amber-500/10 dark:hover:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Repor Dados de Origem</span>
            </button>
          )}

          {/* AI Assistant */}
          {onOpenAiAssistant && (
            <button
              type="button"
              onClick={onOpenAiAssistant}
              title="Abrir Assistente IA (BD + Fotos)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">Assistente IA</span>
            </button>
          )}

          {/* Authenticated user + Sign Out */}
          {onSignOut && (
            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-2 dark:border-slate-700">
              {userEmail && (
                <span
                  title={userEmail}
                  className="hidden max-w-[140px] truncate text-[11px] font-medium text-slate-500 xl:inline dark:text-slate-400"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-500/50 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Terminar Sessão</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

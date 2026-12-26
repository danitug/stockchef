import React, { Suspense, lazy, useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { useStoreProfiles } from './hooks/useStoreProfiles';
import { computeDashboard } from './utils/calculations';
import { exportBackupJSON, parseImportedJSON } from './utils/exportUtils';
import { TopBar } from './components/TopBar';
import { ProfileModal } from './components/ProfileModal';
import { Sidebar } from './components/Sidebar';
import { AuthGate } from './components/AuthGate';
import { isSupabaseConfigured } from './lib/supabaseClient';
import { getLvOverdueCount } from './components/lv/lvHelpers';
import { buildTrainingSuggestions } from './components/formacoes/formacoesHelpers';
import { AppModuleKey, AppNavKey } from './types';
import type { OperacoesSubTab } from './components/operacoes/OperacoesModule';

const HojeDashboardModule = lazy(
  () => import('./components/HojeDashboardModule')
);
const StockChefModule = lazy(() => import('./components/StockChefModule'));
const LvModule = lazy(() =>
  import('./components/lv/LvModule').then((m) => ({ default: m.LvModule }))
);
const FormacoesModule = lazy(() =>
  import('./components/formacoes/FormacoesModule').then((m) => ({
    default: m.FormacoesModule,
  }))
);
const PlantaModule = lazy(() =>
  import('./components/planta/PlantaModule').then((m) => ({
    default: m.PlantaModule,
  }))
);
const OperacoesModule = lazy(
  () => import('./components/operacoes/OperacoesModule')
);
const AiAssistantModal = lazy(() => import('./components/AiAssistantModal'));

const MODULE_LABELS: Record<AppModuleKey, string> = {
  stockchef: 'StockChef',
  lv: 'LV — Volta de Gerente',
  formacoes: 'Formações',
  planta: 'Planta da Loja',
  operacoes: 'Operações & Escala',
};

interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

const ModuleFallback: React.FC = () => (
  <div className="flex flex-1 items-center justify-center p-12 text-slate-500 dark:text-slate-400">
    <div className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
      <span>A carregar módulo...</span>
    </div>
  </div>
);

interface AuthenticatedAppProps {
  userEmail: string | null;
  onSignOut: (() => void) | null;
}

function AuthenticatedApp({ userEmail, onSignOut }: AuthenticatedAppProps) {
  const {
    db,
    state,
    activeProfile,
    storageLabel,
    saveStatus,
    conflictedModules,
    reloadAllConflicted,
    pendingSyncCount,
    retryPendingSaves,
    theme,
    toggleTheme,
    updateParams,
    addProduct,
    updateProduct,
    deleteProduct,
    addContainer,
    updateContainer,
    deleteContainer,
    addGun,
    updateGun,
    deleteGun,
    addSheet,
    importOcrSheet,
    updateSheetMeta,
    updateSheetValue,
    deleteSheet,
    switchProfile,
    createProfile,
    renameProfile,
    deleteProfile,
    resetActiveProfileToOrigin,
    replaceState,
    lvState,
    updateLvState,
    formacoesState,
    updateFormacoesState,
    plantaState,
    updatePlantaState,
    operacoesState,
    updateOperacoesState,
    resetAllDemoModules,
  } = useStoreProfiles();

  const [activeModule, setActiveModule] = useState<AppNavKey>('hoje');
  const [operacoesInitialTab, setOperacoesInitialTab] =
    useState<OperacoesSubTab>('manutencao');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const { projections, containerAggs, gunAggs, kpis } = useMemo(
    () =>
      computeDashboard(
        activeProfile.containers,
        activeProfile.guns,
        activeProfile.products,
        activeProfile.sheets,
        activeProfile.params
      ),
    [activeProfile]
  );

  const handleExportJSON = () => {
    exportBackupJSON(db);
    showToast('success', 'Backup JSON (dados_loja.json) exportado com sucesso.');
  };

  const handleImportJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedJSON(String(reader.result || ''));
      if (!parsed) {
        showToast(
          'error',
          'Ficheiro JSON inválido. Utilize um backup desta aplicação.'
        );
        return;
      }
      replaceState(parsed);
      showToast(
        'success',
        `Backup importado (${parsed.modules.stockchef.profiles.length} perfil/perfis de loja).`
      );
    };
    reader.readAsText(file);
  };

  const handleResetOrigin = () => {
    const ok = window.confirm(
      `Repor os dados de origem (3 folhas OCR) na loja "${activeProfile.nome}"? As edições atuais desta loja serão substituídas.`
    );
    if (!ok) return;
    resetActiveProfileToOrigin();
    showToast('success', 'Dados de origem (OCR) repostos com sucesso.');
  };

  const handleResetDemoData = () => {
    const ok = window.confirm(
      'Repor os dados iniciais de demonstração de "LV — Volta de Gerente" e "Formações"? Os dados do StockChef não serão afetados.'
    );
    if (!ok) return;
    resetAllDemoModules();
    showToast('success', 'Dados de demo repostos (LV e Formações).');
  };

  const lvOverdueCount = useMemo(() => getLvOverdueCount(lvState), [lvState]);
  const formacoesSuggestionCount = useMemo(
    () => buildTrainingSuggestions(formacoesState).length,
    [formacoesState]
  );
  const operacoesAlertCount = useMemo(
    () =>
      operacoesState.manutencao.filter((i) => i.estado !== 'resolvido').length,
    [operacoesState.manutencao]
  );

  return (
    <div className="app-bg flex min-h-screen text-slate-900 dark:text-slate-100">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        lvOverdueCount={lvOverdueCount}
        formacoesSuggestionCount={formacoesSuggestionCount}
        operacoesAlertCount={operacoesAlertCount}
        lojaNome={activeProfile.nome}
        onResetDemoData={import.meta.env.DEV ? handleResetDemoData : undefined}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeModule={activeModule}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          profiles={state.profiles}
          activeProfile={activeProfile}
          theme={theme}
          storageLabel={storageLabel}
          saveStatus={saveStatus}
          onToggleTheme={toggleTheme}
          onSwitchProfile={switchProfile}
          onOpenProfileModal={() => setProfileModalOpen(true)}
          onExportJSON={handleExportJSON}
          onImportJSON={handleImportJSON}
          onResetOrigin={handleResetOrigin}
          userEmail={userEmail}
          onSignOut={onSignOut}
          pendingSyncCount={pendingSyncCount}
          onRetrySync={retryPendingSaves}
          onOpenAiAssistant={
            isSupabaseConfigured ? () => setAiModalOpen(true) : undefined
          }
        />

        {conflictedModules.length > 0 && (
          <div
            role="alert"
            className="no-print border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-100 sm:px-6"
          >
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Conflito detetado em{' '}
                  <strong>
                    {conflictedModules.map((k) => MODULE_LABELS[k]).join(', ')}
                  </strong>
                  : outro gerente guardou alterações entretanto. A gravação foi
                  interrompida para evitar perda de dados.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  void reloadAllConflicted().then(() => {
                    showToast(
                      'success',
                      'Dados mais recentes recarregados com sucesso.'
                    );
                  });
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Recarregar dados mais recentes
              </button>
            </div>
          </div>
        )}

        <Suspense fallback={<ModuleFallback />}>
          {activeModule === 'hoje' && (
            <main className="flex-1">
              <HojeDashboardModule
                activeProfile={activeProfile}
                projections={projections}
                kpis={kpis}
                lvState={lvState}
                formacoesState={formacoesState}
                operacoesState={operacoesState}
                onNavigate={(target, opTab) => {
                  if (opTab) setOperacoesInitialTab(opTab);
                  setActiveModule(target);
                }}
                onResolveHandoverNote={(noteId) => {
                  updateLvState((prev) => ({
                    ...prev,
                    notasPassagem: prev.notasPassagem.map((n) =>
                      n.id === noteId ? { ...n, resolvida: true } : n
                    ),
                  }));
                  showToast('success', 'Nota de passagem marcada como resolvida.');
                }}
                onQuickHandwashLog={(entry) =>
                  updateOperacoesState((prev) => ({
                    ...prev,
                    handwashLogs: [entry, ...prev.handwashLogs],
                  }))
                }
                onOpenAiAssistant={
                  isSupabaseConfigured ? () => setAiModalOpen(true) : undefined
                }
                onToast={showToast}
              />
            </main>
          )}

          {activeModule === 'stockchef' && (
            <StockChefModule
              activeProfile={activeProfile}
              projections={projections}
              containerAggs={containerAggs}
              gunAggs={gunAggs}
              kpis={kpis}
              onUpdateParams={updateParams}
              onAddProduct={addProduct}
              onUpdateProduct={updateProduct}
              onDeleteProduct={deleteProduct}
              onAddContainer={addContainer}
              onUpdateContainer={updateContainer}
              onDeleteContainer={deleteContainer}
              onAddGun={addGun}
              onUpdateGun={updateGun}
              onDeleteGun={deleteGun}
              onAddSheet={addSheet}
              onUpdateSheetMeta={updateSheetMeta}
              onUpdateSheetValue={updateSheetValue}
              onDeleteSheet={deleteSheet}
            />
          )}

          {activeModule === 'lv' && (
            <main className="flex-1">
              <LvModule
                lvState={lvState}
                userEmail={userEmail}
                onUpdate={updateLvState}
                onToast={showToast}
              />
            </main>
          )}

          {activeModule === 'formacoes' && (
            <main className="flex-1">
              <FormacoesModule
                state={formacoesState}
                onUpdate={updateFormacoesState}
                onToast={showToast}
              />
            </main>
          )}

          {activeModule === 'planta' && (
            <main className="flex-1">
              <PlantaModule
                plantaState={plantaState}
                lvState={lvState}
                formacoesState={formacoesState}
                onUpdatePlanta={updatePlantaState}
                onUpdateLv={updateLvState}
                onUpdateFormacoes={updateFormacoesState}
                onToast={showToast}
              />
            </main>
          )}

          {activeModule === 'operacoes' && (
            <main className="flex-1">
              <OperacoesModule
                key={`ops-${operacoesInitialTab}`}
                operacoesState={operacoesState}
                lvState={lvState}
                formacoesState={formacoesState}
                currentStockChefVPico={activeProfile.params.vPico}
                initialTab={operacoesInitialTab}
                onUpdateOperacoes={updateOperacoesState}
                onUpdateFormacoes={updateFormacoesState}
                onAssignStaffToStation={(shift, stationId, staffId) => {
                  updatePlantaState((prev) => {
                    const prevShift = prev.shiftAssignments?.[shift] || {};
                    const cleaned: Record<string, string[]> = {};
                    for (const [st, ids] of Object.entries(prevShift)) {
                      cleaned[st] = ids.filter((id) => id !== staffId);
                    }
                    cleaned[stationId] = [...(cleaned[stationId] || []), staffId];
                    return {
                      ...prev,
                      shiftAssignments: {
                        almoco: prev.shiftAssignments?.almoco || {},
                        jantar: prev.shiftAssignments?.jantar || {},
                        [shift]: cleaned,
                      },
                    };
                  });
                }}
                onApplySalesToStockChef={(vPico) => updateParams({ vPico })}
                onToast={showToast}
              />
            </main>
          )}
        </Suspense>

        <footer className="no-print border-t border-slate-200/80 bg-white/70 py-3 text-center text-xs text-slate-400 backdrop-blur-xs dark:border-slate-800/80 dark:bg-slate-900/60">
          Modo ativo:{' '}
          <strong className="font-semibold text-slate-600 dark:text-slate-300">
            {storageLabel}
          </strong>{' '}
          · Schema v{db.schemaVersion} · Loja:{' '}
          <strong className="font-semibold text-slate-600 dark:text-slate-300">
            {activeProfile.nome}
          </strong>
        </footer>
      </div>

      <ProfileModal
        isOpen={profileModalOpen}
        profiles={state.profiles}
        activeProfileId={state.activeProfileId}
        onClose={() => setProfileModalOpen(false)}
        onSwitch={(id) => {
          switchProfile(id);
          setProfileModalOpen(false);
        }}
        onCreate={(nome, mode) => {
          createProfile(nome, mode);
          showToast('success', `Perfil "${nome}" criado e ativado.`);
        }}
        onRename={renameProfile}
        onDelete={deleteProfile}
      />

      {aiModalOpen && (
        <Suspense fallback={null}>
          <AiAssistantModal
            isOpen={aiModalOpen}
            staff={formacoesState.staff}
            products={activeProfile.products}
            onClose={() => setAiModalOpen(false)}
            onApplyPresentStaff={(ids) =>
              updateFormacoesState((prev) => ({
                ...prev,
                presentStaffIds: ids,
              }))
            }
            onImportOcrSheet={importOcrSheet}
            onToast={showToast}
          />
        </Suspense>
      )}

      {toast && (
        <div
          className={`no-print animate-toast-in fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border bg-white/95 px-4 py-3 text-sm font-medium text-slate-800 shadow-xl shadow-slate-900/10 backdrop-blur-md dark:bg-slate-800/95 dark:text-slate-100 dark:shadow-black/40 ${
            toast.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-500/40'
              : 'border-rose-200 dark:border-rose-500/40'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthGate>
      {({ userEmail, onSignOut }) => (
        <AuthenticatedApp userEmail={userEmail} onSignOut={onSignOut} />
      )}
    </AuthGate>
  );
}

import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Grid,
  History,
  Sparkles,
  X,
} from 'lucide-react';
import {
  FormacoesModuleState,
  SkillLevel,
  StaffMember,
  TrainingSessionLog,
  TrainingStation,
} from '../../types';
import { generateId } from '../../data/ocrSeedData';
import { getTodayDateKey } from '../../data/lvSeedData';
import {
  InitialTrainingView,
  getPrioritizedInitialItems,
} from './InitialTrainingView';
import {
  LEVEL_META,
  TrainingSuggestion,
  buildTrainingSuggestions,
} from './formacoesHelpers';
import { ShiftPlanTab } from './ShiftPlanTab';
import { SkillMatrixTab } from './SkillMatrixTab';
import { TrainingHistoryTab } from './TrainingHistoryTab';

export { buildTrainingSuggestions };
export type { TrainingSuggestion };

type SubTab = 'plano' | 'inicial' | 'matriz' | 'historico';

interface FormacoesModuleProps {
  state: FormacoesModuleState;
  onUpdate: (updater: (prev: FormacoesModuleState) => FormacoesModuleState) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const FormacoesModule: React.FC<FormacoesModuleProps> = ({
  state,
  onUpdate,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<SubTab>('plano');

  // Register training session modal
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logFormandoId, setLogFormandoId] = useState('');
  const [logStationId, setLogStationId] = useState('');
  const [logTreinadorId, setLogTreinadorId] = useState('');
  const [logNivelNovo, setLogNivelNovo] = useState<SkillLevel>(1);
  const [logNota, setLogNota] = useState('');

  // Matrix CRUD inputs
  const [onlyPresent, setOnlyPresent] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffIsNew, setNewStaffIsNew] = useState(true);
  const [newStationName, setNewStationName] = useState('');

  // History filters
  const [histStaffFilter, setHistStaffFilter] = useState('all');
  const [histStationFilter, setHistStationFilter] = useState('all');

  const suggestions = useMemo(() => buildTrainingSuggestions(state), [state]);
  const todayKey = getTodayDateKey();
  const initialUrgent = useMemo(
    () =>
      getPrioritizedInitialItems(state.initialPlans || [], todayKey).filter(
        (x) => x.status === 'overdue' || x.status === 'today'
      ),
    [state.initialPlans, todayKey]
  );

  const handleCompleteInitialItem = (
    planId: string,
    itemId: string,
    nome: string
  ) => {
    onUpdate((prev) => ({
      ...prev,
      initialPlans: (prev.initialPlans || []).map((p) =>
        p.id === planId
          ? {
              ...p,
              items: p.items.map((it) =>
                it.id === itemId
                  ? {
                      ...it,
                      concluida: true,
                      concluidaEm: new Date().toISOString(),
                      ...(it.requerFV ? { fvConcluida: true } : {}),
                    }
                  : it
              ),
            }
          : p
      ),
    }));
    onToast('success', `Formação inicial "${nome}" concluída!`);
  };

  const stationById = useMemo(() => {
    const map: Record<string, TrainingStation> = {};
    for (const s of state.stations) map[s.id] = s;
    return map;
  }, [state.stations]);

  const staffById = useMemo(() => {
    const map: Record<string, StaffMember> = {};
    for (const m of state.staff) map[m.id] = m;
    return map;
  }, [state.staff]);

  const presentSet = useMemo(
    () => new Set(state.presentStaffIds),
    [state.presentStaffIds]
  );

  const matrixStaff = useMemo(
    () =>
      onlyPresent
        ? state.staff.filter((m) => presentSet.has(m.id))
        : state.staff,
    [state.staff, onlyPresent, presentSet]
  );

  const filteredHistory = useMemo(() => {
    return [...state.history]
      .filter((h) => {
        if (histStaffFilter !== 'all' && h.formandoId !== histStaffFilter)
          return false;
        if (histStationFilter !== 'all' && h.stationId !== histStationFilter)
          return false;
        return true;
      })
      .sort((a, b) => Date.parse(b.dataHora) - Date.parse(a.dataHora));
  }, [state.history, histStaffFilter, histStationFilter]);

  const togglePresent = (staffId: string) => {
    onUpdate((prev) => {
      const exists = prev.presentStaffIds.includes(staffId);
      return {
        ...prev,
        presentStaffIds: exists
          ? prev.presentStaffIds.filter((id) => id !== staffId)
          : [...prev.presentStaffIds, staffId],
      };
    });
  };

  const openLogModal = (suggestion?: TrainingSuggestion) => {
    const forming = suggestion?.formando || state.staff[0];
    const station = suggestion?.station || state.stations[0];
    const trainer = suggestion?.trainers[0]?.member || null;
    const currentLvl = (forming?.skills[station?.id] ?? 0) as SkillLevel;
    const nextLvl = Math.min(3, currentLvl + 1) as SkillLevel;

    setLogFormandoId(forming?.id || '');
    setLogStationId(station?.id || '');
    setLogTreinadorId(trainer?.id || '');
    setLogNivelNovo(nextLvl);
    setLogNota('');
    setLogModalOpen(true);
  };

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logFormandoId || !logStationId) return;
    const nowIso = new Date().toISOString();

    onUpdate((prev) => {
      const target = prev.staff.find((s) => s.id === logFormandoId);
      const prevLevel = (target?.skills[logStationId] ?? 0) as SkillLevel;
      const validTrainer = prev.staff.find(
        (s) =>
          s.id === logTreinadorId &&
          s.id !== logFormandoId &&
          (s.skills[logStationId] ?? 0) === 3
      );
      const entry: TrainingSessionLog = {
        id: generateId('log'),
        dataHora: nowIso,
        stationId: logStationId,
        formandoId: logFormandoId,
        treinadorId: validTrainer ? validTrainer.id : null,
        nivelAnterior: prevLevel,
        nivelNovo: logNivelNovo,
        nota: logNota.trim(),
      };
      return {
        ...prev,
        staff: prev.staff.map((s) =>
          s.id === logFormandoId
            ? {
                ...s,
                skills: { ...s.skills, [logStationId]: logNivelNovo },
                lastTrainedByStation: {
                  ...s.lastTrainedByStation,
                  [logStationId]: nowIso,
                },
                skillNotes: logNota.trim()
                  ? { ...s.skillNotes, [logStationId]: logNota.trim() }
                  : s.skillNotes,
              }
            : s
        ),
        history: [entry, ...prev.history],
      };
    });

    setLogModalOpen(false);
    onToast('success', 'Sessão de formação registada e matriz atualizada!');
  };

  const cycleSkillLevel = (staffId: string, stationId: string) => {
    onUpdate((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => {
        if (s.id !== staffId) return s;
        const curr = (s.skills[stationId] ?? 0) as SkillLevel;
        const next = ((curr + 1) % 4) as SkillLevel;
        return {
          ...s,
          skills: { ...s.skills, [stationId]: next },
        };
      }),
    }));
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newStaffName.trim();
    if (!name) return;
    const skills: Record<string, SkillLevel> = {};
    for (const st of state.stations) skills[st.id] = 0;
    const created: StaffMember = {
      id: generateId('stf'),
      nome: name,
      novoNaEquipa: newStaffIsNew,
      skills,
      skillNotes: {},
      lastTrainedByStation: {},
    };
    onUpdate((prev) => ({
      ...prev,
      staff: [...prev.staff, created],
    }));
    setNewStaffName('');
    onToast('success', `Funcionário "${name}" adicionado.`);
  };

  const handleDeleteStaff = (member: StaffMember) => {
    if (!window.confirm(`Remover "${member.nome}" da equipa?`)) return;
    onUpdate((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== member.id),
      presentStaffIds: prev.presentStaffIds.filter((id) => id !== member.id),
    }));
  };

  const handleAddStation = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newStationName.trim();
    if (!name) return;
    const created: TrainingStation = {
      id: generateId('st'),
      nome: name,
      prioridade: state.stations.length + 1,
    };
    onUpdate((prev) => ({
      ...prev,
      stations: [...prev.stations, created],
    }));
    setNewStationName('');
    onToast('success', `Posto "${name}" adicionado.`);
  };

  const handleDeleteStation = (station: TrainingStation) => {
    if (state.stations.length <= 1) return;
    if (!window.confirm(`Remover o posto "${station.nome}"?`)) return;
    onUpdate((prev) => ({
      ...prev,
      stations: prev.stations.filter((st) => st.id !== station.id),
    }));
  };

  const handleExportCSV = () => {
    const sep = ';';
    const header = [
      'Data',
      'Formando',
      'Posto',
      'Treinador',
      'Nível Anterior',
      'Nível Novo',
      'Nota',
    ];
    const rows = filteredHistory.map((h) => [
      new Date(h.dataHora).toLocaleDateString('pt-PT'),
      staffById[h.formandoId]?.nome || 'Removido',
      stationById[h.stationId]?.nome || 'Removido',
      h.treinadorId ? staffById[h.treinadorId]?.nome || '—' : 'Sem treinador',
      LEVEL_META[h.nivelAnterior].label,
      LEVEL_META[h.nivelNovo].label,
      (h.nota || '').replace(/[\r\n;]+/g, ' '),
    ]);
    const csv =
      '\uFEFF' + [header, ...rows].map((r) => r.join(sep)).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `historico-formacoes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('success', 'Histórico exportado em CSV.');
  };

  const handleCopyWhatsApp = async () => {
    const lines = ['*HISTÓRICO DE FORMAÇÕES — LOJA*'];
    for (const h of filteredHistory.slice(0, 15)) {
      const data = new Date(h.dataHora).toLocaleDateString('pt-PT');
      const f = staffById[h.formandoId]?.nome || '—';
      const p = stationById[h.stationId]?.nome || '—';
      const t = h.treinadorId ? staffById[h.treinadorId]?.nome || '—' : 's/ treinador';
      lines.push(
        `• ${data} | ${f} — ${p} (${h.nivelAnterior}→${h.nivelNovo}) [Treinador: ${t}]`
      );
      if (h.nota) lines.push(`   _${h.nota}_`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onToast('success', 'Resumo copiado para colar no WhatsApp.');
    } catch {
      onToast('error', 'Não foi possível copiar para a área de transferência.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      {/* Sub-navigation */}
      <nav className="flex flex-wrap gap-2">
        {(
          [
            {
              key: 'plano' as SubTab,
              label: 'Plano do Turno de Hoje',
              icon: <Sparkles className="h-4 w-4" />,
              badge: suggestions.length,
              badgeTone: 'neutral' as const,
            },
            {
              key: 'inicial' as SubTab,
              label: 'Formação Inicial',
              icon: <FileSpreadsheet className="h-4 w-4" />,
              badge: initialUrgent.length,
              badgeTone:
                initialUrgent.length > 0
                  ? ('danger' as const)
                  : ('neutral' as const),
            },
            {
              key: 'matriz' as SubTab,
              label: 'Matriz de Competências',
              icon: <Grid className="h-4 w-4" />,
              badge: `${state.staff.length}×${state.stations.length}`,
              badgeTone: 'neutral' as const,
            },
            {
              key: 'historico' as SubTab,
              label: 'Histórico de Formações',
              icon: <History className="h-4 w-4" />,
              badge: state.history.length,
              badgeTone: 'neutral' as const,
            },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? 'bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800 dark:hover:bg-slate-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  tab.badgeTone === 'danger'
                    ? 'bg-rose-500 text-white'
                    : active
                      ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </nav>

      {activeTab === 'plano' && (
        <ShiftPlanTab
          state={state}
          suggestions={suggestions}
          initialUrgent={initialUrgent}
          onOpenInitialTab={() => setActiveTab('inicial')}
          onCompleteInitialItem={handleCompleteInitialItem}
          onTogglePresent={togglePresent}
          onSelectAllPresent={() =>
            onUpdate((prev) => ({
              ...prev,
              presentStaffIds: prev.staff.map((s) => s.id),
            }))
          }
          onClearPresent={() =>
            onUpdate((prev) => ({ ...prev, presentStaffIds: [] }))
          }
          onOpenLogModal={openLogModal}
        />
      )}

      {activeTab === 'inicial' && (
        <InitialTrainingView
          state={state}
          onUpdate={onUpdate}
          onToast={onToast}
        />
      )}

      {activeTab === 'matriz' && (
        <SkillMatrixTab
          state={state}
          matrixStaff={matrixStaff}
          onlyPresent={onlyPresent}
          onToggleOnlyPresent={() => setOnlyPresent((v) => !v)}
          newStaffName={newStaffName}
          onNewStaffNameChange={setNewStaffName}
          newStaffIsNew={newStaffIsNew}
          onNewStaffIsNewChange={setNewStaffIsNew}
          newStationName={newStationName}
          onNewStationNameChange={setNewStationName}
          onAddStaff={handleAddStaff}
          onDeleteStaff={handleDeleteStaff}
          onAddStation={handleAddStation}
          onDeleteStation={handleDeleteStation}
          onCycleSkillLevel={cycleSkillLevel}
        />
      )}

      {activeTab === 'historico' && (
        <TrainingHistoryTab
          state={state}
          filteredHistory={filteredHistory}
          staffById={staffById}
          stationById={stationById}
          histStaffFilter={histStaffFilter}
          histStationFilter={histStationFilter}
          onStaffFilterChange={setHistStaffFilter}
          onStationFilterChange={setHistStationFilter}
          onCopyWhatsApp={handleCopyWhatsApp}
          onExportCSV={handleExportCSV}
        />
      )}

      {/* Modal: Registar Formação Hoje */}
      {logModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveLog}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Registar Formação Hoje
              </h3>
              <button
                type="button"
                onClick={() => setLogModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Formando
                </label>
                <select
                  value={logFormandoId}
                  onChange={(e) => setLogFormandoId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {state.staff.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Posto
                  </label>
                  <select
                    value={logStationId}
                    onChange={(e) => setLogStationId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {state.stations.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Novo nível
                  </label>
                  <select
                    value={logNivelNovo}
                    onChange={(e) =>
                      setLogNivelNovo(Number(e.target.value) as SkillLevel)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {([0, 1, 2, 3] as SkillLevel[]).map((l) => (
                      <option key={l} value={l}>
                        {l} — {LEVEL_META[l].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Treinador (apenas nível 3)
                </label>
                <select
                  value={
                    state.staff.some(
                      (m) =>
                        m.id === logTreinadorId &&
                        m.id !== logFormandoId &&
                        (m.skills[logStationId] ?? 0) === 3
                    )
                      ? logTreinadorId
                      : ''
                  }
                  onChange={(e) => setLogTreinadorId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Sem treinador designado</option>
                  {state.staff
                    .filter(
                      (m) =>
                        m.id !== logFormandoId &&
                        (m.skills[logStationId] ?? 0) === 3
                    )
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nome}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Nota breve
                </label>
                <textarea
                  rows={2}
                  value={logNota}
                  onChange={(e) => setLogNota(e.target.value)}
                  placeholder="Ex: Bom ritmo no pico, pronto para autonomia na próxima semana."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLogModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Guardar Sessão
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

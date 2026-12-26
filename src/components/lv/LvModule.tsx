import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardList, History, Radar, X } from 'lucide-react';
import {
  LvCheckLog,
  LvCheckpoint,
  LvFrequencyHours,
  LvModuleState,
  LvPhase,
  LvShiftPeriod,
  LvWeeklyGoal,
  LvZone,
} from '../../types';
import {
  LV_FREQUENCIES,
  LV_PHASES,
  LV_SHIFT_LABELS,
  LV_ZONES,
  formatDateKeyPT,
  getISOWeekKey,
  getTodayDateKey,
  shiftDateKey,
} from '../../data/lvSeedData';
import { generateId } from '../../data/ocrSeedData';
import { LvParallelAndReferenceView } from './LvParallelAndReferenceView';
import {
  RecencyStatus,
  getCheckpointStatus,
  getLvOverdueCount,
  matchManagerFromEmail,
} from './lvHelpers';
import { LvHeader } from './LvHeader';
import { LvHandoverCard } from './LvHandoverCard';
import { LvWeeklyGoalsCard } from './LvWeeklyGoalsCard';
import { LvCheckpointList, LvStateFilter } from './LvCheckpointList';
import { HistoryGroup, LvHistoryView } from './LvHistoryView';

export { getCheckpointStatus, getLvOverdueCount };
export type { RecencyStatus };

type LvSubTab = 'radar' | 'paralelo' | 'historico';

const PHASE_ORDER: Record<LvPhase, number> = {
  pre_turno: 0,
  turno: 1,
  pos_turno: 2,
};

const SHIFT_ORDER: LvShiftPeriod[] = ['almoco', 'jantar'];

interface LvModuleProps {
  lvState: LvModuleState;
  userEmail?: string | null;
  onUpdate: (updater: (prev: LvModuleState) => LvModuleState) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const LvModule: React.FC<LvModuleProps> = ({
  lvState,
  userEmail,
  onUpdate,
  onToast,
}) => {
  const todayKey = getTodayDateKey();
  const activeDate = lvState.dataAtiva || todayKey;
  const activeShift = lvState.turnoAtivo;
  const isToday = activeDate === todayKey;

  const [yActive, mActive, dActive] = activeDate.split('-').map(Number);
  const currentWeek = getISOWeekKey(
    new Date(
      yActive || new Date().getFullYear(),
      (mActive || 1) - 1,
      dActive || 1
    )
  );

  const [subTab, setSubTab] = useState<LvSubTab>('radar');
  const [phaseFilter, setPhaseFilter] = useState<'all' | LvPhase>('all');
  const [zoneFilter, setZoneFilter] = useState<'all' | LvZone>('all');
  const [stateFilter, setStateFilter] = useState<LvStateFilter>('all');
  const [onlyPending, setOnlyPending] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [showResolvedNotes, setShowResolvedNotes] = useState(false);

  const autoMatchedEmailRef = useRef<string | null>(null);
  useEffect(() => {
    if (!userEmail) return;
    if (autoMatchedEmailRef.current === userEmail) return;
    autoMatchedEmailRef.current = userEmail;

    const shiftKey = `${activeDate}_${activeShift}`;
    if (lvState.gerentePorTurno?.[shiftKey]) return;

    const matched = matchManagerFromEmail(
      userEmail,
      lvState.gerentesDisponiveis
    );
    if (matched && matched !== lvState.gerenteAtivo) {
      onUpdate((prev) => ({
        ...prev,
        gerenteAtivo: matched,
        gerentePorTurno: {
          ...(prev.gerentePorTurno || {}),
          [`${prev.dataAtiva || todayKey}_${prev.turnoAtivo}`]: matched,
        },
      }));
    }
  }, [
    userEmail,
    activeDate,
    activeShift,
    lvState.gerentePorTurno,
    lvState.gerentesDisponiveis,
    lvState.gerenteAtivo,
    todayKey,
    onUpdate,
  ]);

  // History filters
  const [histDateScope, setHistDateScope] = useState<'all' | 'active'>('all');
  const [histShiftFilter, setHistShiftFilter] = useState<'all' | LvShiftPeriod>(
    'all'
  );
  const [histZoneFilter, setHistZoneFilter] = useState<'all' | LvZone>('all');

  // Add manager inline
  const [addingManager, setAddingManager] = useState(false);
  const [newManagerName, setNewManagerName] = useState('');

  // Handover note draft
  const [noteDraft, setNoteDraft] = useState('');

  // Quick note/anomaly editor for a checkpoint
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [quickNote, setQuickNote] = useState('');
  const [quickFoto, setQuickFoto] = useState('');
  const [quickAnomalia, setQuickAnomalia] = useState(false);

  // Checkpoint CRUD modal
  const [cpModalOpen, setCpModalOpen] = useState(false);
  const [editingCp, setEditingCp] = useState<LvCheckpoint | null>(null);
  const [cpNome, setCpNome] = useState('');
  const [cpZona, setCpZona] = useState<LvZone>('Cozinha');
  const [cpFase, setCpFase] = useState<LvPhase>('pre_turno');
  const [cpFreq, setCpFreq] = useState<LvFrequencyHours>(8);
  const [cpNotas, setCpNotas] = useState('');

  // Weekly Goal CRUD modal
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<LvWeeklyGoal | null>(null);
  const [goalTitulo, setGoalTitulo] = useState('');
  const [goalZona, setGoalZona] = useState<LvZone>('Balneários');
  const [goalMeta, setGoalMeta] = useState(1);

  const nowMs = Date.now();
  const logs = lvState.logs || [];

  const shiftCountsForActiveDay = useMemo(() => {
    const map: Record<LvShiftPeriod, Set<string>> = {
      almoco: new Set(),
      jantar: new Set(),
    };
    for (const log of logs) {
      if (log.dataDia === activeDate && map[log.turno]) {
        map[log.turno].add(log.checkpointId);
      }
    }
    return {
      almoco: map.almoco.size,
      jantar: map.jantar.size,
    };
  }, [logs, activeDate]);

  const activeShiftLogsByCp = useMemo(() => {
    const map: Record<string, LvCheckLog> = {};
    for (const log of logs) {
      if (log.dataDia === activeDate && log.turno === activeShift) {
        const prev = map[log.checkpointId];
        if (
          !prev ||
          Date.parse(log.verificadoEm) > Date.parse(prev.verificadoEm)
        ) {
          map[log.checkpointId] = log;
        }
      }
    }
    return map;
  }, [logs, activeDate, activeShift]);

  const stats = useMemo(() => {
    let overdue = 0;
    let warning = 0;
    let ok = 0;
    let anomalies = 0;
    for (const cp of lvState.checkpoints) {
      const s = getCheckpointStatus(cp, nowMs);
      if (s.status === 'overdue') overdue++;
      else if (s.status === 'warning') warning++;
      else ok++;
      if (cp.comAnomalia) anomalies++;
    }
    return { overdue, warning, ok, anomalies };
  }, [lvState.checkpoints, nowMs]);

  const phaseStats = useMemo(() => {
    const res: Record<LvPhase, { total: number; done: number }> = {
      pre_turno: { total: 0, done: 0 },
      turno: { total: 0, done: 0 },
      pos_turno: { total: 0, done: 0 },
    };
    for (const cp of lvState.checkpoints) {
      const ph: LvPhase = cp.fase || 'turno';
      res[ph].total += 1;
      if (activeShiftLogsByCp[cp.id]) res[ph].done += 1;
    }
    return res;
  }, [lvState.checkpoints, activeShiftLogsByCp]);

  const sortedCheckpoints = useMemo(() => {
    return lvState.checkpoints
      .map((cp, idx) => ({ cp, idx, meta: getCheckpointStatus(cp, nowMs) }))
      .filter(({ cp, meta }) => {
        if (onlyPending && activeShiftLogsByCp[cp.id]) return false;
        if (phaseFilter !== 'all' && (cp.fase || 'turno') !== phaseFilter)
          return false;
        if (zoneFilter !== 'all' && cp.zona !== zoneFilter) return false;
        if (stateFilter === 'overdue' && meta.status !== 'overdue') return false;
        if (
          stateFilter === 'warning' &&
          meta.status !== 'warning' &&
          meta.status !== 'pending'
        )
          return false;
        if (stateFilter === 'anomaly' && !cp.comAnomalia) return false;
        return true;
      })
      .sort((a, b) => {
        const pa = PHASE_ORDER[a.cp.fase || 'turno'];
        const pb = PHASE_ORDER[b.cp.fase || 'turno'];
        if (pa !== pb) return pa - pb;
        if (a.cp.comAnomalia !== b.cp.comAnomalia)
          return a.cp.comAnomalia ? -1 : 1;
        if (b.meta.ratio !== a.meta.ratio) return b.meta.ratio - a.meta.ratio;
        return a.idx - b.idx;
      });
  }, [
    lvState.checkpoints,
    onlyPending,
    activeShiftLogsByCp,
    phaseFilter,
    zoneFilter,
    stateFilter,
    nowMs,
  ]);

  const pendingNotes = lvState.notasPassagem.filter((n) => !n.resolvida);
  const visibleNotes = showResolvedNotes ? lvState.notasPassagem : pendingNotes;

  const groupedHistory: HistoryGroup[] = useMemo(() => {
    const filtered = logs
      .filter((l) => {
        if (histDateScope === 'active' && l.dataDia !== activeDate) return false;
        if (histShiftFilter !== 'all' && l.turno !== histShiftFilter) return false;
        if (histZoneFilter !== 'all' && l.zona !== histZoneFilter) return false;
        return true;
      })
      .sort((a, b) => Date.parse(b.verificadoEm) - Date.parse(a.verificadoEm));

    const groups = new Map<string, HistoryGroup>();
    for (const l of filtered) {
      const key = `${l.dataDia}_${l.turno}`;
      if (!groups.has(key)) {
        groups.set(key, { key, dataDia: l.dataDia, turno: l.turno, items: [] });
      }
      groups.get(key)!.items.push(l);
    }

    return Array.from(groups.values()).sort((a, b) => {
      if (a.dataDia !== b.dataDia) return b.dataDia.localeCompare(a.dataDia);
      return SHIFT_ORDER.indexOf(b.turno) - SHIFT_ORDER.indexOf(a.turno);
    });
  }, [logs, histDateScope, histShiftFilter, histZoneFilter, activeDate]);

  const formatShortTime = (iso: string) => {
    const d = new Date(iso);
    const diffH = (nowMs - d.getTime()) / 3600000;
    if (diffH < 1) return `há ${Math.max(1, Math.round(diffH * 60))} min`;
    if (diffH < 24)
      return `há ${Math.round(diffH)}h (${d.toLocaleTimeString('pt-PT', {
        hour: '2-digit',
        minute: '2-digit',
      })})`;
    return (
      d.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' }) +
      ' ' +
      d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
    );
  };

  const switchDayShift = (nextDate: string, nextShift: LvShiftPeriod) => {
    onUpdate((prev) => {
      const key = `${nextDate}_${nextShift}`;
      const savedManager = prev.gerentePorTurno?.[key];
      return {
        ...prev,
        dataAtiva: nextDate,
        turnoAtivo: nextShift,
        gerenteAtivo: savedManager || prev.gerenteAtivo,
      };
    });
  };

  const handleAdvanceShift = () => {
    const idx = SHIFT_ORDER.indexOf(activeShift);
    if (idx < SHIFT_ORDER.length - 1) {
      const nextShift = SHIFT_ORDER[idx + 1];
      switchDayShift(activeDate, nextShift);
      onToast(
        'success',
        `Mudaste para ${formatDateKeyPT(activeDate)} · ${LV_SHIFT_LABELS[nextShift]}.`
      );
    } else {
      const nextDate = shiftDateKey(activeDate, 1);
      switchDayShift(nextDate, 'almoco');
      onToast(
        'success',
        `Mudaste para ${formatDateKeyPT(nextDate)} · ${LV_SHIFT_LABELS.almoco}.`
      );
    }
  };

  const handleChangeManager = (name: string) => {
    onUpdate((prev) => ({
      ...prev,
      gerenteAtivo: name,
      gerentePorTurno: {
        ...(prev.gerentePorTurno || {}),
        [`${prev.dataAtiva || todayKey}_${prev.turnoAtivo}`]: name,
      },
    }));
  };

  const handleAddManager = () => {
    const name = newManagerName.trim();
    if (!name) return;
    onUpdate((prev) => ({
      ...prev,
      gerenteAtivo: name,
      gerentesDisponiveis: prev.gerentesDisponiveis.includes(name)
        ? prev.gerentesDisponiveis
        : [...prev.gerentesDisponiveis, name],
      gerentePorTurno: {
        ...(prev.gerentePorTurno || {}),
        [`${prev.dataAtiva || todayKey}_${prev.turnoAtivo}`]: name,
      },
    }));
    setNewManagerName('');
    setAddingManager(false);
    onToast('success', `Gerente "${name}" definido para este turno.`);
  };

  const handleAddHandoverNote = () => {
    const text = noteDraft.trim();
    if (!text) return;
    onUpdate((prev) => ({
      ...prev,
      notasPassagem: [
        {
          id: generateId('note'),
          texto: text,
          autor: prev.gerenteAtivo,
          dataDia: prev.dataAtiva || todayKey,
          turno: prev.turnoAtivo,
          criadoEm: new Date().toISOString(),
          resolvida: false,
        },
        ...prev.notasPassagem,
      ],
    }));
    setNoteDraft('');
    onToast('success', 'Nota de passagem de turno registada.');
  };

  const handleToggleNoteResolved = (noteId: string) => {
    onUpdate((prev) => ({
      ...prev,
      notasPassagem: prev.notasPassagem.map((n) =>
        n.id === noteId
          ? {
              ...n,
              resolvida: !n.resolvida,
              resolvidaPor: !n.resolvida ? prev.gerenteAtivo : undefined,
              resolvidaEm: !n.resolvida ? new Date().toISOString() : undefined,
            }
          : n
      ),
    }));
  };

  const handleVerifyInShift = (cp: LvCheckpoint) => {
    const nowIso = new Date().toISOString();
    onUpdate((prev) => {
      const targetDate = prev.dataAtiva || todayKey;
      const targetShift = prev.turnoAtivo;
      const prevLogs = prev.logs || [];

      const newLog: LvCheckLog = {
        id: generateId('lvlog'),
        checkpointId: cp.id,
        checkpointNome: cp.nome,
        zona: cp.zona,
        dataDia: targetDate,
        turno: targetShift,
        gerente: prev.gerenteAtivo,
        verificadoEm: nowIso,
        nota: cp.notas || undefined,
        comAnomalia: cp.comAnomalia,
      };

      const nextLogs = [newLog, ...prevLogs];
      const countThisShift = new Set(
        nextLogs
          .filter((l) => l.dataDia === targetDate && l.turno === targetShift)
          .map((l) => l.checkpointId)
      ).size;

      const shouldUpdateGlobal =
        targetDate >= todayKey ||
        !cp.ultimaVerificacao ||
        targetDate > getTodayDateKey(new Date(cp.ultimaVerificacao));

      return {
        ...prev,
        gerentePorTurno: {
          ...(prev.gerentePorTurno || {}),
          [`${targetDate}_${targetShift}`]: prev.gerenteAtivo,
        },
        ultimoTurno: {
          gerente: prev.gerenteAtivo,
          turno: targetShift,
          dataHora: nowIso,
          pontosVerificados: countThisShift,
        },
        logs: nextLogs,
        checkpoints: prev.checkpoints.map((item) =>
          item.id === cp.id && shouldUpdateGlobal
            ? {
                ...item,
                ultimaVerificacao: nowIso,
                ultimoGerente: prev.gerenteAtivo,
              }
            : item
        ),
      };
    });
    onToast(
      'success',
      `Verificado em ${formatDateKeyPT(activeDate)} · ${LV_SHIFT_LABELS[activeShift]}.`
    );
  };

  const handleUndoInShift = (cpId: string) => {
    onUpdate((prev) => ({
      ...prev,
      logs: (prev.logs || []).filter(
        (l) =>
          !(
            l.checkpointId === cpId &&
            l.dataDia === (prev.dataAtiva || todayKey) &&
            l.turno === prev.turnoAtivo
          )
      ),
    }));
    onToast('success', 'Registo removido deste turno.');
  };

  const openQuickEdit = (cp: LvCheckpoint, presetAnomaly?: boolean) => {
    if (quickEditId === cp.id && presetAnomaly === undefined) {
      setQuickEditId(null);
      return;
    }
    setQuickEditId(cp.id);
    setQuickNote(cp.notas || '');
    setQuickFoto(cp.fotoLink || '');
    setQuickAnomalia(presetAnomaly !== undefined ? presetAnomaly : cp.comAnomalia);
  };

  const handleSaveQuickEdit = (cpId: string) => {
    onUpdate((prev) => ({
      ...prev,
      checkpoints: prev.checkpoints.map((cp) =>
        cp.id === cpId
          ? {
              ...cp,
              notas: quickNote.trim(),
              fotoLink: quickFoto.trim() || undefined,
              comAnomalia: quickAnomalia,
            }
          : cp
      ),
    }));
    setQuickEditId(null);
    onToast('success', 'Nota/estado atualizado.');
  };

  const openNewCpModal = () => {
    setEditingCp(null);
    setCpNome('');
    setCpZona('Cozinha');
    setCpFase(phaseFilter === 'all' ? 'pre_turno' : phaseFilter);
    setCpFreq(8);
    setCpNotas('');
    setCpModalOpen(true);
  };

  const openEditCpModal = (cp: LvCheckpoint) => {
    setEditingCp(cp);
    setCpNome(cp.nome);
    setCpZona(cp.zona);
    setCpFase(cp.fase || 'turno');
    setCpFreq(cp.frequenciaHoras);
    setCpNotas(cp.notas);
    setCpModalOpen(true);
  };

  const handleSaveCpModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpNome.trim()) return;
    if (editingCp) {
      onUpdate((prev) => ({
        ...prev,
        checkpoints: prev.checkpoints.map((cp) =>
          cp.id === editingCp.id
            ? {
                ...cp,
                nome: cpNome.trim(),
                zona: cpZona,
                fase: cpFase,
                frequenciaHoras: cpFreq,
                notas: cpNotas.trim(),
              }
            : cp
        ),
      }));
      onToast('success', 'Ponto da LV atualizado.');
    } else {
      const created: LvCheckpoint = {
        id: generateId('lv'),
        nome: cpNome.trim(),
        zona: cpZona,
        fase: cpFase,
        frequenciaHoras: cpFreq,
        ultimaVerificacao: null,
        ultimoGerente: null,
        notas: cpNotas.trim(),
        comAnomalia: false,
      };
      onUpdate((prev) => ({
        ...prev,
        checkpoints: [created, ...prev.checkpoints],
      }));
      onToast('success', 'Novo ponto adicionado à LV.');
    }
    setCpModalOpen(false);
  };

  const handleDeleteCp = (cp: LvCheckpoint) => {
    if (!window.confirm(`Apagar o ponto "${cp.nome}" da LV?`)) return;
    onUpdate((prev) => ({
      ...prev,
      checkpoints: prev.checkpoints.filter((c) => c.id !== cp.id),
    }));
    onToast('success', 'Ponto removido da LV.');
  };

  const handleCompleteGoal = (goalId: string) => {
    onUpdate((prev) => ({
      ...prev,
      objetivosSemanais: prev.objetivosSemanais.map((g) =>
        g.id === goalId
          ? {
              ...g,
              conclusoes: [
                ...g.conclusoes,
                {
                  id: generateId('cmp'),
                  weekKey: currentWeek,
                  gerente: prev.gerenteAtivo,
                  concluidoEm: new Date().toISOString(),
                },
              ],
            }
          : g
      ),
    }));
    onToast('success', 'Objetivo semanal registado como concluído!');
  };

  const openNewGoalModal = () => {
    setEditingGoal(null);
    setGoalTitulo('');
    setGoalZona('Balneários');
    setGoalMeta(1);
    setGoalModalOpen(true);
  };

  const openEditGoalModal = (g: LvWeeklyGoal) => {
    setEditingGoal(g);
    setGoalTitulo(g.titulo);
    setGoalZona(g.zona);
    setGoalMeta(g.metaSemanal);
    setGoalModalOpen(true);
  };

  const handleSaveGoalModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitulo.trim()) return;
    if (editingGoal) {
      onUpdate((prev) => ({
        ...prev,
        objetivosSemanais: prev.objetivosSemanais.map((g) =>
          g.id === editingGoal.id
            ? {
                ...g,
                titulo: goalTitulo.trim(),
                zona: goalZona,
                metaSemanal: Math.max(1, goalMeta),
              }
            : g
        ),
      }));
      onToast('success', 'Objetivo semanal atualizado.');
    } else {
      onUpdate((prev) => ({
        ...prev,
        objetivosSemanais: [
          ...prev.objetivosSemanais,
          {
            id: generateId('goal'),
            titulo: goalTitulo.trim(),
            zona: goalZona,
            metaSemanal: Math.max(1, goalMeta),
            conclusoes: [],
          },
        ],
      }));
      onToast('success', 'Objetivo semanal criado.');
    }
    setGoalModalOpen(false);
  };

  const handleDeleteGoal = (g: LvWeeklyGoal) => {
    if (!window.confirm(`Apagar o objetivo "${g.titulo}"?`)) return;
    onUpdate((prev) => ({
      ...prev,
      objetivosSemanais: prev.objetivosSemanais.filter((x) => x.id !== g.id),
    }));
  };

  const handleExportHistoryCSV = () => {
    const sep = ';';
    const header = [
      'Dia',
      'Turno',
      'Hora',
      'Ponto',
      'Zona',
      'Gerente',
      'Anomalia',
      'Nota',
    ];
    const rows = groupedHistory.flatMap((g) =>
      g.items.map((l) => [
        l.dataDia,
        LV_SHIFT_LABELS[l.turno],
        new Date(l.verificadoEm).toLocaleTimeString('pt-PT', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        l.checkpointNome,
        l.zona,
        l.gerente,
        l.comAnomalia ? 'Sim' : 'Não',
        (l.nota || '').replace(/[\r\n;]+/g, ' '),
      ])
    );
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.join(sep)).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lv-historico-${activeDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('success', 'Histórico da LV exportado em CSV.');
  };

  const handleCopyHistoryWhatsApp = async () => {
    const lines = ['*VOLTA DE GERENTE (LV) — HISTÓRICO*'];
    for (const g of groupedHistory.slice(0, 6)) {
      lines.push(
        `\n*${formatDateKeyPT(g.dataDia)} · ${LV_SHIFT_LABELS[g.turno]}* (${g.items.length} pontos)`
      );
      for (const l of g.items) {
        const flag = l.comAnomalia ? ' ⚠️' : ' ✅';
        lines.push(`•${flag} ${l.checkpointNome} — ${l.gerente}`);
      }
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onToast('success', 'Resumo da LV copiado para o WhatsApp.');
    } catch {
      onToast('error', 'Não foi possível copiar.');
    }
  };

  const handleCloseShiftWhatsApp = async () => {
    const shiftKey = `${activeDate}_${activeShift}`;
    const doneCount = shiftCountsForActiveDay[activeShift];
    const totalCount = lvState.checkpoints.length;
    const openAnomalies = lvState.checkpoints.filter((c) => c.comAnomalia);
    const openNotes = lvState.notasPassagem.filter((n) => !n.resolvida);
    const doneParallel = (lvState.planoParaleloPorTurno?.[shiftKey] || []).filter(
      (t) => t.concluida
    );
    const kpis = lvState.kpisPorTurno?.[shiftKey];

    const lines: string[] = [
      `*FECHO DE TURNO (LV) — ${formatDateKeyPT(activeDate)} · ${LV_SHIFT_LABELS[activeShift]}*`,
      `Gerente: *${lvState.gerenteAtivo}*`,
      `Checkpoints: *${doneCount}/${totalCount}* verificados`,
    ];

    if (kpis) {
      const kpiLines: string[] = [];
      if (kpis.atualAnualR2p?.trim() || kpis.objAnualR2p?.trim()) {
        kpiLines.push(
          `• R2P Anual: ${kpis.atualAnualR2p || '—'} (obj ${kpis.objAnualR2p || '—'})`
        );
      }
      if (kpis.atualAnualRush?.trim() || kpis.objAnualRush?.trim()) {
        kpiLines.push(
          `• Rush Anual: ${kpis.atualAnualRush || '—'} (obj ${kpis.objAnualRush || '—'})`
        );
      }
      if (kpis.atualTrimestreR2p?.trim() || kpis.objTrimestreR2p?.trim()) {
        kpiLines.push(
          `• R2P Trimestre: ${kpis.atualTrimestreR2p || '—'} (obj ${kpis.objTrimestreR2p || '—'})`
        );
      }
      if (
        kpis.atualDeliveryInexatidao?.trim() ||
        kpis.objDeliveryInexatidao?.trim()
      ) {
        kpiLines.push(
          `• Delivery Inex.: ${kpis.atualDeliveryInexatidao || '—'} (obj ${kpis.objDeliveryInexatidao || '—'})`
        );
      }
      if (kpiLines.length > 0) {
        lines.push('', '*KPIs do Turno:*', ...kpiLines);
      }
    }

    if (openAnomalies.length > 0) {
      lines.push('', `*Anomalias Abertas (${openAnomalies.length}):*`);
      for (const a of openAnomalies) {
        lines.push(`• ⚠️ ${a.nome} (${a.zona})${a.notas ? ` — ${a.notas}` : ''}`);
      }
    } else {
      lines.push('', '*Anomalias Abertas:* Nenhuma ✅');
    }

    if (openNotes.length > 0) {
      lines.push('', `*Notas de Passagem Pendentes (${openNotes.length}):*`);
      for (const n of openNotes) {
        lines.push(`• ${n.texto} (${n.autor})`);
      }
    }

    if (doneParallel.length > 0) {
      lines.push('', `*Plano Paralelo Concluído (${doneParallel.length}):*`);
      for (const t of doneParallel) {
        lines.push(`• ✅ ${t.tarefa}${t.executante ? ` (${t.executante})` : ''}`);
      }
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onToast('success', 'Resumo de fecho de turno copiado para o WhatsApp!');
    } catch {
      onToast('error', 'Não foi possível copiar para a área de transferência.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <LvHeader
        lvState={lvState}
        activeDate={activeDate}
        activeShift={activeShift}
        todayKey={todayKey}
        isToday={isToday}
        shiftCountsForActiveDay={shiftCountsForActiveDay}
        stats={stats}
        addingManager={addingManager}
        newManagerName={newManagerName}
        onAddingManagerChange={setAddingManager}
        onNewManagerNameChange={setNewManagerName}
        onSwitchDayShift={switchDayShift}
        onAdvanceShift={handleAdvanceShift}
        onChangeManager={handleChangeManager}
        onAddManager={handleAddManager}
        onCloseShiftWhatsApp={() => {
          void handleCloseShiftWhatsApp();
        }}
      />

      {/* Sub-tabs */}
      <nav className="inline-flex max-w-full flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white/80 p-1.5 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80">
        <button
          type="button"
          onClick={() => setSubTab('radar')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
            subTab === 'radar'
              ? 'bg-slate-900 text-white shadow-sm dark:bg-amber-500 dark:text-slate-950'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
          }`}
        >
          <Radar className="h-4 w-4" />
          Lista de Turno (Pré / Turno / Pós)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('paralelo')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
            subTab === 'paralelo'
              ? 'bg-slate-900 text-white shadow-sm dark:bg-amber-500 dark:text-slate-950'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Plano Paralelo, KPIs & Temperaturas
        </button>
        <button
          type="button"
          onClick={() => setSubTab('historico')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
            subTab === 'historico'
              ? 'bg-slate-900 text-white shadow-sm dark:bg-amber-500 dark:text-slate-950'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
          }`}
        >
          <History className="h-4 w-4" />
          Histórico por Dia / Turno
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              subTab === 'historico'
                ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {logs.length}
          </span>
        </button>
      </nav>

      {subTab === 'radar' && (
        <>
          <div className="grid gap-5 lg:grid-cols-12">
            <LvHandoverCard
              ultimoTurno={lvState.ultimoTurno}
              notasPassagem={lvState.notasPassagem}
              visibleNotes={visibleNotes}
              showResolvedNotes={showResolvedNotes}
              noteDraft={noteDraft}
              activeDate={activeDate}
              activeShift={activeShift}
              formatShortTime={formatShortTime}
              onToggleShowResolved={() => setShowResolvedNotes((v) => !v)}
              onNoteDraftChange={setNoteDraft}
              onAddNote={handleAddHandoverNote}
              onToggleNoteResolved={handleToggleNoteResolved}
            />

            <LvWeeklyGoalsCard
              goals={lvState.objetivosSemanais}
              currentWeek={currentWeek}
              onNewGoal={openNewGoalModal}
              onEditGoal={openEditGoalModal}
              onDeleteGoal={handleDeleteGoal}
              onCompleteGoal={handleCompleteGoal}
            />
          </div>

          <LvCheckpointList
            activeDate={activeDate}
            activeShift={activeShift}
            totalCheckpoints={lvState.checkpoints.length}
            shiftDoneCount={shiftCountsForActiveDay[activeShift]}
            phaseStats={phaseStats}
            sortedCheckpoints={sortedCheckpoints}
            activeShiftLogsByCp={activeShiftLogsByCp}
            onlyPending={onlyPending}
            stateFilter={stateFilter}
            zoneFilter={zoneFilter}
            phaseFilter={phaseFilter}
            quickEditId={quickEditId}
            quickNote={quickNote}
            quickFoto={quickFoto}
            quickAnomalia={quickAnomalia}
            onToggleOnlyPending={() => setOnlyPending((v) => !v)}
            onStateFilterChange={setStateFilter}
            onZoneFilterChange={setZoneFilter}
            onPhaseFilterChange={setPhaseFilter}
            onNewCp={openNewCpModal}
            onVerifyInShift={handleVerifyInShift}
            onUndoInShift={handleUndoInShift}
            onOpenQuickEdit={openQuickEdit}
            onCloseQuickEdit={() => setQuickEditId(null)}
            onQuickNoteChange={setQuickNote}
            onQuickFotoChange={setQuickFoto}
            onQuickAnomaliaChange={setQuickAnomalia}
            onSaveQuickEdit={handleSaveQuickEdit}
            onEditCp={openEditCpModal}
            onDeleteCp={handleDeleteCp}
          />
        </>
      )}

      {subTab === 'paralelo' && (
        <LvParallelAndReferenceView
          lvState={lvState}
          activeDate={activeDate}
          onUpdate={onUpdate}
        />
      )}

      {subTab === 'historico' && (
        <LvHistoryView
          activeDate={activeDate}
          groupedHistory={groupedHistory}
          histDateScope={histDateScope}
          histShiftFilter={histShiftFilter}
          histZoneFilter={histZoneFilter}
          onDateScopeChange={setHistDateScope}
          onShiftFilterChange={setHistShiftFilter}
          onZoneFilterChange={setHistZoneFilter}
          onCopyWhatsApp={() => {
            void handleCopyHistoryWhatsApp();
          }}
          onExportCSV={handleExportHistoryCSV}
          onOpenShift={(dataDia, turno) => {
            switchDayShift(dataDia, turno);
            setSubTab('radar');
          }}
        />
      )}

      {/* Modal: Criar/Editar Ponto LV */}
      {cpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveCpModal}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingCp ? 'Editar ponto da LV' : 'Novo ponto da LV'}
              </h3>
              <button
                type="button"
                onClick={() => setCpModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Nome do ponto
                </label>
                <input
                  type="text"
                  required
                  value={cpNome}
                  onChange={(e) => setCpNome(e.target.value)}
                  placeholder="Ex: Temperaturas arcas de apoio"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Fase
                  </label>
                  <select
                    value={cpFase}
                    onChange={(e) => setCpFase(e.target.value as LvPhase)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {LV_PHASES.map((ph) => (
                      <option key={ph.value} value={ph.value}>
                        {ph.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Zona
                  </label>
                  <select
                    value={cpZona}
                    onChange={(e) => setCpZona(e.target.value as LvZone)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {LV_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Frequência
                  </label>
                  <select
                    value={cpFreq}
                    onChange={(e) =>
                      setCpFreq(Number(e.target.value) as LvFrequencyHours)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {LV_FREQUENCIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Notas / instruções
                </label>
                <textarea
                  rows={2}
                  value={cpNotas}
                  onChange={(e) => setCpNotas(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCpModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Criar/Editar Objetivo Semanal */}
      {goalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveGoalModal}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingGoal
                  ? 'Editar objetivo semanal'
                  : 'Novo objetivo semanal'}
              </h3>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Título
                </label>
                <input
                  type="text"
                  required
                  value={goalTitulo}
                  onChange={(e) => setGoalTitulo(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Zona
                  </label>
                  <select
                    value={goalZona}
                    onChange={(e) => setGoalZona(e.target.value as LvZone)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {LV_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Meta / semana
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={goalMeta}
                    onChange={(e) => setGoalMeta(Number(e.target.value) || 1)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

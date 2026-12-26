import React, { useMemo, useState } from 'react';
import {
  Clock,
  Coffee,
  LogIn,
  LogOut,
  Play,
  Sparkles,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import {
  FormacoesModuleState,
  LvShiftPeriod,
  SkillLevel,
  TimeClockEntry,
} from '../../types';
import { LV_SHIFT_LABELS, getTodayDateKey } from '../../data/lvSeedData';
import { generateId } from '../../data/ocrSeedData';
import { LEVEL_META, isStaffTrainer } from '../formacoes/formacoesHelpers';

interface TimeClockAbsenceTabProps {
  picagens: TimeClockEntry[];
  formacoesState: FormacoesModuleState;
  activeShift: LvShiftPeriod;
  onUpdatePicagens: (next: TimeClockEntry[]) => void;
  onUpdateFormacoes: (
    updater: (prev: FormacoesModuleState) => FormacoesModuleState
  ) => void;
  onAssignStaffToStation: (
    shift: LvShiftPeriod,
    stationId: string,
    staffId: string
  ) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

function nowHHMM(): string {
  return new Date().toLocaleTimeString('pt-PT', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const TimeClockAbsenceTab: React.FC<TimeClockAbsenceTabProps> = ({
  picagens,
  formacoesState,
  activeShift,
  onUpdatePicagens,
  onUpdateFormacoes,
  onAssignStaffToStation,
  onToast,
}) => {
  const todayKey = getTodayDateKey();
  const [selectedStaffToPunch, setSelectedStaffToPunch] = useState(
    formacoesState.staff[0]?.id || ''
  );

  // Absence Simulator state
  const [absentStaffId, setAbsentStaffId] = useState(
    formacoesState.presentStaffIds[0] || formacoesState.staff[0]?.id || ''
  );
  const [absentStationId, setAbsentStationId] = useState(
    formacoesState.stations[0]?.id || ''
  );
  const [simShift, setSimShift] = useState<LvShiftPeriod>(activeShift);

  const todayEntries = useMemo(
    () => picagens.filter((p) => p.workDate === todayKey),
    [picagens, todayKey]
  );

  const summary = useMemo(() => {
    const active = todayEntries.filter((e) => e.status === 'ACTIVE').length;
    const onBreak = todayEntries.filter((e) => e.status === 'ON_BREAK').length;
    const completed = todayEntries.filter(
      (e) => e.status === 'COMPLETED'
    ).length;
    return { active, onBreak, completed };
  }, [todayEntries]);

  const handleImportPresentToClock = () => {
    if (formacoesState.presentStaffIds.length === 0) {
      onToast(
        'error',
        'Não há colaboradores marcados como presentes hoje em Formações.'
      );
      return;
    }
    const existingIds = new Set(todayEntries.map((e) => e.staffId));
    const hhmm = nowHHMM();
    const nowIso = new Date().toISOString();
    const added: TimeClockEntry[] = [];

    for (const id of formacoesState.presentStaffIds) {
      if (existingIds.has(id)) continue;
      const member = formacoesState.staff.find((s) => s.id === id);
      if (!member) continue;
      added.push({
        id: generateId('clk'),
        staffId: member.id,
        staffName: member.nome,
        workDate: todayKey,
        clockIn: hhmm,
        status: 'ACTIVE',
        updatedAt: nowIso,
      });
    }

    if (added.length === 0) {
      onToast('success', 'Todos os presentes já têm entrada registada hoje.');
      return;
    }
    onUpdatePicagens([...added, ...picagens]);
    onToast(
      'success',
      `${added.length} entrada(s) registadas a partir dos presentes no turno.`
    );
  };

  const handleManualClockIn = () => {
    const member = formacoesState.staff.find(
      (s) => s.id === selectedStaffToPunch
    );
    if (!member) return;
    if (todayEntries.some((e) => e.staffId === member.id)) {
      onToast('error', `${member.nome} já tem picagem iniciada hoje.`);
      return;
    }
    const entry: TimeClockEntry = {
      id: generateId('clk'),
      staffId: member.id,
      staffName: member.nome,
      workDate: todayKey,
      clockIn: nowHHMM(),
      status: 'ACTIVE',
      updatedAt: new Date().toISOString(),
    };
    onUpdatePicagens([entry, ...picagens]);
    if (!formacoesState.presentStaffIds.includes(member.id)) {
      onUpdateFormacoes((prev) => ({
        ...prev,
        presentStaffIds: [...prev.presentStaffIds, member.id],
      }));
    }
    onToast('success', `Entrada de ${member.nome} registada.`);
  };

  const handleAction = (
    entryId: string,
    action: 'BREAK_START' | 'BREAK_END' | 'CLOCK_OUT'
  ) => {
    const hhmm = nowHHMM();
    const nowIso = new Date().toISOString();
    onUpdatePicagens(
      picagens.map((item) => {
        if (item.id !== entryId) return item;
        if (action === 'BREAK_START') {
          return {
            ...item,
            breakStart: hhmm,
            status: 'ON_BREAK',
            updatedAt: nowIso,
          };
        }
        if (action === 'BREAK_END') {
          return {
            ...item,
            breakEnd: hhmm,
            status: 'ACTIVE',
            updatedAt: nowIso,
          };
        }
        return {
          ...item,
          clockOut: hhmm,
          status: 'COMPLETED',
          updatedAt: nowIso,
        };
      })
    );
  };

  // McEscala Absence Simulator engine
  const simResult = useMemo(() => {
    const absentMember = formacoesState.staff.find(
      (s) => s.id === absentStaffId
    );
    const station = formacoesState.stations.find(
      (st) => st.id === absentStationId
    );
    if (!absentMember || !station) return null;

    const presentSet = new Set(formacoesState.presentStaffIds);

    // Option A: Internal shift reassignment (present today, not absent, level >= 2)
    const internalCandidates = formacoesState.staff
      .filter(
        (m) =>
          m.id !== absentMember.id &&
          presentSet.has(m.id) &&
          (m.skills[station.id] ?? 0) >= 2
      )
      .sort(
        (a, b) => (b.skills[station.id] ?? 0) - (a.skills[station.id] ?? 0)
      );

    // Option B: Call-in off-shift collaborator qualified in station (not present today, level >= 2)
    const callInCandidates = formacoesState.staff
      .filter(
        (m) =>
          m.id !== absentMember.id &&
          !presentSet.has(m.id) &&
          (m.skills[station.id] ?? 0) >= 2
      )
      .sort(
        (a, b) => (b.skills[station.id] ?? 0) - (a.skills[station.id] ?? 0)
      );

    // Option C: Present official trainer + trainee backup
    const presentTrainers = formacoesState.staff.filter(
      (m) =>
        m.id !== absentMember.id && presentSet.has(m.id) && isStaffTrainer(m)
    );
    const presentBackups = formacoesState.staff.filter(
      (m) =>
        m.id !== absentMember.id &&
        presentSet.has(m.id) &&
        !isStaffTrainer(m) &&
        (m.skills[station.id] ?? 0) === 1
    );

    return {
      absentMember,
      station,
      internalCandidates: internalCandidates.slice(0, 3),
      callInCandidates: callInCandidates.slice(0, 4),
      presentTrainers,
      presentBackups: presentBackups.slice(0, 2),
    };
  }, [absentStaffId, absentStationId, formacoesState]);

  const applyReplacement = (replacementId: string, markPresent: boolean) => {
    const rep = formacoesState.staff.find((s) => s.id === replacementId);
    const st = formacoesState.stations.find((s) => s.id === absentStationId);
    if (!rep || !st) return;

    onUpdateFormacoes((prev) => {
      let nextPresent = prev.presentStaffIds.filter(
        (id) => id !== absentStaffId
      );
      if (markPresent && !nextPresent.includes(replacementId)) {
        nextPresent = [...nextPresent, replacementId];
      }
      return {
        ...prev,
        presentStaffIds: nextPresent,
      };
    });

    onAssignStaffToStation(simShift, st.id, rep.id);
    onToast(
      'success',
      `Solução aplicada: ${rep.nome} cobre ${st.nome} (${LV_SHIFT_LABELS[simShift]}).`
    );
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Picagens & Controlo de Pausas */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Clock className="h-5 w-5 text-sky-500" />
              Picagens & Controlo de Pausas do Turno (McEscala)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acompanha quem está em linha e quem está em pausa de refeição para não acumular pausas antes do pico.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
              {summary.active} em linha
            </span>
            <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
              {summary.onBreak} em pausa
            </span>
            <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {summary.completed} saíram
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={handleImportPresentToClock}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            <Users className="h-3.5 w-3.5" />
            Dar Entrada a Todos os Presentes ({formacoesState.presentStaffIds.length})
          </button>

          <div className="flex items-center gap-1.5">
            <select
              value={selectedStaffToPunch}
              onChange={(e) => setSelectedStaffToPunch(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {formacoesState.staff.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleManualClockIn}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <LogIn className="h-3.5 w-3.5 text-emerald-600" />
              Registar Entrada
            </button>
          </div>
        </div>

        {todayEntries.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Sem picagens registadas hoje ({todayKey}).
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {todayEntries.map((entry) => (
              <div
                key={entry.id}
                className={`flex flex-col justify-between rounded-xl border p-3 ${
                  entry.status === 'ON_BREAK'
                    ? 'border-amber-300 bg-amber-50/50 dark:border-amber-500/40 dark:bg-amber-500/10'
                    : entry.status === 'ACTIVE'
                      ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-500/30 dark:bg-emerald-500/5'
                      : 'border-slate-200 bg-slate-50/60 opacity-75 dark:border-slate-800 dark:bg-slate-800/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {entry.staffName}
                    </div>
                    <div className="font-mono-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Entrada: {entry.clockIn || '—'}
                      {entry.breakStart
                        ? ` · Pausa: ${entry.breakStart}–${entry.breakEnd || '...'}`
                        : ''}
                      {entry.clockOut ? ` · Saída: ${entry.clockOut}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePicagens(
                        picagens.filter((p) => p.id !== entry.id)
                      )
                    }
                    className="rounded p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {entry.status !== 'COMPLETED' && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {entry.status === 'ACTIVE' && !entry.breakStart && (
                      <button
                        type="button"
                        onClick={() => handleAction(entry.id, 'BREAK_START')}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                      >
                        <Coffee className="h-3 w-3" />
                        Iniciar Pausa
                      </button>
                    )}
                    {entry.status === 'ON_BREAK' && (
                      <button
                        type="button"
                        onClick={() => handleAction(entry.id, 'BREAK_END')}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                      >
                        <Play className="h-3 w-3" />
                        Fim de Pausa
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleAction(entry.id, 'CLOCK_OUT')}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <LogOut className="h-3 w-3" />
                      Saída
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Simulador Inteligente de Faltas (McEscala Absence Simulator) */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <UserMinus className="h-5 w-5 text-rose-500" />
            Simulador Inteligente de Faltas (McEscala)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Simula uma falta de última hora e descobre imediatamente quem pode cobrir o posto com base na Matriz de Competências.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Quem faltou / vai sair?
            </label>
            <select
              value={absentStaffId}
              onChange={(e) => setAbsentStaffId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {formacoesState.staff.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                  {formacoesState.presentStaffIds.includes(m.id)
                    ? ' (No turno)'
                    : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Posto a cobrir no pico
            </label>
            <select
              value={absentStationId}
              onChange={(e) => setAbsentStationId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {formacoesState.stations.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Turno afetado
            </label>
            <select
              value={simShift}
              onChange={(e) => setSimShift(e.target.value as LvShiftPeriod)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="almoco">Almoço</option>
              <option value="jantar">Jantar</option>
            </select>
          </div>
        </div>

        {simResult && (
          <div className="grid gap-3 md:grid-cols-3">
            {/* Option A: Reassign inside shift */}
            <div className="flex flex-col justify-between rounded-2xl border border-sky-200 bg-sky-50/40 p-4 dark:border-sky-500/30 dark:bg-sky-500/10">
              <div>
                <span className="rounded-full bg-sky-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                  OPÇÃO A · Custo 0€
                </span>
                <h3 className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                  Reposicionar dentro do turno
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Colaboradores já presentes hoje com nível Autónomo/Confiança em{' '}
                  <strong>{simResult.station.nome}</strong>:
                </p>

                <div className="mt-3 space-y-1.5">
                  {simResult.internalCandidates.length === 0 ? (
                    <p className="text-xs italic text-slate-400">
                      Nenhum presente autónomo disponível neste posto.
                    </p>
                  ) : (
                    simResult.internalCandidates.map((m) => {
                      const lvl = (m.skills[simResult.station.id] ??
                        0) as SkillLevel;
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-white p-2 text-xs ring-1 ring-sky-200/80 dark:bg-slate-900 dark:ring-sky-500/30"
                        >
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">
                              {m.nome}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {LEVEL_META[lvl].short}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => applyReplacement(m.id, false)}
                            className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-500"
                          >
                            Aplicar
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Option B: Call in off-shift qualified */}
            <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <div>
                <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                  OPÇÃO B · Reforço Externo
                </span>
                <h3 className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                  Chamar colaborador qualificado
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Fora do turno atual mas com domínio comprovado de{' '}
                  <strong>{simResult.station.nome}</strong>:
                </p>

                <div className="mt-3 space-y-1.5">
                  {simResult.callInCandidates.length === 0 ? (
                    <p className="text-xs italic text-slate-400">
                      Sem colaboradores fora de turno com nível ≥ 2 registado.
                    </p>
                  ) : (
                    simResult.callInCandidates.map((m) => {
                      const lvl = (m.skills[simResult.station.id] ??
                        0) as SkillLevel;
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-white p-2 text-xs ring-1 ring-emerald-200/80 dark:bg-slate-900 dark:ring-emerald-500/30"
                        >
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">
                              {m.nome}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {LEVEL_META[lvl].short}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => applyReplacement(m.id, true)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                          >
                            <UserCheck className="h-3 w-3" />
                            Chamar
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Option C: Assisted pair with official Trainer */}
            <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/40 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
              <div>
                <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                  OPÇÃO C · Cobertura + Treino
                </span>
                <h3 className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                  Emparelhar com Treinador Oficial
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Usa um Treinador oficial presente para supervisionar o posto:
                </p>

                <div className="mt-3 space-y-2 text-xs">
                  {simResult.presentTrainers.length === 0 ? (
                    <p className="italic text-slate-400">
                      Nenhum dos 6 Treinadores oficiais está marcado presente neste turno.
                    </p>
                  ) : (
                    simResult.presentTrainers.map((tr) => (
                      <div
                        key={tr.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white p-2 ring-1 ring-amber-200/80 dark:bg-slate-900 dark:ring-amber-500/30"
                      >
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            {tr.nome}
                          </div>
                          <div className="text-[10px] text-amber-700 dark:text-amber-300">
                            Treinador Oficial
                            {simResult.presentBackups[0]
                              ? ` + ${simResult.presentBackups[0].nome}`
                              : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => applyReplacement(tr.id, false)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                        >
                          <Sparkles className="h-3 w-3" />
                          Alocar
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

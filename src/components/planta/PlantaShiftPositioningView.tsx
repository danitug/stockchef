import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  MapPin,
  RotateCcw,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  FormacoesModuleState,
  LvShiftPeriod,
  PlantaPoint,
  SkillLevel,
  StaffMember,
} from '../../types';
import { LV_SHIFT_LABELS } from '../../data/lvSeedData';
import { LEVEL_META, isStaffTrainer } from '../formacoes/formacoesHelpers';

interface PlantaShiftPositioningViewProps {
  formacoesState: FormacoesModuleState;
  defaultShift: LvShiftPeriod;
  imageSrc: string;
  stationPins: Record<string, PlantaPoint>;
  shiftAssignments: Record<LvShiftPeriod, Record<string, string[]>>;
  onUpdateShiftAssignments: (
    shift: LvShiftPeriod,
    nextMap: Record<string, string[]>
  ) => void;
  onUpdateFormacoes: (
    updater: (prev: FormacoesModuleState) => FormacoesModuleState
  ) => void;
  onJumpToPlacePins: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const PlantaShiftPositioningView: React.FC<
  PlantaShiftPositioningViewProps
> = ({
  formacoesState,
  defaultShift,
  imageSrc,
  stationPins,
  shiftAssignments,
  onUpdateShiftAssignments,
  onUpdateFormacoes,
  onJumpToPlacePins,
  onToast,
}) => {
  const [shift, setShift] = useState<LvShiftPeriod>(defaultShift);
  const [pickedStaffId, setPickedStaffId] = useState<string | null>(null);
  const [showPresenceSelector, setShowPresenceSelector] = useState(false);

  const stations = useMemo(
    () =>
      [...formacoesState.stations].sort((a, b) => a.prioridade - b.prioridade),
    [formacoesState.stations]
  );

  const staffById = useMemo(() => {
    const map: Record<string, StaffMember> = {};
    for (const m of formacoesState.staff) map[m.id] = m;
    return map;
  }, [formacoesState.staff]);

  const presentSet = useMemo(
    () => new Set(formacoesState.presentStaffIds),
    [formacoesState.presentStaffIds]
  );

  const presentStaff = useMemo(
    () => formacoesState.staff.filter((m) => presentSet.has(m.id)),
    [formacoesState.staff, presentSet]
  );

  const currentMap = shiftAssignments[shift] || {};

  // Clean out deleted/absent staff visually while keeping assigned lookup fast
  const stationAssignmentMeta = useMemo(() => {
    return stations.map((st) => {
      const assignedIds = (currentMap[st.id] || []).filter((id) =>
        Boolean(staffById[id])
      );
      const members = assignedIds.map((id) => staffById[id]);
      const hasTrainer = members.some((m) => isStaffTrainer(m));
      const riskyMembers = members.filter(
        (m) => (m.skills[st.id] ?? 0) <= 1 && !isStaffTrainer(m)
      );
      const hasBottleneckRisk = riskyMembers.length > 0 && !hasTrainer;
      return {
        station: st,
        members,
        hasTrainer,
        riskyMembers,
        hasBottleneckRisk,
      };
    });
  }, [stations, currentMap, staffById]);

  const assignedStationByStaff = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const { station, members } of stationAssignmentMeta) {
      for (const m of members) {
        if (!map[m.id]) map[m.id] = [];
        map[m.id].push(station.nome);
      }
    }
    return map;
  }, [stationAssignmentMeta]);

  const riskAlerts = useMemo(
    () => stationAssignmentMeta.filter((s) => s.hasBottleneckRisk),
    [stationAssignmentMeta]
  );

  const assignPickedToStation = (stationId: string) => {
    if (!pickedStaffId) return;
    const member = staffById[pickedStaffId];
    if (!member) return;

    // Remove from any other station first so 1 person = 1 primary peak station (unless clicked on same station -> unassign)
    const next: Record<string, string[]> = {};
    let wasAlreadyHere = false;
    for (const st of stations) {
      const cur = currentMap[st.id] || [];
      if (st.id === stationId && cur.includes(pickedStaffId)) {
        wasAlreadyHere = true;
      }
      next[st.id] = cur.filter((id) => id !== pickedStaffId);
    }

    if (!wasAlreadyHere) {
      next[stationId] = [...(next[stationId] || []), pickedStaffId];
      const stName =
        stations.find((s) => s.id === stationId)?.nome || 'Posto';
      onToast('success', `${member.nome} posicionado(a) em ${stName}.`);
    } else {
      onToast('success', `${member.nome} removido(a) do posto.`);
    }

    onUpdateShiftAssignments(shift, next);
    setPickedStaffId(null);
  };

  const removeStaffFromStation = (stationId: string, staffId: string) => {
    const next: Record<string, string[]> = {
      ...currentMap,
      [stationId]: (currentMap[stationId] || []).filter((id) => id !== staffId),
    };
    onUpdateShiftAssignments(shift, next);
  };

  const handleAutoPosition = () => {
    if (presentStaff.length === 0) {
      onToast(
        'error',
        'Seleciona primeiro quem está presente neste turno para gerar o posicionamento.'
      );
      setShowPresenceSelector(true);
      return;
    }

    const next: Record<string, string[]> = {};
    for (const st of stations) next[st.id] = [];

    const remaining = [...presentStaff];
    const takeBest = (
      predicate: (m: StaffMember) => boolean,
      stationId: string
    ): StaffMember | null => {
      let bestIdx = -1;
      let bestScore = -999;
      for (let i = 0; i < remaining.length; i++) {
        const cand = remaining[i];
        if (!predicate(cand)) continue;
        const lvl = cand.skills[stationId] ?? 0;
        // Keep official trainers slightly conserved in pass 1 if non-trainers with level >=2 exist
        const score = lvl * 10 - (isStaffTrainer(cand) ? 3 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) return null;
      return remaining.splice(bestIdx, 1)[0];
    };

    // Pass 1: Anchor each station with an Autonomous (2) or Confiança (3) member
    for (const st of stations) {
      if (remaining.length === 0) break;
      const anchor = takeBest((m) => (m.skills[st.id] ?? 0) >= 2, st.id);
      if (anchor) {
        next[st.id].push(anchor.id);
      }
    }

    // Pass 2: Place remaining official trainers on uncovered stations or where trainees can pair
    const emptyStations = stations.filter((st) => next[st.id].length === 0);
    for (const st of emptyStations) {
      const tr = takeBest((m) => isStaffTrainer(m), st.id);
      if (tr) next[st.id].push(tr.id);
    }

    // Pass 3: Pair trainees (level 0/1) onto stations that ALREADY have an official trainer!
    const remainingCopy = [...remaining];
    for (const member of remainingCopy) {
      const isTr = isStaffTrainer(member);
      if (isTr) continue;

      // Prefer a station where member is level 1/0 AND an official trainer is already assigned
      const trainerStation = stations.find((st) => {
        const lvl = member.skills[st.id] ?? 0;
        const hasTr = next[st.id].some(
          (id) => staffById[id] && isStaffTrainer(staffById[id])
        );
        return lvl <= 1 && hasTr && next[st.id].length < 3;
      });

      if (trainerStation) {
        next[trainerStation.id].push(member.id);
        const idx = remaining.findIndex((r) => r.id === member.id);
        if (idx !== -1) remaining.splice(idx, 1);
      }
    }

    // Pass 4: Assign anyone still remaining to their strongest / least crowded station
    while (remaining.length > 0) {
      const member = remaining.shift()!;
      const bestStation = [...stations].sort((a, b) => {
        const countDiff = next[a.id].length - next[b.id].length;
        if (countDiff !== 0) return countDiff;
        const lvlDiff = (member.skills[b.id] ?? 0) - (member.skills[a.id] ?? 0);
        if (lvlDiff !== 0) return lvlDiff;
        return a.prioridade - b.prioridade;
      })[0];
      if (bestStation) {
        next[bestStation.id].push(member.id);
      }
    }

    onUpdateShiftAssignments(shift, next);
    onToast(
      'success',
      `Posicionamento automático gerado para ${LV_SHIFT_LABELS[shift]} (${presentStaff.length} colaboradores).`
    );
  };

  const handleClearShift = () => {
    onUpdateShiftAssignments(shift, {});
    setPickedStaffId(null);
    onToast('success', `Posicionamento de ${LV_SHIFT_LABELS[shift]} limpo.`);
  };

  const handleCopyWhatsApp = async () => {
    const lines: string[] = [
      `📍 *POSICIONAMENTO DE PICO — ${LV_SHIFT_LABELS[shift].toUpperCase()}*`,
      '',
    ];
    for (const { station, members, hasBottleneckRisk } of stationAssignmentMeta) {
      if (members.length === 0) {
        lines.push(`• *${station.nome}*: —`);
      } else {
        const names = members
          .map((m) => {
            const lvl = (m.skills[station.id] ?? 0) as SkillLevel;
            if (isStaffTrainer(m)) return `${m.nome} (Treinador)`;
            if (lvl <= 1) return `${m.nome} (Nív.${lvl})`;
            return m.nome;
          })
          .join(', ');
        lines.push(
          `• *${station.nome}*: ${names}${hasBottleneckRisk ? ' ⚠️' : ''}`
        );
      }
    }
    if (riskAlerts.length > 0) {
      lines.push(
        '',
        `⚠️ *Atenção*: ${riskAlerts.length} posto(s) com formando sem Treinador oficial ao lado.`
      );
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onToast('success', 'Posicionamento copiado para colar no WhatsApp!');
    } catch {
      onToast('error', 'Não foi possível copiar para a área de transferência.');
    }
  };

  const togglePresentStaff = (staffId: string) => {
    onUpdateFormacoes((prev) => {
      const exists = prev.presentStaffIds.includes(staffId);
      return {
        ...prev,
        presentStaffIds: exists
          ? prev.presentStaffIds.filter((id) => id !== staffId)
          : [...prev.presentStaffIds, staffId],
      };
    });
  };

  const placedPinsCount = stations.filter((s) =>
    Boolean(stationPins[s.id])
  ).length;

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Users className="h-5 w-5 text-amber-500" />
            Posicionamento do Turno na Planta (Pico)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Clica num colaborador presente e depois num posto (no mapa ou nos cartões) para o posicionar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Shift selector */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            {(['almoco', 'jantar'] as LvShiftPeriod[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setShift(s)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  shift === s
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {LV_SHIFT_LABELS[s]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAutoPosition}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-xs transition hover:bg-amber-400"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Auto-Posicionar Pico
          </button>

          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500"
          >
            <Copy className="h-3.5 w-3.5" />
            WhatsApp
          </button>

          <button
            type="button"
            onClick={handleClearShift}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpar
          </button>
        </div>
      </div>

      {/* Bottleneck / Unsupervised Trainee Warning Banner */}
      {riskAlerts.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <div className="space-y-1">
            <div className="font-extrabold">
              Alerta de Pico: {riskAlerts.length} posto(s) com colaborador nível 0/1 sem Treinador oficial ao lado!
            </div>
            <div className="flex flex-wrap gap-2">
              {riskAlerts.map(({ station, riskyMembers }) => (
                <span
                  key={station.id}
                  className="rounded-lg bg-white/80 px-2 py-0.5 font-semibold text-rose-800 ring-1 ring-rose-200 dark:bg-slate-900/70 dark:text-rose-200 dark:ring-rose-500/30"
                >
                  {station.nome}: {riskyMembers.map((m) => m.nome).join(', ')}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Present Staff Bank */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <span>
              Equipa Presente ({presentStaff.length}/{formacoesState.staff.length})
            </span>
            {pickedStaffId && staffById[pickedStaffId] && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                A posicionar: {staffById[pickedStaffId].nome} — clica num posto!
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowPresenceSelector((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <UserPlus className="h-3.5 w-3.5" />
            {showPresenceSelector ? 'Fechar Seleção de Presenças' : 'Editar Presentes no Turno'}
          </button>
        </div>

        {showPresenceSelector && (
          <div className="mb-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/50">
            <p className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Marca quem está presente hoje:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {formacoesState.staff.map((m) => {
                const isPres = presentSet.has(m.id);
                return (
                  <button
                    key={`pres-${m.id}`}
                    type="button"
                    onClick={() => togglePresentStaff(m.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      isPres
                        ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                    }`}
                  >
                    {isPres && <CheckCircle2 className="h-3 w-3" />}
                    <span>{m.nome}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {presentStaff.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Ainda ninguém marcado como presente. Clica em “Editar Presentes no Turno” acima (ou importa a foto do horário no Assistente IA).
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {presentStaff.map((member) => {
              const isPicked = pickedStaffId === member.id;
              const assignedStations = assignedStationByStaff[member.id] || [];
              const trainer = isStaffTrainer(member);
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() =>
                    setPickedStaffId((prev) =>
                      prev === member.id ? null : member.id
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    isPicked
                      ? 'bg-amber-500 text-slate-950 shadow-sm ring-2 ring-amber-300'
                      : assignedStations.length > 0
                        ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-300 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/40'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>{member.nome}</span>
                  {trainer && (
                    <span className="rounded bg-amber-200/80 px-1 text-[9px] font-extrabold text-amber-950 dark:bg-purple-500/30 dark:text-purple-200">
                      Treinador
                    </span>
                  )}
                  {assignedStations.length > 0 && (
                    <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                      {assignedStations[0]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Floor Plan Map with Assigned People per Station Pin */}
      {placedPinsCount > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-900 shadow-md dark:border-slate-800">
          <div className="relative w-full select-none">
            <img
              src={imageSrc}
              alt="Planta — Posicionamento de Turno"
              draggable={false}
              className="block h-auto w-full select-none opacity-90"
            />
            <div className="pointer-events-none absolute inset-0">
              {stationAssignmentMeta.map(
                ({ station, members, hasBottleneckRisk }) => {
                  const pt = stationPins[station.id];
                  if (!pt) return null;
                  const toneClass = hasBottleneckRisk
                    ? 'bg-rose-600 text-white ring-2 ring-white'
                    : members.length > 0
                      ? 'bg-emerald-600 text-white ring-2 ring-white'
                      : 'bg-slate-800/90 text-slate-200 ring-2 ring-white/70';

                  return (
                    <button
                      key={`pos-pin-${station.id}`}
                      type="button"
                      style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                      onClick={() => assignPickedToStation(station.id)}
                      className={`pointer-events-auto absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 transition-transform duration-150 hover:z-30 hover:scale-105 ${
                        pickedStaffId ? 'cursor-copy' : 'cursor-pointer'
                      }`}
                    >
                      <div
                        className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold shadow-xl ${toneClass} ${
                          pickedStaffId ? 'ring-4 ring-amber-400' : ''
                        }`}
                      >
                        {hasBottleneckRisk && (
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                        )}
                        <span>{station.nome}</span>
                        <span className="rounded-full bg-black/25 px-1.5 text-[10px]">
                          {members.length}
                        </span>
                      </div>
                      {members.length > 0 && (
                        <div className="flex max-w-[165px] flex-wrap justify-center gap-0.5 rounded-lg bg-slate-950/85 px-1.5 py-1 text-[9px] font-bold text-white shadow-md backdrop-blur-xs">
                          {members.map((m) => (
                            <span
                              key={m.id}
                              className="truncate rounded bg-white/15 px-1 py-0.5"
                            >
                              {m.nome.split(' ')[0]}
                              {isStaffTrainer(m) ? ' ★' : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-amber-600" />
            <span>
              Queres ver as pessoas posicionadas diretamente em cima da planta? Coloca primeiro as bolinhas dos postos em “Postos · Confiança → Ver no Mapa”.
            </span>
          </div>
          <button
            type="button"
            onClick={onJumpToPlacePins}
            className="rounded-xl bg-amber-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-amber-400"
          >
            Ir para Postos · Confiança
          </button>
        </div>
      )}

      {/* Station Cards Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stationAssignmentMeta.map(
          ({ station, members, hasBottleneckRisk }) => (
            <div
              key={station.id}
              onClick={() => {
                if (pickedStaffId) assignPickedToStation(station.id);
              }}
              className={`flex flex-col justify-between rounded-2xl border p-3.5 shadow-xs transition ${
                hasBottleneckRisk
                  ? 'border-rose-300 bg-rose-50/50 dark:border-rose-500/40 dark:bg-rose-500/10'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              } ${
                pickedStaffId
                  ? 'cursor-pointer ring-2 ring-amber-400/60 hover:border-amber-400'
                  : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                    {station.nome}
                  </h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      members.length > 0
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {members.length} pessoa{members.length === 1 ? '' : 's'}
                  </span>
                </div>

                {hasBottleneckRisk && (
                  <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    Formando sem Treinador oficial
                  </p>
                )}

                <div className="mt-3 space-y-1.5">
                  {members.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-200 py-3 text-center text-[11px] text-slate-400 dark:border-slate-700 dark:text-slate-500">
                      {pickedStaffId
                        ? 'Clica aqui para colocar'
                        : 'Sem ninguém atribuído'}
                    </p>
                  ) : (
                    members.map((m) => {
                      const lvl = (m.skills[station.id] ?? 0) as SkillLevel;
                      const meta = LEVEL_META[lvl];
                      const trainer = isStaffTrainer(m);
                      return (
                        <div
                          key={m.id}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center justify-between gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800/80"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1 truncate font-bold text-slate-900 dark:text-white">
                              <span className="truncate">{m.nome}</span>
                              {trainer && (
                                <span className="shrink-0 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-extrabold text-amber-800 dark:bg-purple-500/25 dark:text-purple-200">
                                  Treinador
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">
                              {meta.short}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              removeStaffFromStation(station.id, m.id)
                            }
                            className="rounded-md p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20"
                            title="Remover do posto"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};

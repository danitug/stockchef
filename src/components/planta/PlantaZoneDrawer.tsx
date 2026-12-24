import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Package,
  Snowflake,
  Target,
  X,
} from 'lucide-react';
import {
  FormacoesModuleState,
  LvCheckLog,
  LvCheckpoint,
  LvModuleState,
  SkillLevel,
  TrainingSessionLog,
} from '../../types';
import { getISOWeekKey, getTodayDateKey } from '../../data/lvSeedData';
import { generateId } from '../../data/ocrSeedData';
import { TrainingSuggestion } from '../formacoes/formacoesHelpers';
import { ZoneSummary } from './plantaHelpers';

interface PlantaZoneDrawerProps {
  summary: ZoneSummary | null;
  lvState: LvModuleState;
  formacoesState: FormacoesModuleState;
  onClose: () => void;
  onUpdateLv: (updater: (prev: LvModuleState) => LvModuleState) => void;
  onUpdateFormacoes: (
    updater: (prev: FormacoesModuleState) => FormacoesModuleState
  ) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const SKILL_LABELS: Record<SkillLevel, string> = {
  0: '0 · Sem formação',
  1: '1 · Em formação',
  2: '2 · Autónomo',
  3: '3 · Treinador',
};

export const PlantaZoneDrawer: React.FC<PlantaZoneDrawerProps> = ({
  summary,
  lvState,
  formacoesState,
  onClose,
  onUpdateLv,
  onUpdateFormacoes,
  onToast,
}) => {
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [activeTraining, setActiveTraining] =
    useState<TrainingSuggestion | null>(null);
  const [trainTrainerId, setTrainTrainerId] = useState('');
  const [trainNewLevel, setTrainNewLevel] = useState<SkillLevel>(1);
  const [trainNote, setTrainNote] = useState('');

  if (!summary) return null;

  const { zone } = summary;
  const todayKey = getTodayDateKey();
  const currentWeek = getISOWeekKey();

  const handleVerifyCheckpoint = (cp: LvCheckpoint) => {
    const nowIso = new Date().toISOString();
    const noteText =
      noteDrafts[cp.id] !== undefined ? noteDrafts[cp.id].trim() : cp.notas;

    onUpdateLv((prev) => {
      const targetDate = prev.dataAtiva || todayKey;
      const targetShift = prev.turnoAtivo;
      const newLog: LvCheckLog = {
        id: generateId('lvlog'),
        checkpointId: cp.id,
        checkpointNome: cp.nome,
        zona: cp.zona,
        dataDia: targetDate,
        turno: targetShift,
        gerente: prev.gerenteAtivo,
        verificadoEm: nowIso,
        nota: noteText || undefined,
        comAnomalia: cp.comAnomalia,
      };
      const nextLogs = [newLog, ...(prev.logs || [])];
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
          item.id === cp.id
            ? {
                ...item,
                notas: noteText,
                ...(shouldUpdateGlobal
                  ? {
                      ultimaVerificacao: nowIso,
                      ultimoGerente: prev.gerenteAtivo,
                    }
                  : {}),
              }
            : item
        ),
      };
    });
    onToast('success', `"${cp.nome}" verificado por ${lvState.gerenteAtivo}.`);
  };

  const handleToggleAnomaly = (cp: LvCheckpoint) => {
    onUpdateLv((prev) => ({
      ...prev,
      checkpoints: prev.checkpoints.map((item) =>
        item.id === cp.id ? { ...item, comAnomalia: !item.comAnomalia } : item
      ),
    }));
  };

  const handleSaveNote = (cp: LvCheckpoint) => {
    const val = (noteDrafts[cp.id] ?? cp.notas).trim();
    onUpdateLv((prev) => ({
      ...prev,
      checkpoints: prev.checkpoints.map((item) =>
        item.id === cp.id ? { ...item, notas: val } : item
      ),
    }));
    onToast('success', `Nota guardada em "${cp.nome}".`);
  };

  const handleCompleteGoal = (goalId: string, titulo: string) => {
    const nowIso = new Date().toISOString();
    onUpdateLv((prev) => ({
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
                  concluidoEm: nowIso,
                },
              ],
            }
          : g
      ),
    }));
    onToast('success', `Objetivo "${titulo}" concluído nesta semana!`);
  };

  const openTrainingForm = (s: TrainingSuggestion) => {
    setActiveTraining(s);
    setTrainTrainerId(s.trainers[0]?.member.id || '');
    setTrainNewLevel(Math.min(3, s.currentLevel + 1) as SkillLevel);
    setTrainNote('');
  };

  const handleSaveTraining = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTraining) return;
    const nowIso = new Date().toISOString();
    const { formando, station, currentLevel } = activeTraining;

    onUpdateFormacoes((prev) => {
      const entry: TrainingSessionLog = {
        id: generateId('log'),
        dataHora: nowIso,
        stationId: station.id,
        formandoId: formando.id,
        treinadorId: trainTrainerId || null,
        nivelAnterior: currentLevel,
        nivelNovo: trainNewLevel,
        nota: trainNote.trim(),
      };
      return {
        ...prev,
        staff: prev.staff.map((m) =>
          m.id === formando.id
            ? {
                ...m,
                skills: { ...m.skills, [station.id]: trainNewLevel },
                lastTrainedByStation: {
                  ...m.lastTrainedByStation,
                  [station.id]: nowIso,
                },
                skillNotes: trainNote.trim()
                  ? { ...m.skillNotes, [station.id]: trainNote.trim() }
                  : m.skillNotes,
              }
            : m
        ),
        history: [entry, ...prev.history],
      };
    });

    onToast(
      'success',
      `Formação de ${formando.nome} em ${station.nome} registada!`
    );
    setActiveTraining(null);
  };

  const badgeTone =
    summary.severity === 'red'
      ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
      : summary.severity === 'yellow'
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
        : summary.severity === 'blue'
          ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300';

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-extrabold text-slate-900 dark:text-white">
              {zone.nome}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeTone}`}
              >
                {summary.statusLabel}
              </span>
              {zone.lvZona && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  LV: {zone.lvZona}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Fechar painel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* LV Checkpoints */}
          {zone.lvZona && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <ClipboardCheck className="h-4 w-4 text-amber-500" />
                Pontos LV ({summary.checkpoints.length})
              </div>

              {summary.checkpoints.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Sem pontos de verificação atribuídos a “{zone.lvZona}”.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {summary.checkpoints.map(({ cp, status, label }) => {
                    const noteVal =
                      noteDrafts[cp.id] !== undefined
                        ? noteDrafts[cp.id]
                        : cp.notas;
                    const borderClass =
                      status === 'overdue' || cp.comAnomalia
                        ? 'border-rose-200 bg-rose-50/40 dark:border-rose-500/30 dark:bg-rose-500/5'
                        : status === 'warning'
                          ? 'border-amber-200 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-500/5'
                          : status === 'pending'
                            ? 'border-slate-200 bg-slate-50/80 dark:border-slate-700 dark:bg-slate-800/60'
                            : 'border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/50';
                    return (
                      <div
                        key={cp.id}
                        className={`rounded-xl border p-3 ${borderClass}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              {cp.nome}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {label}
                              {cp.ultimoGerente ? ` · ${cp.ultimoGerente}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleAnomaly(cp)}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                              cp.comAnomalia
                                ? 'bg-rose-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-600 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <AlertTriangle className="h-3 w-3" />
                            Anomalia
                          </button>
                        </div>

                        <div className="mt-2.5 flex gap-1.5">
                          <input
                            type="text"
                            value={noteVal}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [cp.id]: e.target.value,
                              }))
                            }
                            placeholder="Nota breve..."
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                          {noteVal !== cp.notas && (
                            <button
                              type="button"
                              onClick={() => handleSaveNote(cp)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              Guardar
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleVerifyCheckpoint(cp)}
                          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Verificar Agora
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Weekly Goals */}
          {summary.weeklyGoals.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Target className="h-4 w-4 text-purple-500" />
                Objetivos Semanais ({currentWeek})
              </div>
              <div className="space-y-2">
                {summary.weeklyGoals.map(({ goal, doneCount, isPending }) => (
                  <div
                    key={goal.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {goal.titulo}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Progresso: {doneCount}/{goal.metaSemanal} esta semana
                      </div>
                    </div>
                    {isPending ? (
                      <button
                        type="button"
                        onClick={() => handleCompleteGoal(goal.id, goal.titulo)}
                        className="shrink-0 rounded-lg bg-purple-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-purple-500"
                      >
                        Concluir esta semana
                      </button>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Feito
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Formações do Turno */}
          {zone.formacaoPostos && zone.formacaoPostos.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <GraduationCap className="h-4 w-4 text-sky-500" />
                Formações do Turno
              </div>

              {summary.trainingSuggestions.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Sem sugestões de treino ativas hoje para os postos desta zona.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {summary.trainingSuggestions.map((s) => {
                    const isOpen =
                      activeTraining?.formando.id === s.formando.id &&
                      activeTraining?.station.id === s.station.id;
                    return (
                      <div
                        key={`${s.formando.id}-${s.station.id}`}
                        className="rounded-xl border border-sky-200 bg-sky-50/50 p-3 dark:border-sky-500/30 dark:bg-sky-500/10"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              Treinar: {s.formando.nome}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                              Posto: <strong>{s.station.nome}</strong> · Nível{' '}
                              {s.currentLevel}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {s.trainers.length > 0
                                ? `Treinador: ${s.trainers[0].member.nome}`
                                : 'Sem treinador presente no turno'}
                            </div>
                          </div>
                        </div>

                        {!isOpen ? (
                          <button
                            type="button"
                            onClick={() => openTrainingForm(s)}
                            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500"
                          >
                            <GraduationCap className="h-3.5 w-3.5" />
                            Registar Formação Hoje
                          </button>
                        ) : (
                          <form
                            onSubmit={handleSaveTraining}
                            className="mt-3 space-y-2 rounded-lg border border-sky-200 bg-white p-2.5 dark:border-sky-500/30 dark:bg-slate-900"
                          >
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="mb-0.5 block text-[10px] font-bold text-slate-500">
                                  Novo Nível
                                </label>
                                <select
                                  value={trainNewLevel}
                                  onChange={(e) =>
                                    setTrainNewLevel(
                                      Number(e.target.value) as SkillLevel
                                    )
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                                >
                                  {([0, 1, 2, 3] as SkillLevel[]).map((lvl) => (
                                    <option key={lvl} value={lvl}>
                                      {SKILL_LABELS[lvl]}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="mb-0.5 block text-[10px] font-bold text-slate-500">
                                  Treinador
                                </label>
                                <select
                                  value={trainTrainerId}
                                  onChange={(e) =>
                                    setTrainTrainerId(e.target.value)
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                                >
                                  <option value="">Sem treinador</option>
                                  {formacoesState.staff
                                    .filter((m) => m.id !== s.formando.id)
                                    .map((m) => (
                                      <option key={m.id} value={m.id}>
                                        {m.nome}
                                      </option>
                                    ))}
                                </select>
                              </div>
                            </div>
                            <input
                              type="text"
                              value={trainNote}
                              onChange={(e) => setTrainNote(e.target.value)}
                              placeholder="Observação rápida..."
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setActiveTraining(null)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                              >
                                Cancelar
                              </button>
                              <button
                                type="submit"
                                className="rounded-lg bg-sky-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-sky-500"
                              >
                                Guardar
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* StockChef */}
          {zone.stockChefCategorias && zone.stockChefCategorias.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Package className="h-4 w-4 text-amber-500" />
                Alertas StockChef
              </div>

              {summary.freezerAlerts.length > 0 && (
                <div className="space-y-2">
                  {summary.freezerAlerts.map(({ product, proj }) => (
                    <div
                      key={product.id}
                      className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 dark:border-rose-500/30 dark:bg-rose-500/10"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-200">
                        <Snowflake className="h-3.5 w-3.5" />
                        {product.nome}
                      </div>
                      <div className="mt-0.5 text-[11px] text-rose-700 dark:text-rose-300">
                        Ocupação: <strong>{Math.round(proj.ocupacaoArcaPct)}%</strong>{' '}
                        · Reabastecer{' '}
                        <strong>{proj.vezesStockagem.toFixed(1)}×</strong> no turno
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {summary.missingContainers.map((c) => (
                <div
                  key={c.container.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs dark:border-amber-500/30 dark:bg-amber-500/10"
                >
                  <div className="font-bold text-amber-900 dark:text-amber-200">
                    Recipiente: {c.container.nome}
                  </div>
                  <div className="mt-0.5 text-[11px] text-amber-800 dark:text-amber-300">
                    {c.aComprarCaixas > 0 && `Faltam ${c.aComprarCaixas} caixas`}
                    {c.aComprarCaixas > 0 && c.aComprarTampas > 0 && ' · '}
                    {c.aComprarTampas > 0 && `Faltam ${c.aComprarTampas} tampas`}
                  </div>
                </div>
              ))}

              {summary.missingGuns.map((g) => (
                <div
                  key={g.gun.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs dark:border-amber-500/30 dark:bg-amber-500/10"
                >
                  <div className="font-bold text-amber-900 dark:text-amber-200">
                    Pistola: {g.gun.nome}
                  </div>
                  <div className="mt-0.5 text-[11px] text-amber-800 dark:text-amber-300">
                    Falta{g.aComprar > 1 ? 'm' : ''} {g.aComprar} unidade
                    {g.aComprar > 1 ? 's' : ''}
                  </div>
                </div>
              ))}

              {summary.freezerAlerts.length === 0 &&
                summary.missingContainers.length === 0 &&
                summary.missingGuns.length === 0 && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                    Sem alertas de stock ou arcas nesta zona.
                  </p>
                )}
            </section>
          )}
        </div>
      </aside>
    </div>
  );
};

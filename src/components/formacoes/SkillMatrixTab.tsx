import React from 'react';
import { Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import {
  FormacoesModuleState,
  SkillLevel,
  StaffMember,
  TrainingStation,
} from '../../types';
import { LEVEL_META, isStaffTrainer } from './formacoesHelpers';

interface SkillMatrixTabProps {
  state: FormacoesModuleState;
  matrixStaff: StaffMember[];
  onlyPresent: boolean;
  onToggleOnlyPresent: () => void;
  newStaffName: string;
  onNewStaffNameChange: (val: string) => void;
  newStaffIsNew: boolean;
  onNewStaffIsNewChange: (val: boolean) => void;
  newStationName: string;
  onNewStationNameChange: (val: string) => void;
  onAddStaff: (e: React.FormEvent) => void;
  onDeleteStaff: (member: StaffMember) => void;
  onAddStation: (e: React.FormEvent) => void;
  onDeleteStation: (station: TrainingStation) => void;
  onCycleSkillLevel: (staffId: string, stationId: string) => void;
}

export const SkillMatrixTab: React.FC<SkillMatrixTabProps> = ({
  state,
  matrixStaff,
  onlyPresent,
  onToggleOnlyPresent,
  newStaffName,
  onNewStaffNameChange,
  newStaffIsNew,
  onNewStaffIsNewChange,
  newStationName,
  onNewStationNameChange,
  onAddStaff,
  onDeleteStaff,
  onAddStation,
  onDeleteStation,
  onCycleSkillLevel,
}) => {
  return (
    <div className="space-y-4">
      {/* Legend + CRUD */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onToggleOnlyPresent}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                onlyPresent
                  ? 'bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Só presentes hoje
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  onlyPresent
                    ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {state.presentStaffIds.length}
              </span>
            </button>
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              Clica numa célula para mudar o nível:
            </span>
            {([0, 1, 2, 3] as SkillLevel[]).map((lvl) => (
              <span
                key={lvl}
                className={`rounded-full px-2.5 py-0.5 font-bold ${LEVEL_META[lvl].badgeClass}`}
              >
                {lvl} = {LEVEL_META[lvl].label}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <form onSubmit={onAddStaff} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newStaffName}
                onChange={(e) => onNewStaffNameChange(e.target.value)}
                placeholder="Novo funcionário..."
                className="w-36 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <label className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={newStaffIsNew}
                  onChange={(e) => onNewStaffIsNewChange(e.target.checked)}
                />
                Novo
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>

            <form onSubmit={onAddStation} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newStationName}
                onChange={(e) => onNewStationNameChange(e.target.value)}
                placeholder="Novo posto..."
                className="w-32 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Posto
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Matrix table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800">
                <th className="sticky left-0 top-0 z-30 bg-slate-50 px-4 py-3 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  Funcionário
                </th>
                {state.stations.map((st) => (
                  <th
                    key={st.id}
                    className="sticky top-0 z-20 bg-slate-50 px-2 py-3 text-center dark:bg-slate-800"
                  >
                    <div className="flex items-center justify-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                      <span>{st.nome}</span>
                      {state.stations.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteStation(st)}
                          title={`Remover ${st.nome}`}
                          className="text-slate-300 hover:text-rose-500 dark:text-slate-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </th>
                ))}
                <th className="sticky top-0 z-20 bg-slate-50 px-3 py-3 text-center font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  Ação
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {matrixStaff.length === 0 ? (
                <tr>
                  <td
                    colSpan={state.stations.length + 2}
                    className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    Nenhum colaborador marcado como presente hoje. Marca a equipa no separador “Plano do Turno de Hoje”.
                  </td>
                </tr>
              ) : (
                matrixStaff.map((member) => (
                  <tr
                    key={member.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                  >
                    <td className="sticky left-0 z-10 bg-white px-4 py-2.5 font-semibold text-slate-900 dark:bg-slate-900 dark:text-white">
                      <div className="flex items-center gap-1.5">
                        <span>{member.nome}</span>
                        {isStaffTrainer(member) && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-purple-500/25 dark:text-purple-200">
                            Treinador
                          </span>
                        )}
                        {member.novoNaEquipa && (
                          <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-bold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                            Novo
                          </span>
                        )}
                      </div>
                    </td>
                    {state.stations.map((st) => {
                      const lvl = (member.skills[st.id] ?? 0) as SkillLevel;
                      const meta = LEVEL_META[lvl];
                      return (
                        <td key={st.id} className="px-1.5 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => onCycleSkillLevel(member.id, st.id)}
                            title={`${member.nome} · ${st.nome}: ${meta.label} (clica para mudar)`}
                            className={`w-full rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${meta.cellClass}`}
                          >
                            {meta.short}
                          </button>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteStaff(member)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20"
                        title="Remover funcionário"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/80 dark:border-slate-700 dark:bg-slate-800/50">
                <td className="sticky left-0 z-10 bg-slate-50 px-4 py-3 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Cobertura por posto
                </td>
                {state.stations.map((st) => {
                  const trainers = state.staff.filter(
                    (s) => (s.skills[st.id] ?? 0) === 3
                  ).length;
                  const auto = state.staff.filter(
                    (s) => (s.skills[st.id] ?? 0) >= 2
                  ).length;
                  const learning = state.staff.filter(
                    (s) => (s.skills[st.id] ?? 0) === 1
                  ).length;
                  const fragile = auto <= 2;
                  return (
                    <td
                      key={st.id}
                      className="px-2 py-2.5 text-center text-[10px]"
                    >
                      <div
                        className={`font-bold ${
                          fragile
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {auto} aut. ({trainers} tr.)
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {learning} em form.
                      </div>
                    </td>
                  );
                })}
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
};

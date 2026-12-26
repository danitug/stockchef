import {
  FormacoesModuleState,
  SkillLevel,
  StaffMember,
  TrainingStation,
} from '../../types';
import { isDefaultTrainerName } from '../../data/formacoesSeedData';

export function isStaffTrainer(member: StaffMember): boolean {
  return typeof member.treinador === 'boolean'
    ? member.treinador
    : isDefaultTrainerName(member.nome);
}

export const LEVEL_META: Record<
  SkillLevel,
  { label: string; short: string; cellClass: string; badgeClass: string }
> = {
  0: {
    label: 'Sem formação',
    short: '0 · Sem',
    cellClass:
      'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700',
    badgeClass:
      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
  1: {
    label: 'Em formação',
    short: '1 · A formar',
    cellClass:
      'bg-sky-100 text-sky-800 ring-1 ring-sky-200 hover:bg-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/40',
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
  },
  2: {
    label: 'Autónomo',
    short: '2 · Autónomo',
    cellClass:
      'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-500/40',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  3: {
    label: 'Confiança',
    short: '3 · Confiança',
    cellClass:
      'bg-amber-100 text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200 dark:bg-purple-500/25 dark:text-purple-200 dark:ring-purple-500/40',
    badgeClass:
      'bg-amber-100 text-amber-900 dark:bg-purple-500/25 dark:text-purple-200',
  },
};

export interface TrainingSuggestion {
  formando: StaffMember;
  station: TrainingStation;
  currentLevel: SkillLevel;
  trainers: Array<{ member: StaffMember; level: SkillLevel }>;
  daysSinceLast: number | null;
  note: string;
}

export function buildTrainingSuggestions(
  state: FormacoesModuleState
): TrainingSuggestion[] {
  const presentSet = new Set(state.presentStaffIds);
  const presentStaff = state.staff.filter((s) => presentSet.has(s.id));
  if (presentStaff.length === 0) return [];

  const nowMs = Date.now();
  const candidates: Array<TrainingSuggestion & { score: number }> = [];

  for (const member of presentStaff) {
    for (const station of state.stations) {
      const level = (member.skills[station.id] ?? 0) as SkillLevel;
      if (level >= 2) continue;

      const trainers = presentStaff
        .filter((other) => other.id !== member.id && isStaffTrainer(other))
        .map((other) => ({
          member: other,
          level: (other.skills[station.id] ?? 0) as SkillLevel,
        }))
        .sort((a, b) => b.level - a.level);

      const lastIso = member.lastTrainedByStation?.[station.id];
      const daysSinceLast = lastIso
        ? Math.floor((nowMs - Date.parse(lastIso)) / (24 * 3600 * 1000))
        : null;

      // Scoring: Em formação (1) closer to autonomous comes first, plus New staff, plus longer gap, plus trainer availability
      let score = 0;
      if (level === 1) score += 40;
      if (member.novoNaEquipa) score += 20;
      if (daysSinceLast !== null) score += Math.min(25, daysSinceLast);
      else score += 12;
      if (trainers.length > 0) score += 18;
      score += Math.max(0, 10 - station.prioridade);

      candidates.push({
        formando: member,
        station,
        currentLevel: level,
        trainers,
        daysSinceLast,
        note: member.skillNotes?.[station.id] || '',
        score,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  // Pick up to 1 top suggestion per trainee first (plus keep 1 without-trainer alert visible if present)
  const usedTrainees = new Set<string>();
  const picked: TrainingSuggestion[] = [];

  for (const c of candidates) {
    if (picked.length >= 6) break;
    if (usedTrainees.has(c.formando.id)) continue;
    usedTrainees.add(c.formando.id);
    picked.push(c);
  }

  // If no picked item shows a "sem treinador" case, include top one if any exists for transparency
  if (!picked.some((p) => p.trainers.length === 0)) {
    const noTrainer = candidates.find(
      (c) =>
        c.trainers.length === 0 &&
        c.currentLevel === 1 &&
        !picked.some(
          (p) => p.formando.id === c.formando.id && p.station.id === c.station.id
        )
    );
    if (noTrainer && picked.length < 6) {
      picked.push(noTrainer);
    }
  }

  return picked;
}

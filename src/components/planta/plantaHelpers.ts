import {
  LvCheckpoint,
  LvModuleState,
  LvWeeklyGoal,
  PlantaZone,
} from '../../types';
import { getISOWeekKey } from '../../data/lvSeedData';
import { RecencyStatus, getCheckpointStatus } from '../lv/lvHelpers';

export type ZoneSeverity = 'red' | 'yellow' | 'green';

export interface ZoneCheckpointItem {
  cp: LvCheckpoint;
  status: RecencyStatus;
  label: string;
  ratio: number;
}

export interface ZoneWeeklyGoalItem {
  goal: LvWeeklyGoal;
  doneCount: number;
  isPending: boolean;
}

export interface ZoneSummary {
  zone: PlantaZone;
  // LV
  checkpoints: ZoneCheckpointItem[];
  overdueCount: number;
  warningCount: number;
  anomalyCount: number;
  urgentCheckpoints: ZoneCheckpointItem[];
  hasHandoverNote: boolean;
  // Objetivos Semanais LV
  weeklyGoals: ZoneWeeklyGoalItem[];
  pendingGoals: ZoneWeeklyGoalItem[];
  // Estado visual LV
  severity: ZoneSeverity;
  badgeText: string;
  statusLabel: string;
  isLvPending: boolean;
}

export function computeZoneSummary(
  zone: PlantaZone,
  lvState: LvModuleState,
  nowMs: number
): ZoneSummary {
  const currentWeek = getISOWeekKey(new Date(nowMs));

  // LV checkpoints
  const checkpoints: ZoneCheckpointItem[] = zone.lvZona
    ? lvState.checkpoints
        .filter((cp) => cp.zona === zone.lvZona)
        .map((cp) => {
          const meta = getCheckpointStatus(cp, nowMs);
          return {
            cp,
            status: meta.status,
            label: meta.label,
            ratio: meta.ratio,
          };
        })
        .sort((a, b) => {
          if (a.cp.comAnomalia !== b.cp.comAnomalia) {
            return a.cp.comAnomalia ? -1 : 1;
          }
          if (b.ratio !== a.ratio) return b.ratio - a.ratio;
          return a.cp.nome.localeCompare(b.cp.nome);
        })
    : [];

  const overdueCount = checkpoints.filter((c) => c.status === 'overdue').length;
  const warningCount = checkpoints.filter(
    (c) => c.status === 'warning' || c.status === 'pending'
  ).length;
  const anomalyCount = checkpoints.filter((c) => c.cp.comAnomalia).length;
  const lvCriticalCount = checkpoints.filter(
    (c) => c.status === 'overdue' || c.cp.comAnomalia
  ).length;
  const urgentCheckpoints = checkpoints
    .filter(
      (c) =>
        c.status === 'overdue' ||
        c.cp.comAnomalia ||
        c.status === 'warning' ||
        c.status === 'pending'
    )
    .slice(0, 2);

  // Handover notes: check if any unresolved note exists in LV
  const unresolvedNotes = lvState.notasPassagem.filter((n) => !n.resolvida);
  const zoneKeywords = [
    zone.nome,
    zone.lvZona || '',
    zone.nome.split(/[\s/]+/)[0] || '',
  ]
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 4);
  const hasHandoverNote =
    zone.lvZona !== undefined &&
    unresolvedNotes.some((n) => {
      const txt = n.texto.toLowerCase();
      return zoneKeywords.some((kw) => txt.includes(kw));
    });

  // Weekly goals
  const weeklyGoals: ZoneWeeklyGoalItem[] = zone.lvZona
    ? lvState.objetivosSemanais
        .filter((g) => g.zona === zone.lvZona)
        .map((goal) => {
          const doneCount = goal.conclusoes.filter(
            (c) => c.weekKey === currentWeek
          ).length;
          return {
            goal,
            doneCount,
            isPending: doneCount < goal.metaSemanal,
          };
        })
    : [];
  const pendingGoals = weeklyGoals.filter((g) => g.isPending);

  // Determine visual severity based on LV state
  let severity: ZoneSeverity = 'green';
  let badgeText = '✓';
  let statusLabel = zone.lvZona ? 'LV em dia' : 'Sem LV';

  if (lvCriticalCount > 0) {
    severity = 'red';
    badgeText = `${lvCriticalCount}!`;
    const parts: string[] = [];
    if (overdueCount > 0) parts.push(`${overdueCount} em atraso`);
    if (anomalyCount > 0) {
      parts.push(`${anomalyCount} anomalia${anomalyCount > 1 ? 's' : ''}`);
    }
    statusLabel = parts.join(' · ') || `${lvCriticalCount} crítico`;
  } else if (warningCount > 0) {
    severity = 'yellow';
    badgeText = `${warningCount}`;
    statusLabel = `${warningCount} pendente${warningCount > 1 ? 's' : ''}`;
  }

  const isLvPending = lvCriticalCount > 0 || warningCount > 0;

  return {
    zone,
    checkpoints,
    overdueCount,
    warningCount,
    anomalyCount,
    urgentCheckpoints,
    hasHandoverNote,
    weeklyGoals,
    pendingGoals,
    severity,
    badgeText,
    statusLabel,
    isLvPending,
  };
}

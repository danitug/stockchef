import {
  ContainerAggregation,
  FormacoesModuleState,
  GunAggregation,
  LvCheckpoint,
  LvModuleState,
  LvWeeklyGoal,
  PlantaZone,
  ProductConfig,
  ProductProjection,
} from '../../types';
import { getISOWeekKey } from '../../data/lvSeedData';
import { RecencyStatus, getCheckpointStatus } from '../lv/lvHelpers';
import {
  TrainingSuggestion,
  buildTrainingSuggestions,
} from '../formacoes/formacoesHelpers';

export type PlantaLayer = 'all' | 'lv' | 'formacoes' | 'stockchef';
export type ZoneSeverity = 'red' | 'yellow' | 'blue' | 'green';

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

export interface ZoneStockFreezerAlert {
  product: ProductConfig;
  proj: ProductProjection;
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
  // Objetivos Semanais
  weeklyGoals: ZoneWeeklyGoalItem[];
  pendingGoals: ZoneWeeklyGoalItem[];
  // Formações
  trainingSuggestions: TrainingSuggestion[];
  // StockChef
  freezerItems: ZoneStockFreezerAlert[];
  freezerAlerts: ZoneStockFreezerAlert[];
  missingContainers: ContainerAggregation[];
  missingGuns: GunAggregation[];
  stockCriticalCount: number;
  stockWarningCount: number;
  // Estado visual (conforme camada ativa)
  severity: ZoneSeverity;
  badgeText: string;
  statusLabel: string;
  isLvPending: boolean;
}

export function computeZoneSummary(
  zone: PlantaZone,
  lvState: LvModuleState,
  formacoesState: FormacoesModuleState,
  products: ProductConfig[],
  projections: Record<string, ProductProjection>,
  containerAggs: ContainerAggregation[],
  gunAggs: GunAggregation[],
  layer: PlantaLayer,
  nowMs: number,
  allSuggestions?: TrainingSuggestion[]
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

  // Formações
  const suggestions = allSuggestions ?? buildTrainingSuggestions(formacoesState);
  const linkedPostos = (zone.formacaoPostos || []).map((p) => p.toLowerCase());
  const trainingSuggestions =
    linkedPostos.length > 0
      ? suggestions.filter((s) => {
          const idMatch = linkedPostos.includes(s.station.id.toLowerCase());
          const nameMatch = linkedPostos.includes(s.station.nome.toLowerCase());
          return idMatch || nameMatch;
        })
      : [];

  // StockChef
  const cats = new Set(zone.stockChefCategorias || []);
  const freezerItems: ZoneStockFreezerAlert[] = cats.has('congelados')
    ? products
        .filter((p) => p.ativo && p.category === 'congelado' && projections[p.id])
        .map((product) => ({ product, proj: projections[product.id] }))
        .sort((a, b) => Number(b.proj.alertaArca) - Number(a.proj.alertaArca))
    : [];
  const freezerAlerts = freezerItems.filter((item) => item.proj.alertaArca);
  const missingContainers = cats.has('recipientes')
    ? containerAggs.filter((c) => c.aComprarCaixas > 0 || c.aComprarTampas > 0)
    : [];
  const missingGuns = cats.has('pistolas')
    ? gunAggs.filter((g) => g.aComprar > 0)
    : [];

  const stockCriticalCount = freezerAlerts.length;
  const stockWarningCount = missingContainers.length + missingGuns.length;

  // Determine visual severity based on active layer
  let severity: ZoneSeverity = 'green';
  let badgeText = 'OK';
  let statusLabel = 'Em dia';

  if (layer === 'lv') {
    if (lvCriticalCount > 0) {
      severity = 'red';
      badgeText = `${lvCriticalCount}!`;
      const parts: string[] = [];
      if (overdueCount > 0) parts.push(`${overdueCount} em atraso`);
      if (anomalyCount > 0) parts.push(`${anomalyCount} anomalia${anomalyCount > 1 ? 's' : ''}`);
      statusLabel = parts.join(' · ') || `${lvCriticalCount} crítico`;
    } else if (warningCount > 0) {
      severity = 'yellow';
      badgeText = `${warningCount}`;
      statusLabel = `${warningCount} pendente${warningCount > 1 ? 's' : ''}`;
    } else {
      severity = 'green';
      badgeText = '✓';
      statusLabel = zone.lvZona ? 'LV em dia' : 'Sem LV';
    }
  } else if (layer === 'formacoes') {
    if (trainingSuggestions.length > 0) {
      severity = 'blue';
      badgeText = `${trainingSuggestions.length}`;
      statusLabel = `${trainingSuggestions.length} treino${trainingSuggestions.length > 1 ? 's' : ''} sugerido${trainingSuggestions.length > 1 ? 's' : ''}`;
    } else {
      severity = 'green';
      badgeText = '✓';
      statusLabel = linkedPostos.length > 0 ? 'Sem treino pendente' : 'Sem postos';
    }
  } else if (layer === 'stockchef') {
    if (stockCriticalCount > 0) {
      severity = 'red';
      badgeText = `${stockCriticalCount}!`;
      statusLabel = `${stockCriticalCount} alerta${stockCriticalCount > 1 ? 's' : ''} de arca`;
    } else if (stockWarningCount > 0) {
      severity = 'yellow';
      badgeText = `${stockWarningCount}`;
      statusLabel = `${stockWarningCount} em falta`;
    } else {
      severity = 'green';
      badgeText = '✓';
      statusLabel = cats.size > 0 ? 'Stock OK' : 'Sem stock';
    }
  } else {
    // 'all'
    const totalCritical = lvCriticalCount + stockCriticalCount;
    if (totalCritical > 0) {
      severity = 'red';
      badgeText = `${totalCritical}!`;
      const parts: string[] = [];
      if (overdueCount > 0) parts.push(`${overdueCount} em atraso`);
      if (anomalyCount > 0) parts.push(`${anomalyCount} anomalia${anomalyCount > 1 ? 's' : ''}`);
      if (stockCriticalCount > 0) parts.push(`${stockCriticalCount} arca`);
      statusLabel = parts.join(' · ') || `${totalCritical} urgente`;
    } else if (warningCount > 0 || stockWarningCount > 0) {
      severity = 'yellow';
      const totalWarn = warningCount + stockWarningCount;
      badgeText = `${totalWarn}`;
      const parts: string[] = [];
      if (warningCount > 0)
        parts.push(`${warningCount} pendente${warningCount > 1 ? 's' : ''}`);
      if (stockWarningCount > 0) parts.push(`${stockWarningCount} em falta`);
      statusLabel = parts.join(' · ');
    } else if (trainingSuggestions.length > 0) {
      severity = 'blue';
      badgeText = `${trainingSuggestions.length}`;
      statusLabel = `Treino ativo`;
    } else {
      severity = 'green';
      badgeText = '✓';
      statusLabel = 'Tudo em dia';
    }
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
    trainingSuggestions,
    freezerItems,
    freezerAlerts,
    missingContainers,
    missingGuns,
    stockCriticalCount,
    stockWarningCount,
    severity,
    badgeText,
    statusLabel,
    isLvPending,
  };
}

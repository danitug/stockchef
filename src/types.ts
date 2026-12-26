export type SourceTable =
  | 'tabela1_ambientacao'
  | 'tabela2_preparacao'
  | 'tabela3_abastecimento';

export type ProductCategory = 'recipiente' | 'pistola' | 'congelado';

export type VagaMode = '2_vagas' | '1_vaga';

export interface GlobalParams {
  vPico: number; // Vendas Dia de Pico (€) - default 20000
  bufferCopa: number; // Margem de copa/lavagem (%) - default 25
}

export interface ContainerModel {
  id: string;
  nome: string;
  usaTampa: boolean;
  fixosLinha: number; // Tupperwares sempre em uso na linha
  stockCaixas: number;
  stockTampas: number;
  precoUnitCaixa: number | null;
  precoUnitTampa: number | null;
}

export interface GunModel {
  id: string;
  nome: string;
  stockAtual: number;
  precoUnit: number | null;
}

export interface OcrProductDayValue {
  pico2Vagas?: number;
  pico1Vaga?: number;
  maiorTurno?: number;
}

export interface OcrSheetDay {
  id: string;
  dataLabel: string; // Ex: "17/12"
  vendas: number; // Ex: 13707
  values: Record<string, OcrProductDayValue>; // key = productId
}

export interface ProductConfig {
  id: string;
  nome: string;
  unidade: string;
  sourceTable: SourceTable;
  category: ProductCategory;
  ativo: boolean; // false = ignorado por defeito

  // Tabela 1 (Ambientação)
  vagaMode: VagaMode;

  // Modo Recipiente
  containerId: string;
  capacidadePorRecipiente: number;
  bufferOverride: number | null;
  maxOperacional?: number | null; // Limite máximo de recipientes em uso (opcional)

  // Modo Pistola
  gunId: string;
  postosAtivosLinha: number;
  reservaTrocaLavagem: number;

  // Modo Congelado / Arca
  capacidadeArca: number;
  sacosPorCaixa: number; // Conversão opcional (default 1)
}

export interface StoreProfile {
  id: string;
  nome: string;
  updatedAt: string;
  params: GlobalParams;
  containers: ContainerModel[];
  guns: GunModel[];
  products: ProductConfig[];
  sheets: OcrSheetDay[];
}

export interface AppStorageState {
  version: number;
  activeProfileId: string;
  profiles: StoreProfile[];
}

export type StockChefState = AppStorageState;

export type AppModuleKey =
  | 'stockchef'
  | 'lv'
  | 'formacoes'
  | 'planta'
  | 'operacoes';

export type AppNavKey = 'hoje' | AppModuleKey;

// ============================================================
// MÓDULO 2 — LV (Volta de Gerente de Turno)
// ============================================================

export type LvShiftPeriod = 'almoco' | 'jantar';

export type LvZone =
  | 'Cozinha'
  | 'Câmaras'
  | 'Balneários'
  | 'Sala / WC'
  | 'Drive / Expedição'
  | 'Copa / Lixos'
  | 'Stock / Embalagens';

export type LvFrequencyHours = 8 | 24 | 48 | 168;

export type LvPhase = 'pre_turno' | 'turno' | 'pos_turno';

export type LvParallelTaskCategory = 'limpeza' | 'cmp' | 'formacao';

export interface LvParallelTask {
  id: string;
  categoria: LvParallelTaskCategory;
  tarefa: string;
  executante: string;
  concluida: boolean;
}

export interface LvShiftKpis {
  objAnualR2p: string;
  atualAnualR2p: string;
  objAnualRush: string;
  atualAnualRush: string;
  objTrimestreR2p: string;
  atualTrimestreR2p: string;
  objDeliveryInexatidao: string;
  atualDeliveryInexatidao: string;
}

export interface LvCheckpoint {
  id: string;
  nome: string;
  zona: LvZone;
  fase?: LvPhase;
  frequenciaHoras: LvFrequencyHours;
  ultimaVerificacao: string | null; // ISO timestamp
  ultimoGerente: string | null;
  notas: string;
  fotoLink?: string;
  comAnomalia: boolean;
}

export interface LvHandoverNote {
  id: string;
  texto: string;
  autor: string;
  dataDia?: string; // YYYY-MM-DD
  turno: LvShiftPeriod;
  criadoEm: string; // ISO
  resolvida: boolean;
  resolvidaPor?: string;
  resolvidaEm?: string;
}

export interface LvCheckLog {
  id: string;
  checkpointId: string;
  checkpointNome: string;
  zona: LvZone;
  dataDia: string; // YYYY-MM-DD
  turno: LvShiftPeriod;
  gerente: string;
  verificadoEm: string; // ISO
  nota?: string;
  comAnomalia: boolean;
}

export interface LvLastShiftSummary {
  gerente: string;
  turno: LvShiftPeriod;
  dataHora: string; // ISO
  pontosVerificados: number;
}

export interface LvWeeklyCompletion {
  id: string;
  weekKey: string; // ex: "2026-W51"
  gerente: string;
  concluidoEm: string; // ISO
  nota?: string;
}

export interface LvWeeklyGoal {
  id: string;
  titulo: string;
  zona: LvZone;
  metaSemanal: number;
  conclusoes: LvWeeklyCompletion[];
}

export interface LvModuleState {
  lvTemplateVersion?: number;
  dataAtiva: string; // YYYY-MM-DD
  gerenteAtivo: string;
  turnoAtivo: LvShiftPeriod;
  gerentesDisponiveis: string[];
  gerentePorTurno?: Record<string, string>; // key = `${dataDia}_${turno}`
  ultimoTurno: LvLastShiftSummary;
  notasPassagem: LvHandoverNote[];
  checkpoints: LvCheckpoint[];
  objetivosSemanais: LvWeeklyGoal[];
  logs: LvCheckLog[];
  planoParaleloPorTurno?: Record<string, LvParallelTask[]>;
  kpisPorTurno?: Record<string, LvShiftKpis>;
}

// ============================================================
// MÓDULO 3 — Formações (Plano de Turno)
// ============================================================

export type SkillLevel = 0 | 1 | 2 | 3; // 0=Sem formação, 1=Em formação, 2=Autónomo, 3=Confiança

export interface TrainingStation {
  id: string;
  nome: string;
  prioridade: number; // 1 = mais prioritário
}

export interface StaffMember {
  id: string;
  nome: string;
  novoNaEquipa: boolean;
  treinador?: boolean;
  skills: Record<string, SkillLevel>; // stationId -> level
  skillNotes: Record<string, string>; // stationId -> nota breve
  lastTrainedByStation: Record<string, string>; // stationId -> ISO date
}

export interface TrainingSessionLog {
  id: string;
  dataHora: string; // ISO
  stationId: string;
  formandoId: string;
  treinadorId: string | null;
  nivelAnterior: SkillLevel;
  nivelNovo: SkillLevel;
  nota: string;
}

export type InitialTrainingCategory = 'fundamentos' | 'operacional';

export interface InitialTrainingItem {
  id: string;
  categoria: InitialTrainingCategory;
  nome: string;
  dataPrevista: string | null; // YYYY-MM-DD
  datasExtras?: string[]; // ex: ["2026-11-14"]
  horario: string;
  tempoObservacao: string;
  tempoExecucao: string;
  requerFV: boolean;
  fvConcluida: boolean;
  naoAplicavel: boolean;
  concluida: boolean;
  concluidaEm?: string;
  formador?: string;
  observacoes?: string;
}

export interface InitialTrainingPlan {
  id: string;
  funcionarioNome: string;
  gerenteLoja: string;
  ldPessoas: string;
  dataInicio: string; // YYYY-MM-DD
  dataFim: string; // YYYY-MM-DD
  items: InitialTrainingItem[];
}

export interface FormacoesModuleState {
  formacoesTemplateVersion?: number;
  stations: TrainingStation[];
  staff: StaffMember[];
  presentStaffIds: string[];
  history: TrainingSessionLog[];
  initialPlans: InitialTrainingPlan[];
}

// ============================================================
// MÓDULO 4 — Planta Interativa da Loja
// ============================================================

export interface PlantaPoint {
  x: number; // 0..100 (% relativa à largura da imagem)
  y: number; // 0..100 (% relativa à altura da imagem)
}

export interface PlantaZone {
  id: string;
  nome: string;
  points: PlantaPoint[];
  lvZona?: string;
}

export interface PlantaModuleState {
  imageDataUrl: string | null;
  imageStoragePath?: string | null;
  zones: PlantaZone[];
  stationPins?: Record<string, PlantaPoint>;
  shiftAssignments?: Record<LvShiftPeriod, Record<string, string[]>>;
}

// ============================================================
// MÓDULO 5 — Operações, Manutenção & McEscala
// ============================================================

export type EquipmentIssueSeverity = 'critico' | 'limitado';
export type EquipmentIssueStatus = 'por_abrir' | 'chamado_aberto' | 'resolvido';

export interface EquipmentIssue {
  id: string;
  equipamento: string;
  zona: LvZone;
  severidade: EquipmentIssueSeverity;
  estado: EquipmentIssueStatus;
  numeroChamado?: string;
  descricao: string;
  fotoDataUrl?: string | null;
  reportadoPor: string;
  criadoEm: string; // ISO
  resolvidoEm?: string | null;
}

export type SafeShiftPeriod = 'ABERTURA' | 'TROCA_TURNO' | 'FECHO';
export type SafeCountStatus = 'OK' | 'WARNING' | 'ALERT';

export interface SafeCountEntry {
  id: string;
  countDate: string; // YYYY-MM-DD
  shiftPeriod: SafeShiftPeriod;
  expectedEur: number;
  denominations: Record<string, number>;
  rollsAndFloatsEur: number;
  totalCountedEur: number;
  discrepancyEur: number;
  status: SafeCountStatus;
  countedBy: string;
  notes?: string;
  createdAt: string; // ISO
}

export type HandwashScope = 'ALL_TEAM' | 'STATION' | 'EMPLOYEE';

export interface HandwashEntry {
  id: string;
  workDate: string; // YYYY-MM-DD
  washedAt: string; // ISO
  scope: HandwashScope;
  station?: string;
  employeeName?: string;
  soapOk: boolean;
  paperOk: boolean;
  hotWaterOk: boolean;
  verifiedBy: string;
  notes?: string;
}

export type HaccpCategory =
  | 'TEMPERATURE'
  | 'OPENING_CHECKLIST'
  | 'SHIFT_CHECKLIST'
  | 'CLOSING_CHECKLIST';

export interface HaccpEntry {
  id: string;
  workDate: string; // YYYY-MM-DD
  category: HaccpCategory;
  itemName: string;
  measuredTempC?: number | null;
  minTempC?: number | null;
  maxTempC?: number | null;
  passed: boolean;
  isAlert: boolean;
  correctiveAction?: string;
  checkedBy: string;
  createdAt: string; // ISO
}

export type TimeClockStatus = 'ACTIVE' | 'ON_BREAK' | 'COMPLETED';

export interface TimeClockEntry {
  id: string;
  staffId: string;
  staffName: string;
  workDate: string; // YYYY-MM-DD
  clockIn?: string | null; // HH:MM
  breakStart?: string | null; // HH:MM
  breakEnd?: string | null; // HH:MM
  clockOut?: string | null; // HH:MM
  status: TimeClockStatus;
  notes?: string;
  updatedAt: string; // ISO
}

export type InterStoreRequestType = 'MONEY' | 'STAFF';
export type InterStoreUrgency = 'LOW' | 'NORMAL' | 'URGENT';
export type InterStoreStatus = 'PENDING' | 'APPROVED' | 'COMPLETED' | 'CANCELLED';

export interface InterStoreRequestItem {
  id: string;
  direction: 'SENT' | 'RECEIVED';
  partnerStoreName: string;
  requestType: InterStoreRequestType;
  urgency: InterStoreUrgency;
  status: InterStoreStatus;
  neededDate: string; // YYYY-MM-DD
  timeWindow: string;
  amountEur?: number;
  moneyBreakdown?: Record<string, number>;
  staffCount?: number;
  requiredStation?: string;
  assignedStaffName?: string;
  createdBy: string;
  notes?: string;
  createdAt: string; // ISO
}

export interface SalesLaborConfig {
  baseSalesEur: number;
  activeEventTags: string[];
  scheduledHours: number;
  hourlyLaborCostEur: number;
  targetSpmhEur: number;
  maxLaborPct: number;
}

export interface OperacoesModuleState {
  manutencao: EquipmentIssue[];
  expectedSafeEur: number;
  cofre: SafeCountEntry[];
  handwashIntervalMinutes: 30 | 60;
  handwashLogs: HandwashEntry[];
  haccpLogs: HaccpEntry[];
  picagens: TimeClockEntry[];
  interStore: InterStoreRequestItem[];
  previsaoVendas: SalesLaborConfig;
}

export interface LojaDatabase {
  schemaVersion: 1;
  updatedAt: string;
  lojaNome: string;
  modules: {
    stockchef: StockChefState;
    lv: LvModuleState;
    formacoes: FormacoesModuleState;
    planta: PlantaModuleState;
    operacoes: OperacoesModuleState;
  };
}

export type StorageMode = 'supabase';
export type SaveStatus = 'loading' | 'saving' | 'saved' | 'error';

export interface ProductProjection {
  productId: string;
  qPicoProjetada: number; // Valor projetado na unidade da folha
  // Recipiente
  nOperacional: number;
  isCapped: boolean;
  bufferUsado: number;
  nTotalRecipientes: number;
  // Pistola
  nTotalPistolas: number;
  // Congelado
  qPicoEmSacos: number;
  ocupacaoArcaPct: number;
  vezesStockagem: number;
  excessoArca: number;
  alertaArca: boolean;
}

export interface ContainerAggregation {
  container: ContainerModel;
  produtos: Array<{
    product: ProductConfig;
    proj: ProductProjection;
  }>;
  necessarioProdutos: number;
  fixosLinha: number;
  totalNecessario: number;
  stockCaixas: number;
  stockTampas: number;
  balancoCaixas: number;
  balancoTampas: number | null;
  aComprarCaixas: number;
  aComprarTampas: number;
  subtotalCusto: number;
  hasPricing: boolean;
}

export interface GunAggregation {
  gun: GunModel;
  produtos: Array<{
    product: ProductConfig;
    proj: ProductProjection;
  }>;
  totalNecessario: number;
  stockAtual: number;
  balanco: number;
  aComprar: number;
  subtotalCusto: number;
  hasPricing: boolean;
}

export interface DashboardKPIs {
  totalRecipientesNecessarios: number;
  totalCaixasAComprar: number;
  totalTampasAComprar: number;
  totalPistolasNecessarias: number;
  totalPistolasAComprar: number;
  alertasArca: number;
  custoEstimadoTotal: number;
  modelosComFalta: number;
}

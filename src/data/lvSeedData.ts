import {
  LvCheckLog,
  LvCheckpoint,
  LvFrequencyHours,
  LvModuleState,
  LvParallelTask,
  LvPhase,
  LvShiftKpis,
  LvShiftPeriod,
  LvWeeklyGoal,
  LvZone,
} from '../types';

export const CURRENT_LV_TEMPLATE_VERSION = 3;

export const DEFAULT_LV_MANAGERS: string[] = [
  'Bruno Babo',
  'Tiago',
  'Rui Lobo',
  'Bruno Martins',
  'Miguel',
  'Catarina',
];

export const LV_ZONES: LvZone[] = [
  'Cozinha',
  'Câmaras',
  'Balneários',
  'Sala / WC',
  'Drive / Expedição',
  'Copa / Lixos',
  'Stock / Embalagens',
];

export const LV_PHASES: Array<{ value: LvPhase; label: string }> = [
  { value: 'pre_turno', label: 'Pré-Turno' },
  { value: 'turno', label: 'Turno' },
  { value: 'pos_turno', label: 'Pós-Turno' },
];

export const LV_PHASE_LABELS: Record<LvPhase, string> = {
  pre_turno: 'Pré-Turno',
  turno: 'Turno',
  pos_turno: 'Pós-Turno',
};

export const LV_REFERENCE_TEMPERATURES: Array<{
  item: string;
  faixa: string;
}> = [
  { item: 'Banho-Maria Coberturas', faixa: '57 a 62 °C' },
  { item: 'Cobertura Choc e Caram', faixa: '46 a 52 °C' },
  { item: 'Bebidas Gaseificadas', faixa: '1 a 4 °C' },
  { item: 'Leite Sundae Saída', faixa: '-9 a -8 °C' },
  { item: 'Água Lavagem das Mãos', faixa: '37 a 43 °C' },
];

export const LV_FREQUENCIES: Array<{ value: LvFrequencyHours; label: string }> = [
  { value: 8, label: 'Por Turno (8h)' },
  { value: 24, label: 'Diário (24h)' },
  { value: 48, label: '2 em 2 dias (48h)' },
  { value: 168, label: 'Semanal (7 dias)' },
];

export const LV_SHIFT_LABELS: Record<LvShiftPeriod, string> = {
  almoco: 'Almoço',
  jantar: 'Jantar',
};

export function createDefaultShiftKpis(): LvShiftKpis {
  return {
    objAnualR2p: '180',
    atualAnualR2p: '',
    objAnualRush: '184',
    atualAnualRush: '',
    objTrimestreR2p: '160',
    atualTrimestreR2p: '',
    objDeliveryInexatidao: '2%',
    atualDeliveryInexatidao: '1%',
  };
}

export function createDefaultParallelTasks(): LvParallelTask[] {
  return [
    {
      id: 'pp-limp-1',
      categoria: 'limpeza',
      tarefa: '',
      executante: '',
      concluida: false,
    },
    {
      id: 'pp-cmp-1',
      categoria: 'cmp',
      tarefa: 'Tarefas diárias (registar)',
      executante: '',
      concluida: false,
    },
    {
      id: 'pp-form-1',
      categoria: 'formacao',
      tarefa: '',
      executante: '',
      concluida: false,
    },
  ];
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return getTodayDateKey(dt);
}

export function formatDateKeyPT(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(y, m - 1, d).toLocaleDateString('pt-PT', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });
}

export function getISOWeekKey(date: Date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createRealMallLvCheckpoints(): LvCheckpoint[] {
  return [
    // ==================== PRÉ-TURNO ====================
    {
      id: 'lv-pre-eproduction',
      nome: 'Atualização E-Production (3 dias de referência)',
      zona: 'Cozinha',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-tabela-stocagem',
      nome: 'Afixar Tabela Ambientação e Abastecimento 24/2 (coincidente c/ E-Prod)',
      zona: 'Stock / Embalagens',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: 'Rever Abastecimento 24/2 e ambientação antes do arranque.',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-dlcs',
      nome: "Verificação de DLC's e validades (Câmaras e Linha)",
      zona: 'Câmaras',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-pendentes',
      nome: 'Rever pendentes e agenda digital (Workplace / E-mail)',
      zona: 'Sala / WC',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-posicionamento',
      nome: 'Tablet / Guia de Posicionamento com Revisão e Objetivos (SAM e OCM)',
      zona: 'Cozinha',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: 'Utilizar tabela de produtividade como auxílio e comunicar objetivos.',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-plano-paralelo',
      nome: 'Programar Tarefas de Limpeza + CMP + Formação Certificada e Contínua',
      zona: 'Sala / WC',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: 'Preencher o Plano Paralelo do turno.',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-haccp-arcas',
      nome: 'WebHACCP — Arcas auxiliares (verificar TºC antes do abastecimento)',
      zona: 'Câmaras',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-webhaccp-alertas',
      nome: 'WebHACCP — Justificar Alertas (Pré-Turno) e Andy',
      zona: 'Cozinha',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-volta-haccp',
      nome: 'Volta de Turno — HACCP, Rastreabilidade e Abastecimento 24/2',
      zona: 'Câmaras',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: 'Trajecto: Exterior (se aplicável) – Balcão – Cozinha – Copa – Multiplex – Arcas – Armazém – Sala de Pausa e WCs.',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-stocagem-areas',
      nome: 'Verificação stocagem Balcão / Cozinha / B.Cell / Multiplex',
      zona: 'Stock / Embalagens',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-mcdelivery',
      nome: 'Preparar tabuleiros e sacos McDelivery',
      zona: 'Drive / Expedição',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-reuniao',
      nome: 'Reunião pré-turno, posicionamento e objetivos',
      zona: 'Cozinha',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-proteina-hora-h',
      nome: 'Controlo mínimos de proteína da hora H / Pico (12h–13h / 19h–20h)',
      zona: 'Cozinha',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pre-conforto-cliente',
      nome: '10h Abertura / Conforto Cliente — Arrumação e Impacto Visual (Balcão, Cozinha/Copa, Sala Pausa, Câmaras/Stock)',
      zona: 'Sala / WC',
      fase: 'pre_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: 'Verificar áreas do ponto de vista do cliente.',
      comAnomalia: false,
    },

    // ==================== TURNO ====================
    {
      id: 'lv-turno-triangulo',
      nome: 'Arranque turno — TRIÂNGULO (Estufas / Batatas / Bebidas)',
      zona: 'Cozinha',
      fase: 'turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-turno-zona-perigo-cozinha',
      nome: 'Zona de Perigo — Monitores Produção Cozinha e Bebidas (+ de 3 pedidos)',
      zona: 'Cozinha',
      fase: 'turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-turno-zona-perigo-balcao',
      nome: 'Zona de Perigo — Balcão e McDelivery',
      zona: 'Drive / Expedição',
      fase: 'turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-turno-gcs',
      nome: "Acompanhar e ajustar GC's (Cozinha)",
      zona: 'Cozinha',
      fase: 'turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-turno-ponto-observacao',
      nome: 'Equipa de gestão — não colocação em postos chave (Ponto de Observação)',
      zona: 'Sala / WC',
      fase: 'turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-turno-posicionamento-dinamico',
      nome: 'Posicionamento Dinâmico (Linha 2 c/ 3º colab. · Linha 3 c/ 8º colab. / 17 loja)',
      zona: 'Cozinha',
      fase: 'turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '3º colaborador apoia Linha 1 mantendo monitor Linha 2 "On".',
      comAnomalia: false,
    },
    {
      id: 'lv-turno-volta-qsl',
      nome: 'Volta QSL — Falar com equipas e clientes',
      zona: 'Sala / WC',
      fase: 'turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-turno-seguimento-objetivos',
      nome: 'Seguimento objetivos: vendas / produtos / bebidas / SAM / R2P 90"',
      zona: 'Drive / Expedição',
      fase: 'turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: 'R2P 90": do recibo impresso até servido no KVS Expeditor.',
      comAnomalia: false,
    },

    // ==================== PÓS-TURNO ====================
    {
      id: 'lv-pos-resultados',
      nome: 'Preencher Resultados dos Objetivos e Feedback do Turno (Objetivos vs Real)',
      zona: 'Sala / WC',
      fase: 'pos_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pos-reuniao',
      nome: 'Reunião pós-turno',
      zona: 'Sala / WC',
      fase: 'pos_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pos-picagens',
      nome: 'Pessoal — Verificar picagens e Documentos (Correções Manuais, Antecipações/Atrasos, Alt. Horário)',
      zona: 'Balneários',
      fase: 'pos_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pos-lavagem-utensilios',
      nome: 'WebHACCP — Registo lavagem utensílios Pequenos-almoços + Gavetas UHC + Utensílios Cozinha',
      zona: 'Copa / Lixos',
      fase: 'pos_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pos-rastreabilidade',
      nome: 'WebHACCP — Rever Registos de Rastreabilidade',
      zona: 'Câmaras',
      fase: 'pos_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pos-lavagem-maos',
      nome: 'WebHACCP — Rever Registo e Justificar Alertas de Lavagem das Mãos',
      zona: 'Copa / Lixos',
      fase: 'pos_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pos-webhaccp-alertas',
      nome: 'WebHACCP — Justificar Alertas (Pós-Turno)',
      zona: 'Cozinha',
      fase: 'pos_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
    {
      id: 'lv-pos-proximo-turno',
      nome: 'Preparação próximo turno (Análise Staffing, Projeção Vendas e Posicionamento no Tablet)',
      zona: 'Stock / Embalagens',
      fase: 'pos_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: 'Dia seguinte de trabalho com posicionamento inserido no Tablet Gestão de Turno.',
      comAnomalia: false,
    },
    {
      id: 'lv-pos-workchat',
      nome: 'Envio de Relatórios Workchat',
      zona: 'Sala / WC',
      fase: 'pos_turno',
      frequenciaHoras: 8,
      ultimaVerificacao: null,
      ultimoGerente: null,
      notas: '',
      comAnomalia: false,
    },
  ];
}

export function createInitialLvState(): LvModuleState {
  const now = Date.now();
  const todayKey = getTodayDateKey(new Date(now));
  const shiftKey = `${todayKey}_jantar`;

  const checkpoints = createRealMallLvCheckpoints();
  const objetivosSemanais: LvWeeklyGoal[] = [];
  const logs: LvCheckLog[] = [];

  return {
    lvTemplateVersion: CURRENT_LV_TEMPLATE_VERSION,
    dataAtiva: todayKey,
    gerenteAtivo: DEFAULT_LV_MANAGERS[0],
    turnoAtivo: 'jantar',
    gerentesDisponiveis: [...DEFAULT_LV_MANAGERS],
    gerentePorTurno: {},
    ultimoTurno: {
      gerente: DEFAULT_LV_MANAGERS[0],
      turno: 'almoco',
      dataHora: new Date(now).toISOString(),
      pontosVerificados: 0,
    },
    notasPassagem: [],
    checkpoints,
    objetivosSemanais,
    logs,
    planoParaleloPorTurno: {
      [shiftKey]: createDefaultParallelTasks(),
    },
    kpisPorTurno: {
      [shiftKey]: createDefaultShiftKpis(),
    },
  };
}

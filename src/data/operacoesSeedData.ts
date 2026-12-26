import { OperacoesModuleState } from '../types';

export const SAFE_NOTES_DENOMS: ReadonlyArray<{
  key: string;
  label: string;
  value: number;
}> = [
  { key: '500', label: '500 €', value: 500 },
  { key: '200', label: '200 €', value: 200 },
  { key: '100', label: '100 €', value: 100 },
  { key: '50', label: '50 €', value: 50 },
  { key: '20', label: '20 €', value: 20 },
  { key: '10', label: '10 €', value: 10 },
  { key: '5', label: '5 €', value: 5 },
];

export const SAFE_COINS_DENOMS: ReadonlyArray<{
  key: string;
  label: string;
  value: number;
}> = [
  { key: '2', label: '2 €', value: 2 },
  { key: '1', label: '1 €', value: 1 },
  { key: '0.50', label: '0,50 €', value: 0.5 },
  { key: '0.20', label: '0,20 €', value: 0.2 },
  { key: '0.10', label: '0,10 €', value: 0.1 },
  { key: '0.05', label: '0,05 €', value: 0.05 },
  { key: '0.02', label: '0,02 €', value: 0.02 },
  { key: '0.01', label: '0,01 €', value: 0.01 },
];

export const ALL_SAFE_DENOMS = [...SAFE_NOTES_DENOMS, ...SAFE_COINS_DENOMS];

export const MCESCALA_EVENT_TAGS: ReadonlyArray<{
  tag: string;
  label: string;
  impactPct: number;
}> = [
  { tag: 'feriado', label: 'Feriado Nacional', impactPct: 18 },
  { tag: 'evento_shopping', label: 'Evento Shopping', impactPct: 14 },
  { tag: 'saldos', label: 'Saldos / Black Friday', impactPct: 16 },
  { tag: 'natal', label: 'Época Natal / Férias', impactPct: 22 },
  { tag: 'chuva_mau_tempo', label: 'Chuva / Mau Tempo', impactPct: 8 },
  { tag: 'jogo_futebol', label: 'Jogo de Futebol', impactPct: -6 },
  { tag: 'greve', label: 'Greve / Transportes', impactPct: -12 },
];

export const INTER_STORE_MONEY_CHIPS: ReadonlyArray<{
  key: string;
  label: string;
  unitEur: number;
}> = [
  { key: 'n20', label: 'Notas 20€ (maço 200€)', unitEur: 200 },
  { key: 'n10', label: 'Notas 10€ (maço 100€)', unitEur: 100 },
  { key: 'n5', label: 'Notas 5€ (maço 50€)', unitEur: 50 },
  { key: 'r2', label: 'Rolo 2€ (50€)', unitEur: 50 },
  { key: 'r1', label: 'Rolo 1€ (25€)', unitEur: 25 },
  { key: 'r050', label: 'Rolo 0,50€ (20€)', unitEur: 20 },
  { key: 'r020', label: 'Rolo 0,20€ (8€)', unitEur: 8 },
  { key: 'r010', label: 'Rolo 0,10€ (4€)', unitEur: 4 },
];

export const EQUIPMENT_PRESETS: ReadonlyArray<{
  nome: string;
  zona:
    | 'Cozinha'
    | 'Câmaras'
    | 'Balneários'
    | 'Sala / WC'
    | 'Drive / Expedição'
    | 'Copa / Lixos'
    | 'Stock / Embalagens';
}> = [
  { nome: 'Grelha Garland 1', zona: 'Cozinha' },
  { nome: 'Grelha Garland 2', zona: 'Cozinha' },
  { nome: 'Fritadeira Batatas', zona: 'Cozinha' },
  { nome: 'Fritadeira Frango / Peixe', zona: 'Cozinha' },
  { nome: 'UHC / Estufa Linha', zona: 'Cozinha' },
  { nome: 'Torradeira Pão', zona: 'Cozinha' },
  { nome: 'Máquina Gelados / Sundae / Shake', zona: 'Drive / Expedição' },
  { nome: 'Torre Bebidas / Multiplex', zona: 'Drive / Expedição' },
  { nome: 'Máquina Café McCafé', zona: 'Sala / WC' },
  { nome: 'Quiosque Digital (SOK)', zona: 'Sala / WC' },
  { nome: 'Câmara Positiva', zona: 'Câmaras' },
  { nome: 'Câmara Negativa', zona: 'Câmaras' },
  { nome: 'Máquina Lavar Loiça', zona: 'Copa / Lixos' },
];

export const HACCP_TEMP_PRESETS: ReadonlyArray<{
  label: string;
  itemName: string;
  minTempC: number | null;
  maxTempC: number | null;
}> = [
  {
    label: 'Arca Congelação (-22°C a -18°C)',
    itemName: 'Arca Congelação',
    minTempC: -22,
    maxTempC: -18,
  },
  {
    label: 'Câmara Frios (1°C a 4°C)',
    itemName: 'Câmara de Frios',
    minTempC: 1,
    maxTempC: 4,
  },
  {
    label: 'Grelha Carne (≥ 69°C)',
    itemName: 'Grelha (Carne)',
    minTempC: 69,
    maxTempC: null,
  },
  {
    label: 'Fritadeira (165°C a 180°C)',
    itemName: 'Fritadeira',
    minTempC: 165,
    maxTempC: 180,
  },
  {
    label: 'UHC / Estufa (≥ 63°C)',
    itemName: 'UHC / Estufa',
    minTempC: 63,
    maxTempC: null,
  },
];

export const HACCP_CHECKLIST_PRESETS: ReadonlyArray<{
  category: 'OPENING_CHECKLIST' | 'SHIFT_CHECKLIST' | 'CLOSING_CHECKLIST';
  label: string;
  items: string[];
}> = [
  {
    category: 'OPENING_CHECKLIST',
    label: 'Abertura',
    items: [
      'Termómetros calibrados e sanitizados',
      'Lavatórios com sabonete bactericida e papel',
      'Temperaturas de câmaras positiva/negativa conformes',
      'Óleo das fritadeiras filtrado e composto polar OK',
    ],
  },
  {
    category: 'SHIFT_CHECKLIST',
    label: 'Troca de Turno',
    items: [
      'Panos e baldes de sanitização renovados',
      'Etiquetas de validade secundária (DLC) revistas',
      'Controlo de alergénios e utensílios sem glúten isolados',
    ],
  },
  {
    category: 'CLOSING_CHECKLIST',
    label: 'Fecho',
    items: [
      'Grelhas e fritadeiras limpas e desligadas',
      'Bicos de bebidas e máquina de gelados higienizados',
      'Lixos retirados, ralos limpos e copa seca',
    ],
  },
];

export function createInitialOperacoesState(): OperacoesModuleState {
  return {
    manutencao: [],
    expectedSafeEur: 1500,
    cofre: [],
    handwashIntervalMinutes: 60,
    handwashLogs: [],
    haccpLogs: [],
    picagens: [],
    interStore: [],
    previsaoVendas: {
      baseSalesEur: 16500,
      activeEventTags: [],
      scheduledHours: 230,
      hourlyLaborCostEur: 8.8,
      targetSpmhEur: 72,
      maxLaborPct: 14.5,
    },
  };
}

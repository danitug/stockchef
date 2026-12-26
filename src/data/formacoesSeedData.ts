import {
  FormacoesModuleState,
  InitialTrainingCategory,
  InitialTrainingItem,
  InitialTrainingPlan,
  StaffMember,
  TrainingStation,
} from '../types';
import { shiftDateKey } from './lvSeedData';

interface InitialTemplateRow {
  slug: string;
  categoria: InitialTrainingCategory;
  nome: string;
  offsetDias: number | null; // dias desde dataInicio; null = N/A por defeito
  horario: string;
  tempoObservacao: string;
  tempoExecucao: string;
  requerFV: boolean;
  naoAplicavelDefault?: boolean;
}

export const INITIAL_TRAINING_TEMPLATE: InitialTemplateRow[] = [
  // 14 Fundamentos / Padrões
  { slug: 'ready-set-grow', categoria: 'fundamentos', nome: 'Ready, Set, Grow', offsetDias: 0, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '—', requerFV: false },
  { slug: 'seg-alimentar', categoria: 'fundamentos', nome: 'Fundamentos (Segurança Alimentar)', offsetDias: 0, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '2:30', requerFV: true },
  { slug: 'seg-protecao', categoria: 'fundamentos', nome: 'Fundamentos (Segurança e Proteção)', offsetDias: 0, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: true },
  { slug: 'gestao-residuos', categoria: 'fundamentos', nome: 'Gestão de Resíduos', offsetDias: 7, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: true },
  { slug: 'higiene-seg-1', categoria: 'fundamentos', nome: 'Higiene e Segurança no Trabalho (Módulo 1)', offsetDias: 2, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false },
  { slug: 'cultura-mcnice', categoria: 'fundamentos', nome: 'Cultura de Serviço McNice', offsetDias: 2, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false },
  { slug: 'higiene-seg-2', categoria: 'fundamentos', nome: 'Higiene e Segurança no Trabalho (Módulo 2)', offsetDias: 9, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false },
  { slug: 'rgpd', categoria: 'fundamentos', nome: 'Regulação de Proteção de Dados (RGPD)', offsetDias: 11, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false },
  { slug: 'rmhc', categoria: 'fundamentos', nome: 'RMHC (Fundação Infantil Ronald McDonald)', offsetDias: 11, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false },
  { slug: 'hospitalidade', categoria: 'fundamentos', nome: 'Fundamentos (Hospitalidade)', offsetDias: 9, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '8:00', requerFV: true },
  { slug: 'padroes-pertencer', categoria: 'fundamentos', nome: 'Padrões (Criar Sentimento de Pertencer à McDonald\'s)', offsetDias: 0, horario: '19:00-23:00', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false },
  { slug: 'padroes-inclusivo', categoria: 'fundamentos', nome: 'Padrões (Local Trabalho Seguro, Respeitador e Inclusivo)', offsetDias: 2, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false },
  { slug: 'padroes-violencia', categoria: 'fundamentos', nome: 'Padrões (Prevenção Violência Local de Trabalho)', offsetDias: 3, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false },
  { slug: 'food-defense', categoria: 'fundamentos', nome: 'Food Fraud / Food Defense', offsetDias: 4, horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '0:30', requerFV: false },
  // 13 Operacionais
  { slug: 'grelhador', categoria: 'operacional', nome: 'Grelhador', offsetDias: 3, horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true },
  { slug: 'fritar', categoria: 'operacional', nome: 'Fritar', offsetDias: 1, horario: '19:00-02:00', tempoObservacao: '0:30', tempoExecucao: '3:30', requerFV: true },
  { slug: 'preparacao-produtos', categoria: 'operacional', nome: 'Preparação de Produtos', offsetDias: 7, horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true },
  { slug: 'sem-gluten', categoria: 'operacional', nome: 'Preparação de Produtos Sem Glúten', offsetDias: 11, horario: '19:00-23:30', tempoObservacao: '0:15', tempoExecucao: '0:45', requerFV: true },
  { slug: 'ambientar-preparar', categoria: 'operacional', nome: 'Ambientar e Preparar', offsetDias: 15, horario: '19:00-02:00', tempoObservacao: '0:30', tempoExecucao: '3:30', requerFV: true },
  { slug: 'batatas-fritas', categoria: 'operacional', nome: 'Batatas Fritas', offsetDias: 14, horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '3:30', requerFV: true },
  { slug: 'bebidas-sobremesas', categoria: 'operacional', nome: 'Bebidas e Sobremesas', offsetDias: 16, horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true },
  { slug: 'reunir-balcao', categoria: 'operacional', nome: 'Reunir e Apresentar no Balcão de Atendimento', offsetDias: 18, horario: '19:00-23:30', tempoObservacao: '1:00', tempoExecucao: '12:00', requerFV: true },
  { slug: 'pedir-pagar-balcao', categoria: 'operacional', nome: 'Pedir e Pagar no Balcão de Atendimento', offsetDias: 24, horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true },
  { slug: 'pedir-pagar-mcdrive', categoria: 'operacional', nome: 'Pedir e Pagar no McDrive', offsetDias: null, horario: 'N/A', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true, naoAplicavelDefault: true },
  { slug: 'reunir-mcdrive', categoria: 'operacional', nome: 'Reunir e Apresentar no McDrive', offsetDias: null, horario: 'N/A', tempoObservacao: '1:00', tempoExecucao: '11:00', requerFV: true, naoAplicavelDefault: true },
  { slug: 'salao-kiosk', categoria: 'operacional', nome: 'Salão e Kiosk', offsetDias: 28, horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true },
  { slug: 'reunir-pequeno-almoco', categoria: 'operacional', nome: 'Reunir o Pequeno Almoço', offsetDias: null, horario: 'N/A', tempoObservacao: '0:30', tempoExecucao: '5:30', requerFV: true, naoAplicavelDefault: true },
];

export function createInitialPlanFromTemplate(
  funcionarioNome: string,
  dataInicio: string,
  gerenteLoja = 'Rui Lobo',
  ldPessoas = 'Bruno Babo'
): InitialTrainingPlan {
  const dataFim = shiftDateKey(dataInicio, 29);
  const items: InitialTrainingItem[] = INITIAL_TRAINING_TEMPLATE.map((row) => ({
    id: `it-${row.slug}`,
    categoria: row.categoria,
    nome: row.nome,
    dataPrevista:
      row.offsetDias !== null ? shiftDateKey(dataInicio, row.offsetDias) : null,
    horario: row.horario,
    tempoObservacao: row.tempoObservacao,
    tempoExecucao: row.tempoExecucao,
    requerFV: row.requerFV,
    fvConcluida: false,
    naoAplicavel: Boolean(row.naoAplicavelDefault),
    concluida: false,
  }));

  return {
    id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    funcionarioNome: funcionarioNome.trim() || 'Novo Colaborador',
    gerenteLoja: gerenteLoja.trim(),
    ldPessoas: ldPessoas.trim(),
    dataInicio,
    dataFim,
    items,
  };
}

export function createDefaultInitialPlans(): InitialTrainingPlan[] {
  const jorgeItems: InitialTrainingItem[] = [
    // Fundamentos (concluídos conforme folha real)
    { id: 'jl-ready-set-grow', categoria: 'fundamentos', nome: 'Ready, Set, Grow', dataPrevista: '2026-11-06', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '—', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true, formador: 'Gerente Loja' },
    { id: 'jl-seg-alimentar', categoria: 'fundamentos', nome: 'Fundamentos (Segurança Alimentar)', dataPrevista: '2026-11-06', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '2:30', requerFV: true, fvConcluida: true, naoAplicavel: false, concluida: true, formador: 'Filipa' },
    { id: 'jl-seg-protecao', categoria: 'fundamentos', nome: 'Fundamentos (Segurança e Proteção)', dataPrevista: '2026-11-06', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: true, fvConcluida: true, naoAplicavel: false, concluida: true, formador: 'Filipa' },
    { id: 'jl-gestao-residuos', categoria: 'fundamentos', nome: 'Gestão de Resíduos', dataPrevista: '2026-11-13', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: true, fvConcluida: true, naoAplicavel: false, concluida: true, formador: 'Carlos', observacoes: 'Feito a 17/11' },
    { id: 'jl-higiene-seg-1', categoria: 'fundamentos', nome: 'Higiene e Segurança no Trabalho (Módulo 1)', dataPrevista: '2026-11-08', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true },
    { id: 'jl-cultura-mcnice', categoria: 'fundamentos', nome: 'Cultura de Serviço McNice', dataPrevista: '2026-11-08', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true },
    { id: 'jl-higiene-seg-2', categoria: 'fundamentos', nome: 'Higiene e Segurança no Trabalho (Módulo 2)', dataPrevista: '2026-11-15', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true },
    { id: 'jl-rgpd', categoria: 'fundamentos', nome: 'Regulação de Proteção de Dados (RGPD)', dataPrevista: '2026-11-17', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true },
    { id: 'jl-rmhc', categoria: 'fundamentos', nome: 'RMHC (Fundação Infantil Ronald McDonald)', dataPrevista: '2026-11-17', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true },
    { id: 'jl-hospitalidade', categoria: 'fundamentos', nome: 'Fundamentos (Hospitalidade)', dataPrevista: '2026-11-15', datasExtras: ['2026-11-16'], horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '8:00', requerFV: true, fvConcluida: true, naoAplicavel: false, concluida: true, formador: 'Carlos' },
    { id: 'jl-padroes-pertencer', categoria: 'fundamentos', nome: 'Padrões (Criar Sentimento de Pertencer à McDonald\'s)', dataPrevista: '2026-11-06', horario: '19:00-23:00', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true, formador: 'Filipa' },
    { id: 'jl-padroes-inclusivo', categoria: 'fundamentos', nome: 'Padrões (Local Trabalho Seguro, Respeitador e Inclusivo)', dataPrevista: '2026-11-08', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true },
    { id: 'jl-padroes-violencia', categoria: 'fundamentos', nome: 'Padrões (Prevenção Violência Local de Trabalho)', dataPrevista: '2026-11-09', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '1:00', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true },
    { id: 'jl-food-defense', categoria: 'fundamentos', nome: 'Food Fraud / Food Defense', dataPrevista: '2026-11-10', horario: '19:00-23:30', tempoObservacao: '—', tempoExecucao: '0:30', requerFV: false, fvConcluida: false, naoAplicavel: false, concluida: true },
    // Operacionais (estado real da foto)
    { id: 'jl-grelhador', categoria: 'operacional', nome: 'Grelhador', dataPrevista: '2026-11-09', datasExtras: ['2026-11-10'], horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true, fvConcluida: true, naoAplicavel: false, concluida: true, formador: 'Rui' },
    { id: 'jl-fritar', categoria: 'operacional', nome: 'Fritar', dataPrevista: '2026-11-07', horario: '19:00-02:00', tempoObservacao: '0:30', tempoExecucao: '3:30', requerFV: true, fvConcluida: true, naoAplicavel: false, concluida: true, formador: 'Rui' },
    { id: 'jl-preparacao-produtos', categoria: 'operacional', nome: 'Preparação de Produtos', dataPrevista: '2026-11-13', datasExtras: ['2026-11-14'], horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true, fvConcluida: false, naoAplicavel: false, concluida: false },
    { id: 'jl-sem-gluten', categoria: 'operacional', nome: 'Preparação de Produtos Sem Glúten', dataPrevista: '2026-11-17', horario: '19:00-23:30', tempoObservacao: '0:15', tempoExecucao: '0:45', requerFV: true, fvConcluida: false, naoAplicavel: false, concluida: false },
    { id: 'jl-ambientar-preparar', categoria: 'operacional', nome: 'Ambientar e Preparar', dataPrevista: '2026-11-21', horario: '19:00-02:00', tempoObservacao: '0:30', tempoExecucao: '3:30', requerFV: true, fvConcluida: false, naoAplicavel: false, concluida: false },
    { id: 'jl-batatas-fritas', categoria: 'operacional', nome: 'Batatas Fritas', dataPrevista: '2026-11-20', horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '3:30', requerFV: true, fvConcluida: true, naoAplicavel: false, concluida: true, formador: 'Carlos' },
    { id: 'jl-bebidas-sobremesas', categoria: 'operacional', nome: 'Bebidas e Sobremesas', dataPrevista: '2026-11-22', datasExtras: ['2026-11-23'], horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true, fvConcluida: true, naoAplicavel: false, concluida: true, formador: 'Diana' },
    { id: 'jl-reunir-balcao', categoria: 'operacional', nome: 'Reunir e Apresentar no Balcão de Atendimento', dataPrevista: '2026-11-24', datasExtras: ['2026-11-27', '2026-11-28', '2026-11-29'], horario: '19:00-23:30', tempoObservacao: '1:00', tempoExecucao: '12:00', requerFV: true, fvConcluida: false, naoAplicavel: false, concluida: false },
    { id: 'jl-pedir-pagar-balcao', categoria: 'operacional', nome: 'Pedir e Pagar no Balcão de Atendimento', dataPrevista: '2026-11-30', datasExtras: ['2026-12-01'], horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true, fvConcluida: false, naoAplicavel: false, concluida: false },
    { id: 'jl-pedir-pagar-mcdrive', categoria: 'operacional', nome: 'Pedir e Pagar no McDrive', dataPrevista: null, horario: 'N/A', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true, fvConcluida: false, naoAplicavel: true, concluida: false },
    { id: 'jl-reunir-mcdrive', categoria: 'operacional', nome: 'Reunir e Apresentar no McDrive', dataPrevista: null, horario: 'N/A', tempoObservacao: '1:00', tempoExecucao: '11:00', requerFV: true, fvConcluida: false, naoAplicavel: true, concluida: false },
    { id: 'jl-salao-kiosk', categoria: 'operacional', nome: 'Salão e Kiosk', dataPrevista: '2026-12-04', datasExtras: ['2026-12-05'], horario: '19:00-23:30', tempoObservacao: '0:30', tempoExecucao: '7:30', requerFV: true, fvConcluida: false, naoAplicavel: false, concluida: false },
    { id: 'jl-reunir-pequeno-almoco', categoria: 'operacional', nome: 'Reunir o Pequeno Almoço', dataPrevista: null, horario: 'N/A', tempoObservacao: '0:30', tempoExecucao: '5:30', requerFV: true, fvConcluida: false, naoAplicavel: true, concluida: false },
  ];

  return [
    {
      id: 'plan-jorge-lopes',
      funcionarioNome: 'Jorge Lopes',
      gerenteLoja: 'Rui Lobo',
      ldPessoas: 'Bruno Babo',
      dataInicio: '2026-11-06',
      dataFim: '2026-12-05',
      items: jorgeItems,
    },
  ];
}

export const CURRENT_FORMACOES_TEMPLATE_VERSION = 3;

export const DEFAULT_TRAINER_NAMES = [
  'Armindo Faria',
  'Ana Pereira',
  'Andreia Costa',
  'Diana Fernandes',
  'Filipa Massa',
  'Carlos Freitas',
] as const;

const TRAINER_NAME_SET = new Set(
  DEFAULT_TRAINER_NAMES.map((n) => n.trim().toLowerCase())
);

export function isDefaultTrainerName(nome: string): boolean {
  const norm = nome.trim().toLowerCase();
  return TRAINER_NAME_SET.has(norm) || norm === 'armindo';
}

export const DEFAULT_STAFF_NAMES: Array<{ num: number; nome: string; novo?: boolean }> = [
  { num: 17, nome: 'Lúcia Figueira' },
  { num: 21, nome: 'Maria Costa' },
  { num: 29, nome: 'Ana Pereira' },
  { num: 31, nome: 'Ricardo Mesquita' },
  { num: 42, nome: 'Ingrid António' },
  { num: 43, nome: 'João Mendes' },
  { num: 44, nome: 'Jorge Lopes', novo: true },
  { num: 57, nome: 'Ariana Ferreira' },
  { num: 58, nome: 'Armindo Faria' },
  { num: 61, nome: 'Adriana Cunha' },
  { num: 72, nome: 'Rodrigo Fernandes' },
  { num: 74, nome: 'Alessandra Romão' },
  { num: 79, nome: 'Marcelo Costa' },
  { num: 80, nome: 'Andreia Costa' },
  { num: 82, nome: 'Letícia Meireles' },
  { num: 90, nome: 'Tomás Oliveira' },
  { num: 97, nome: 'Juliana Martins' },
  { num: 98, nome: 'João Monteiro' },
  { num: 109, nome: 'Tomás Diniz' },
  { num: 111, nome: 'Carlos Freitas' },
  { num: 114, nome: 'Alanis Oliveira' },
  { num: 116, nome: 'Sofia Araújo' },
  { num: 122, nome: 'André Barros' },
  { num: 125, nome: 'Beatriz Fernandes' },
  { num: 126, nome: 'Ana Margarida Pereira' },
  { num: 130, nome: 'Ana Oliveira' },
  { num: 133, nome: 'Gabriel Costa' },
  { num: 134, nome: 'Inês Monteiro' },
  { num: 136, nome: 'Rodrigo Castro' },
  { num: 137, nome: 'Joana Ferreira' },
  { num: 138, nome: 'Diana Rodrigues' },
  { num: 139, nome: 'Filipa Massa' },
  { num: 142, nome: 'Gonçalo Carvalho' },
  { num: 143, nome: 'Beatriz Monteiro' },
  { num: 149, nome: 'Felipe Munhoz' },
  { num: 150, nome: 'Diana Fernandes' },
];

export function createDefaultStaffList(
  stations: TrainingStation[]
): StaffMember[] {
  return DEFAULT_STAFF_NAMES.map(({ num, nome, novo }) => {
    const skills: Record<string, 0 | 1 | 2 | 3> = {};
    for (const st of stations) {
      skills[st.id] = 0;
    }
    return {
      id: `stf-${num}`,
      nome,
      novoNaEquipa: Boolean(novo),
      treinador: isDefaultTrainerName(nome),
      skills,
      skillNotes: {},
      lastTrainedByStation: {},
    };
  });
}

export function createInitialFormacoesState(): FormacoesModuleState {
  const stations: TrainingStation[] = [
    { id: 'st-iniciador', nome: 'Iniciador', prioridade: 1 },
    { id: 'st-montador', nome: 'Montador', prioridade: 2 },
    { id: 'st-grelhador', nome: 'Grelhador', prioridade: 3 },
    { id: 'st-fritadeiras', nome: 'Fritadeiras', prioridade: 4 },
    { id: 'st-batatas', nome: 'Batatas', prioridade: 5 },
    { id: 'st-runner', nome: 'Runner / Expedição', prioridade: 6 },
    { id: 'st-caixa-drive', nome: 'Caixa / Drive', prioridade: 7 },
    { id: 'st-mccafe', nome: 'McCafé', prioridade: 8 },
  ];

  const staff = createDefaultStaffList(stations);
  const presentStaffIds: string[] = [];

  return {
    formacoesTemplateVersion: CURRENT_FORMACOES_TEMPLATE_VERSION,
    stations,
    staff,
    presentStaffIds,
    history: [],
    initialPlans: createDefaultInitialPlans(),
  };
}

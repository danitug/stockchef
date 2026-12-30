import { LvZone, PlantaZone } from '../types';

export interface HourlyTask {
  id: string;
  hour: number; // 8..23
  titulo: string;
  zoneId: string;
  fallbackLvZona: LvZone;
  critica?: boolean;
}

export const HOURLY_SLOTS = [
  8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
] as const;

export const DEMO_HOURLY_TASKS: HourlyTask[] = [
  // 08:00 — Abertura & Segurança Alimentar
  {
    id: 'ht-08-1',
    hour: 8,
    titulo: 'Registar temperaturas Câmara Positiva (1°C–4°C)',
    zoneId: 'planta-camara-positiva',
    fallbackLvZona: 'Câmaras',
    critica: true,
  },
  {
    id: 'ht-08-2',
    hour: 8,
    titulo: 'Registar temperaturas Câmara Negativa (-22°C a -18°C)',
    zoneId: 'planta-camara-negativa',
    fallbackLvZona: 'Câmaras',
    critica: true,
  },
  {
    id: 'ht-08-3',
    hour: 8,
    titulo: 'Calibrar grelhas e testar temperatura de carne',
    zoneId: 'planta-grelhas',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-08-4',
    hour: 8,
    titulo: 'Validar quiosques SOK, papel de talões e sala limpa',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
  },

  // 09:00 — Preparação Manhã
  {
    id: 'ht-09-1',
    hour: 9,
    titulo: 'Confirmar etiquetas de validade secundária (DLC) na linha',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-09-2',
    hour: 9,
    titulo: 'Verificar nível de embalagens e sacos de entrega',
    zoneId: 'planta-stock',
    fallbackLvZona: 'Stock / Embalagens',
  },
  {
    id: 'ht-09-3',
    hour: 9,
    titulo: 'Preparar solução de sanitização e máquina da copa',
    zoneId: 'planta-copa',
    fallbackLvZona: 'Copa / Lixos',
  },

  // 10:00 — Ambientação & Transição
  {
    id: 'ht-10-1',
    hour: 10,
    titulo: 'Validar ambientação 24/2 e reposição de molhos na linha',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
  },
  {
    id: 'ht-10-2',
    hour: 10,
    titulo: 'Confirmar stock de congelados nas arcas antes do almoço',
    zoneId: 'planta-camara-negativa',
    fallbackLvZona: 'Câmaras',
  },
  {
    id: 'ht-10-3',
    hour: 10,
    titulo: 'Inspecionar WC de clientes e mesas da sala',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
  },

  // 11:00 — Pré-Pico Almoço
  {
    id: 'ht-11-1',
    hour: 11,
    titulo: 'Pré-pico: UHC carregada e tempos de espera a verde',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-11-2',
    hour: 11,
    titulo: 'Filtrar óleo fritadeiras e encher arca de batatas',
    zoneId: 'planta-grelhas',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-11-3',
    hour: 11,
    titulo: 'Repor copos, palhinhas, guardanapos e molhos frente',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
  },
  {
    id: 'ht-11-4',
    hour: 11,
    titulo: 'Esvaziar caixotes de lixo antes da hora de ponta',
    zoneId: 'planta-copa',
    fallbackLvZona: 'Copa / Lixos',
  },

  // 12:00 — Pico Almoço (1ª Hora)
  {
    id: 'ht-12-1',
    hour: 12,
    titulo: 'Controlo R2P / OEPE e qualidade de montagem na linha',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-12-2',
    hour: 12,
    titulo: 'Verificar batatas quentes/salgadas e rotação de carnes',
    zoneId: 'planta-grelhas',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-12-3',
    hour: 12,
    titulo: 'Acompanhar fila nos quiosques e recolha de tabuleiros',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
  },

  // 13:00 — Pico Almoço (2ª Hora)
  {
    id: 'ht-13-1',
    hour: 13,
    titulo: 'Reabastecer carnes e frango nas arcas de serviço',
    zoneId: 'planta-camara-negativa',
    fallbackLvZona: 'Câmaras',
    critica: true,
  },
  {
    id: 'ht-13-2',
    hour: 13,
    titulo: 'Limpeza rápida de bancadas e troca de panos sanitizados',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
  },
  {
    id: 'ht-13-3',
    hour: 13,
    titulo: 'Controlo de tabuleiros lavados e stock de recipientes',
    zoneId: 'planta-copa',
    fallbackLvZona: 'Copa / Lixos',
  },

  // 14:00 — Pós-Pico Almoço
  {
    id: 'ht-14-1',
    hour: 14,
    titulo: 'Limpeza de sala, mesas, cadeiras de bebé e WC',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
  },
  {
    id: 'ht-14-2',
    hour: 14,
    titulo: 'Raspar e higienizar placas das grelhas',
    zoneId: 'planta-grelhas',
    fallbackLvZona: 'Cozinha',
  },
  {
    id: 'ht-14-3',
    hour: 14,
    titulo: 'Organizar câmara positiva e confirmar porta fechada',
    zoneId: 'planta-camara-positiva',
    fallbackLvZona: 'Câmaras',
  },

  // 15:00 — Troca de Turno
  {
    id: 'ht-15-1',
    hour: 15,
    titulo: 'Passagem de turno: validar validades secundárias na linha',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-15-2',
    hour: 15,
    titulo: 'Repor caixas de hambúrguer, copos e embalagens delivery',
    zoneId: 'planta-stock',
    fallbackLvZona: 'Stock / Embalagens',
  },
  {
    id: 'ht-15-3',
    hour: 15,
    titulo: 'Despejar lixos da copa e lavar utensílios do almoço',
    zoneId: 'planta-copa',
    fallbackLvZona: 'Copa / Lixos',
  },

  // 16:00 — Tarde / Manutenção Preventiva
  {
    id: 'ht-16-1',
    hour: 16,
    titulo: 'Verificar temperatura de gelados, milkshakes e bebidas',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
  },
  {
    id: 'ht-16-2',
    hour: 16,
    titulo: 'Revisão de stock de alface, tomate e queijo na positiva',
    zoneId: 'planta-camara-positiva',
    fallbackLvZona: 'Câmaras',
  },
  {
    id: 'ht-16-3',
    hour: 16,
    titulo: 'Limpeza de filtros e estação de batatas',
    zoneId: 'planta-grelhas',
    fallbackLvZona: 'Cozinha',
  },

  // 17:00 — Preparação Pré-Jantar
  {
    id: 'ht-17-1',
    hour: 17,
    titulo: 'Rever ambientação da tarde e pão para o pico de jantar',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
  },
  {
    id: 'ht-17-2',
    hour: 17,
    titulo: 'Organizar stock seco e paletes de bebidas/embalagens',
    zoneId: 'planta-stock',
    fallbackLvZona: 'Stock / Embalagens',
  },
  {
    id: 'ht-17-3',
    hour: 17,
    titulo: 'Confirmar WC e quiosques prontos para o jantar',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
  },

  // 18:00 — Pré-Pico Jantar
  {
    id: 'ht-18-1',
    hour: 18,
    titulo: 'Pré-pico jantar: testar temperaturas UHC e carnes',
    zoneId: 'planta-grelhas',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-18-2',
    hour: 18,
    titulo: 'Carregar arcas de congelados para suportar pico jantar',
    zoneId: 'planta-camara-negativa',
    fallbackLvZona: 'Câmaras',
    critica: true,
  },
  {
    id: 'ht-18-3',
    hour: 18,
    titulo: 'Trocar panos e renovar baldes de sanitização na linha',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
  },

  // 19:00 — Pico Jantar (1ª Hora)
  {
    id: 'ht-19-1',
    hour: 19,
    titulo: 'Monitorizar tempos de serviço e exatidão de pedidos',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
    critica: true,
  },
  {
    id: 'ht-19-2',
    hour: 19,
    titulo: 'Verificar qualidade do produto final e pinças sem glúten',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-19-3',
    hour: 19,
    titulo: 'Controlar nível de óleo e stock de batatas na cuba',
    zoneId: 'planta-grelhas',
    fallbackLvZona: 'Cozinha',
  },

  // 20:00 — Pico Jantar (2ª Hora)
  {
    id: 'ht-20-1',
    hour: 20,
    titulo: 'Ronda de sala: tabuleiros, lixos e WC de clientes',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
  },
  {
    id: 'ht-20-2',
    hour: 20,
    titulo: 'Reabastecer molhos, queijos e vegetais da câmara positiva',
    zoneId: 'planta-camara-positiva',
    fallbackLvZona: 'Câmaras',
  },
  {
    id: 'ht-20-3',
    hour: 20,
    titulo: 'Manter copa fluida: lavar recipientes e grelhas auxiliares',
    zoneId: 'planta-copa',
    fallbackLvZona: 'Copa / Lixos',
  },

  // 21:00 — Pós-Pico Jantar
  {
    id: 'ht-21-1',
    hour: 21,
    titulo: 'Reduzir níveis UHC para minimizar quebras de fim de noite',
    zoneId: 'planta-linha-cozinha',
    fallbackLvZona: 'Cozinha',
  },
  {
    id: 'ht-21-2',
    hour: 21,
    titulo: 'Iniciar limpeza parcial de fritadeiras não essenciais',
    zoneId: 'planta-grelhas',
    fallbackLvZona: 'Cozinha',
  },
  {
    id: 'ht-21-3',
    hour: 21,
    titulo: 'Repor stock de abertura para o turno seguinte',
    zoneId: 'planta-stock',
    fallbackLvZona: 'Stock / Embalagens',
  },

  // 22:00 — Pré-Fecho
  {
    id: 'ht-22-1',
    hour: 22,
    titulo: 'Registo noturno de temperaturas das câmaras',
    zoneId: 'planta-camara-positiva',
    fallbackLvZona: 'Câmaras',
    critica: true,
  },
  {
    id: 'ht-22-2',
    hour: 22,
    titulo: 'Limpeza profunda de quiosques, balcão e sala',
    zoneId: 'planta-frente',
    fallbackLvZona: 'Sala / WC',
  },
  {
    id: 'ht-22-3',
    hour: 22,
    titulo: 'Lavagem final de recipientes, pistolas e ralos da copa',
    zoneId: 'planta-copa',
    fallbackLvZona: 'Copa / Lixos',
  },

  // 23:00 — Fecho
  {
    id: 'ht-23-1',
    hour: 23,
    titulo: 'Desligar grelhas/fritadeiras e verificar segurança gás/energia',
    zoneId: 'planta-grelhas',
    fallbackLvZona: 'Cozinha',
    critica: true,
  },
  {
    id: 'ht-23-2',
    hour: 23,
    titulo: 'Confirmar câmaras fechadas, trancadas e sem produto fora',
    zoneId: 'planta-camara-negativa',
    fallbackLvZona: 'Câmaras',
    critica: true,
  },
  {
    id: 'ht-23-3',
    hour: 23,
    titulo: 'Retirar todos os lixos e validar fecho da copa',
    zoneId: 'planta-copa',
    fallbackLvZona: 'Copa / Lixos',
  },
];

export function resolveTaskZone(
  task: HourlyTask,
  zones: PlantaZone[]
): PlantaZone | null {
  const byId = zones.find((z) => z.id === task.zoneId);
  if (byId) return byId;
  const byLv = zones.find((z) => z.lvZona === task.fallbackLvZona);
  if (byLv) return byLv;
  return zones[0] || null;
}

export function formatHourSlot(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

import {
  AppStorageState,
  ContainerAggregation,
  DashboardKPIs,
  GunAggregation,
  LojaDatabase,
  StoreProfile,
} from '../types';
import { formatCurrency } from './calculations';
import { normalizeToLojaDatabase } from '../storage/normalize';

/**
 * Exporta a lista de compras (Recipientes + Pistolas) para CSV compatível com Excel PT.
 */
export function exportShoppingListCSV(
  profile: StoreProfile,
  containerAggs: ContainerAggregation[],
  gunAggs: GunAggregation[],
  kpis: DashboardKPIs
): void {
  const sep = ';';
  const escapeCell = (val: string | number) => {
    const str = String(val);
    if (str.includes(sep) || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: (string | number)[][] = [
    ['Perfil de Loja', profile.nome],
    ['Data de Exportação', new Date().toLocaleString('pt-PT')],
    [
      'Cenário Simulado',
      `Dia de Pico: ${profile.params.vPico}€ | Buffer Copa: ${profile.params.bufferCopa}%`,
    ],
    [],
    ['=== RECIPIENTES ==='],
    [
      'Modelo',
      'Usa Tampa',
      'Produtos Associados',
      'Fixos na Linha',
      'Total Necessário',
      'Stock Caixas',
      'Balanço Caixas',
      'Comprar Caixas',
      'Stock Tampas',
      'Balanço Tampas',
      'Comprar Tampas',
      'Subtotal (€)',
    ],
  ];

  for (const agg of containerAggs) {
    const prodNames =
      agg.produtos
        .map((p) => `${p.product.nome} (${p.proj.nTotalRecipientes})`)
        .join(', ') || 'Sem produtos';

    rows.push([
      agg.container.nome,
      agg.container.usaTampa ? 'Sim' : 'Não',
      prodNames,
      agg.fixosLinha,
      agg.totalNecessario,
      agg.stockCaixas,
      agg.balancoCaixas,
      agg.aComprarCaixas,
      agg.container.usaTampa ? agg.stockTampas : '-',
      agg.container.usaTampa && agg.balancoTampas !== null
        ? agg.balancoTampas
        : '-',
      agg.container.usaTampa ? agg.aComprarTampas : 0,
      agg.subtotalCusto.toFixed(2).replace('.', ','),
    ]);
  }

  rows.push([]);
  rows.push(['=== PISTOLAS DE MOLHO ===']);
  rows.push([
    'Modelo',
    'Molhos Associados',
    'Total Necessário',
    'Stock Atual',
    'Balanço',
    'A Comprar',
    'Subtotal (€)',
  ]);

  for (const agg of gunAggs) {
    const sauceNames =
      agg.produtos
        .map((p) => `${p.product.nome} (${p.proj.nTotalPistolas})`)
        .join(', ') || 'Sem molhos';

    rows.push([
      agg.gun.nome,
      sauceNames,
      agg.totalNecessario,
      agg.stockAtual,
      agg.balanco,
      agg.aComprar,
      agg.subtotalCusto.toFixed(2).replace('.', ','),
    ]);
  }

  rows.push([]);
  rows.push(['=== RESUMO GLOBAL ===']);
  rows.push(['Total Recipientes Necessários', kpis.totalRecipientesNecessarios]);
  rows.push(['Caixas a Comprar', kpis.totalCaixasAComprar]);
  rows.push(['Tampas a Comprar', kpis.totalTampasAComprar]);
  rows.push(['Pistolas a Comprar', kpis.totalPistolasAComprar]);
  rows.push([
    'Custo Estimado Total (€)',
    kpis.custoEstimadoTotal.toFixed(2).replace('.', ','),
  ]);

  const csvContent =
    '\uFEFF' + rows.map((r) => r.map(escapeCell).join(sep)).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = profile.nome
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '');
  link.href = url;
  link.download = `encomenda-mcd-${slug || 'loja'}-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Resumo formatado para colar no WhatsApp ou Email.
 */
export function buildClipboardSummary(
  profile: StoreProfile,
  containerAggs: ContainerAggregation[],
  gunAggs: GunAggregation[],
  kpis: DashboardKPIs
): string {
  const lines: string[] = [];
  lines.push(`*LISTA DE COMPRAS — COZINHA McDONALD'S*`);
  lines.push(`Loja: ${profile.nome}`);
  lines.push(
    `Cenário: Dia de Pico ${formatCurrency(profile.params.vPico)} | Buffer Copa: ${profile.params.bufferCopa}%`
  );
  lines.push(`Data: ${new Date().toLocaleDateString('pt-PT')}`);
  lines.push('----------------------------------------');

  const missingContainers = containerAggs.filter(
    (a) => a.aComprarCaixas > 0 || a.aComprarTampas > 0
  );
  const missingGuns = gunAggs.filter((a) => a.aComprar > 0);

  if (missingContainers.length === 0 && missingGuns.length === 0) {
    lines.push('✅ Stock atual suficiente para o cenário simulado.');
  } else {
    if (missingContainers.length > 0) {
      lines.push('*Recipientes:*');
      for (const agg of missingContainers) {
        const parts: string[] = [];
        if (agg.aComprarCaixas > 0)
          parts.push(`${agg.aComprarCaixas} caixa(s)`);
        if (agg.container.usaTampa && agg.aComprarTampas > 0)
          parts.push(`${agg.aComprarTampas} tampa(s)`);
        const cost =
          agg.subtotalCusto > 0 ? ` — ${formatCurrency(agg.subtotalCusto)}` : '';
        lines.push(`• ${agg.container.nome}: ${parts.join(' + ')}${cost}`);
      }
    }

    if (missingGuns.length > 0) {
      lines.push('');
      lines.push('*Pistolas de Molho:*');
      for (const agg of missingGuns) {
        const cost =
          agg.subtotalCusto > 0 ? ` — ${formatCurrency(agg.subtotalCusto)}` : '';
        lines.push(`• ${agg.gun.nome}: ${agg.aComprar} unid.${cost}`);
      }
    }
  }

  lines.push('----------------------------------------');
  lines.push(
    `Total: ${kpis.totalCaixasAComprar} caixa(s) | ${kpis.totalTampasAComprar} tampa(s) | ${kpis.totalPistolasAComprar} pistola(s)`
  );
  if (kpis.custoEstimadoTotal > 0) {
    lines.push(`Custo Estimado: ${formatCurrency(kpis.custoEstimadoTotal)}`);
  }
  if (kpis.alertasArca > 0) {
    lines.push(
      `⚠️ Atenção: ${kpis.alertasArca} produto(s) congelado(s) excedem a capacidade da arca no maior turno.`
    );
  }

  return lines.join('\n');
}

export function exportBackupJSON(data: LojaDatabase | AppStorageState): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dados_loja-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedJSON(rawText: string): LojaDatabase | null {
  try {
    const parsed = JSON.parse(rawText);
    return normalizeToLojaDatabase(parsed);
  } catch {
    return null;
  }
}

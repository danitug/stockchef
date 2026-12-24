import {
  ContainerAggregation,
  ContainerModel,
  DashboardKPIs,
  GlobalParams,
  GunAggregation,
  GunModel,
  OcrSheetDay,
  ProductConfig,
  ProductProjection,
} from '../types';

/**
 * Extrai o valor de pico de uma folha OCR para um produto específico.
 */
export function getSheetValueForProduct(
  sheet: OcrSheetDay,
  product: ProductConfig
): number | null {
  const entry = sheet.values[product.id];
  if (!entry) return null;

  if (product.sourceTable === 'tabela1_ambientacao') {
    const val =
      product.vagaMode === '1_vaga' ? entry.pico1Vaga : entry.pico2Vagas;
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
  }

  return typeof entry.maiorTurno === 'number' && Number.isFinite(entry.maiorTurno)
    ? entry.maiorTurno
    : null;
}

/**
 * Regressão Linear Simples (Mínimos Quadrados) para projetar Y em função de V_pico.
 * Suporta 1, 2, 3 ou mais folhas. Garante Math.max(0, resultado).
 */
export function linearRegressionProject(
  points: Array<{ x: number; y: number }>,
  targetX: number
): number {
  if (points.length === 0) return 0;
  if (points.length === 1) {
    return Math.max(0, points[0].y);
  }

  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  for (const pt of points) {
    sumX += pt.x;
    sumY += pt.y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let numerator = 0;
  let denominator = 0;
  for (const pt of points) {
    const dx = pt.x - meanX;
    const dy = pt.y - meanY;
    numerator += dx * dy;
    denominator += dx * dx;
  }

  if (denominator === 0) {
    return Math.max(0, meanY);
  }

  const slope = numerator / denominator;
  const intercept = meanY - slope * meanX;
  const predicted = intercept + slope * targetX;

  return Number.isFinite(predicted) ? Math.max(0, predicted) : 0;
}

/**
 * Calcula projeção e dimensionamento para um produto.
 */
export function calculateProductProjection(
  product: ProductConfig,
  sheets: OcrSheetDay[],
  params: GlobalParams
): ProductProjection {
  const points: Array<{ x: number; y: number }> = [];
  for (const sheet of sheets) {
    const val = getSheetValueForProduct(sheet, product);
    if (val !== null && sheet.vendas > 0) {
      points.push({ x: sheet.vendas, y: val });
    }
  }

  const qPicoProjetada = linearRegressionProject(points, params.vPico);

  // Modo Recipiente
  const cap = product.capacidadePorRecipiente;
  const rawOperacional =
    cap > 0 && qPicoProjetada > 0 ? Math.ceil(qPicoProjetada / cap) : 0;
  const hasMax =
    product.maxOperacional !== null &&
    product.maxOperacional !== undefined &&
    product.maxOperacional > 0;
  const nOperacional = hasMax
    ? Math.min(rawOperacional, Math.floor(product.maxOperacional as number))
    : rawOperacional;
  const isCapped = hasMax && rawOperacional > nOperacional;
  const bufferUsado = Math.max(
    0,
    product.bufferOverride !== null ? product.bufferOverride : params.bufferCopa
  );
  const nTotalRecipientes =
    nOperacional > 0 ? Math.ceil(nOperacional * (1 + bufferUsado / 100)) : 0;

  // Modo Pistola
  const nTotalPistolas =
    Math.max(0, Math.floor(product.postosAtivosLinha || 0)) +
    Math.max(0, Math.floor(product.reservaTrocaLavagem || 0));

  // Modo Congelado / Arca
  const fatorCaixa = Math.max(0.01, product.sacosPorCaixa || 1);
  const qPicoEmSacos = qPicoProjetada * fatorCaixa;
  const capArca = Math.max(0.01, product.capacidadeArca || 1);
  const ocupacaoArcaPct = (qPicoEmSacos / capArca) * 100;
  const vezesStockagem =
    qPicoEmSacos > 0 ? Math.ceil(qPicoEmSacos / capArca) : 0;
  const excessoArca = Math.max(0, qPicoEmSacos - capArca);
  const alertaArca =
    product.ativo && product.category === 'congelado' && qPicoEmSacos > capArca;

  return {
    productId: product.id,
    qPicoProjetada,
    nOperacional,
    isCapped,
    bufferUsado,
    nTotalRecipientes,
    nTotalPistolas,
    qPicoEmSacos,
    ocupacaoArcaPct,
    vezesStockagem,
    excessoArca,
    alertaArca,
  };
}

/**
 * Calcula tudo para o dashboard: projeções por produto, agregação por recipiente,
 * agregação por pistola e KPIs globais.
 */
export function computeDashboard(
  containers: ContainerModel[],
  guns: GunModel[],
  products: ProductConfig[],
  sheets: OcrSheetDay[],
  params: GlobalParams
): {
  projections: Record<string, ProductProjection>;
  containerAggs: ContainerAggregation[];
  gunAggs: GunAggregation[];
  kpis: DashboardKPIs;
} {
  const projections: Record<string, ProductProjection> = {};
  for (const product of products) {
    projections[product.id] = calculateProductProjection(product, sheets, params);
  }

  const activeProducts = products.filter((p) => p.ativo);

  const containerAggs: ContainerAggregation[] = containers.map((container) => {
    const linked = activeProducts
      .filter((p) => p.category === 'recipiente' && p.containerId === container.id)
      .map((product) => ({
        product,
        proj: projections[product.id],
      }));

    const necessarioProdutos = linked.reduce(
      (sum, item) => sum + item.proj.nTotalRecipientes,
      0
    );
    const fixosLinha = Math.max(0, Math.floor(container.fixosLinha || 0));
    const totalNecessario = necessarioProdutos + fixosLinha;

    const stockCaixas = Math.max(0, Math.floor(container.stockCaixas || 0));
    const stockTampas = Math.max(0, Math.floor(container.stockTampas || 0));

    const balancoCaixas = stockCaixas - totalNecessario;
    const balancoTampas = container.usaTampa
      ? stockTampas - totalNecessario
      : null;

    const aComprarCaixas = Math.max(0, totalNecessario - stockCaixas);
    const aComprarTampas = container.usaTampa
      ? Math.max(0, totalNecessario - stockTampas)
      : 0;

    const precoCaixa =
      container.precoUnitCaixa !== null && container.precoUnitCaixa >= 0
        ? container.precoUnitCaixa
        : 0;
    const precoTampa =
      container.usaTampa &&
      container.precoUnitTampa !== null &&
      container.precoUnitTampa >= 0
        ? container.precoUnitTampa
        : 0;

    const subtotalCusto =
      aComprarCaixas * precoCaixa + aComprarTampas * precoTampa;

    const hasPricing =
      container.precoUnitCaixa !== null ||
      (container.usaTampa && container.precoUnitTampa !== null);

    return {
      container,
      produtos: linked,
      necessarioProdutos,
      fixosLinha,
      totalNecessario,
      stockCaixas,
      stockTampas,
      balancoCaixas,
      balancoTampas,
      aComprarCaixas,
      aComprarTampas,
      subtotalCusto,
      hasPricing,
    };
  });

  const gunAggs: GunAggregation[] = guns.map((gun) => {
    const linked = activeProducts
      .filter((p) => p.category === 'pistola' && p.gunId === gun.id)
      .map((product) => ({
        product,
        proj: projections[product.id],
      }));

    const totalNecessario = linked.reduce(
      (sum, item) => sum + item.proj.nTotalPistolas,
      0
    );
    const stockAtual = Math.max(0, Math.floor(gun.stockAtual || 0));
    const balanco = stockAtual - totalNecessario;
    const aComprar = Math.max(0, totalNecessario - stockAtual);
    const preco =
      gun.precoUnit !== null && gun.precoUnit >= 0 ? gun.precoUnit : 0;
    const subtotalCusto = aComprar * preco;

    return {
      gun,
      produtos: linked,
      totalNecessario,
      stockAtual,
      balanco,
      aComprar,
      subtotalCusto,
      hasPricing: gun.precoUnit !== null,
    };
  });

  const alertasArca = activeProducts.filter(
    (p) => p.category === 'congelado' && projections[p.id]?.alertaArca
  ).length;

  const kpis: DashboardKPIs = {
    totalRecipientesNecessarios: containerAggs.reduce(
      (s, a) => s + a.totalNecessario,
      0
    ),
    totalCaixasAComprar: containerAggs.reduce(
      (s, a) => s + a.aComprarCaixas,
      0
    ),
    totalTampasAComprar: containerAggs.reduce(
      (s, a) => s + a.aComprarTampas,
      0
    ),
    totalPistolasNecessarias: gunAggs.reduce(
      (s, a) => s + a.totalNecessario,
      0
    ),
    totalPistolasAComprar: gunAggs.reduce((s, a) => s + a.aComprar, 0),
    alertasArca,
    custoEstimadoTotal:
      containerAggs.reduce((s, a) => s + a.subtotalCusto, 0) +
      gunAggs.reduce((s, a) => s + a.subtotalCusto, 0),
    modelosComFalta:
      containerAggs.filter((a) => a.aComprarCaixas > 0 || a.aComprarTampas > 0)
        .length + gunAggs.filter((a) => a.aComprar > 0).length,
  };

  return { projections, containerAggs, gunAggs, kpis };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number, maxDecimals = 2): string {
  return new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

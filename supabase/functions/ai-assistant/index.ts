import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface HistoryMessage {
  role: "user" | "model";
  text: string;
}

interface ImageInput {
  mimeType: string;
  data: string; // base64 without data: prefix
}

type AiScope =
  | "auto"
  | "all"
  | "stockchef"
  | "lv"
  | "formacoes"
  | "planta"
  | "operacoes";
type ModuleKey = "stockchef" | "lv" | "formacoes" | "planta" | "operacoes";

interface RequestBody {
  question?: string;
  lojaKey?: string;
  scope?: AiScope;
  history?: HistoryMessage[];
  images?: ImageInput[];
}

function normalizeForMatch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function resolveTargetModules(
  scope: AiScope | undefined,
  question: string
): ModuleKey[] {
  if (
    scope === "stockchef" ||
    scope === "lv" ||
    scope === "formacoes" ||
    scope === "planta" ||
    scope === "operacoes"
  ) {
    return [scope];
  }
  if (scope === "all") {
    return ["stockchef", "lv", "formacoes", "planta", "operacoes"];
  }

  // Modo 'auto': deteta automaticamente quais os módulos necessários
  const q = normalizeForMatch(question);
  const picked = new Set<ModuleKey>();

  if (
    /\b(stock|compra|compras|caixa|caixas|tampa|tampas|pistola|pistolas|arca|arcas|congelad|ocr|venda|vendas|pico|recipiente|recipientes|tupperware|custo|preco|stockchef|buffer)\b/.test(
      q
    )
  ) {
    picked.add("stockchef");
  }
  if (
    /\b(lv|volta|gerente|turno|anomalia|anomalias|passagem|nota|notas|kpi|kpis|r2p|rush|paralelo|objetivo|objetivos|checkpoint|checkpoints|limpeza|temperatura|pendente|pendentes)\b/.test(
      q
    )
  ) {
    picked.add("lv");
  }
  if (
    /\b(formac|treino|treinar|treinador|equipa|matriz|presente|presentes|colaborador|colaboradores|funcionario|funcionarios|posto|postos|horario|horarios|escala|novo|novos|autonomo|inicial|competencia|competencias)\b/.test(
      q
    )
  ) {
    picked.add("formacoes");
  }
  if (
    /\b(planta|mapa|zona|zonas|layout|camara|cozinha|copa|balneario|sala)\b/.test(
      q
    )
  ) {
    picked.add("planta");
  }

  if (
    /\b(avaria|avarias|manutencao|chamado|cofre|haccp|lavagem|maos|pausa|pausas|picagem|picagens|falta|faltas|spmh|mao de obra|troco|trocos)\b/.test(
      q
    )
  ) {
    picked.add("operacoes");
  }

  if (picked.size > 0) {
    return Array.from(picked);
  }

  // Fallback para perguntas genéricas ou fotos sem palavra-chave específica
  return ["stockchef", "lv", "formacoes", "planta", "operacoes"];
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function linearRegressionProject(
  points: Array<{ x: number; y: number }>,
  targetX: number
): number {
  if (points.length === 0) return 0;
  if (points.length === 1) return Math.max(0, points[0].y);
  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  for (const pt of points) {
    sumX += pt.x;
    sumY += pt.y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let den = 0;
  for (const pt of points) {
    const dx = pt.x - meanX;
    const dy = pt.y - meanY;
    num += dx * dy;
    den += dx * dx;
  }
  if (den === 0) return Math.max(0, meanY);
  const slope = num / den;
  const predicted = meanY - slope * meanX + slope * targetX;
  return Number.isFinite(predicted) ? Math.max(0, predicted) : 0;
}

function summarizeDatabase(
  modules: Record<string, unknown>
): string {
  const sections: string[] = [];

  // 1. StockChef (com Lista de Compras e Alertas de Arcas calculados exatamente como na app)
  const sc = modules.stockchef as Record<string, unknown> | undefined;
  if (sc && Array.isArray(sc.profiles)) {
    const profiles = sc.profiles as Array<Record<string, unknown>>;
    const active =
      profiles.find((p) => p.id === sc.activeProfileId) || profiles[0];
    if (active) {
      const params = (active.params || {}) as Record<string, unknown>;
      const vPico = Number(params.vPico ?? 20000);
      const bufferCopa = Number(params.bufferCopa ?? 25);
      const containers = Array.isArray(active.containers)
        ? (active.containers as Array<Record<string, unknown>>)
        : [];
      const guns = Array.isArray(active.guns)
        ? (active.guns as Array<Record<string, unknown>>)
        : [];
      const products = Array.isArray(active.products)
        ? (active.products as Array<Record<string, unknown>>)
        : [];
      const sheets = Array.isArray(active.sheets)
        ? (active.sheets as Array<Record<string, unknown>>)
        : [];

      const activeProducts = products.filter((p) => Boolean(p.ativo));
      const projByProductId: Record<
        string,
        {
          nTotalRecipientes: number;
          nTotalPistolas: number;
          ocupacaoArcaPct: number;
          vezesStockagem: number;
          alertaArca: boolean;
        }
      > = {};

      for (const p of activeProducts) {
        const pid = String(p.id);
        const pts: Array<{ x: number; y: number }> = [];
        for (const s of sheets) {
          const vendas = Number(s.vendas ?? 0);
          const vals = (s.values || {}) as Record<string, Record<string, unknown>>;
          const entry = vals[pid];
          if (!entry || vendas <= 0) continue;
          const rawVal =
            p.sourceTable === "tabela1_ambientacao"
              ? p.vagaMode === "1_vaga"
                ? entry.pico1Vaga
                : entry.pico2Vagas
              : entry.maiorTurno;
          if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
            pts.push({ x: vendas, y: rawVal });
          }
        }
        const qPico = linearRegressionProject(pts, vPico);
        const cap = Number(p.capacidadePorRecipiente ?? 0);
        const rawOp = cap > 0 && qPico > 0 ? Math.ceil(qPico / cap) : 0;
        const maxOp =
          typeof p.maxOperacional === "number" && p.maxOperacional > 0
            ? Math.floor(p.maxOperacional)
            : null;
        const nOp = maxOp !== null ? Math.min(rawOp, maxOp) : rawOp;
        const buf = Math.max(
          0,
          p.bufferOverride !== null && p.bufferOverride !== undefined
            ? Number(p.bufferOverride)
            : bufferCopa
        );
        const nTotalRecipientes =
          nOp > 0 ? Math.ceil(nOp * (1 + buf / 100)) : 0;
        const nTotalPistolas =
          Math.max(0, Math.floor(Number(p.postosAtivosLinha ?? 0))) +
          Math.max(0, Math.floor(Number(p.reservaTrocaLavagem ?? 0)));
        const fatorCaixa = Math.max(0.01, Number(p.sacosPorCaixa ?? 1));
        const qSacos = qPico * fatorCaixa;
        const capArca = Math.max(0.01, Number(p.capacidadeArca ?? 1));
        const ocupacaoArcaPct = Math.round((qSacos / capArca) * 100);
        const vezesStockagem = qSacos > 0 ? Math.ceil(qSacos / capArca) : 0;
        const alertaArca = p.category === "congelado" && qSacos > capArca;

        projByProductId[pid] = {
          nTotalRecipientes,
          nTotalPistolas,
          ocupacaoArcaPct,
          vezesStockagem,
          alertaArca,
        };
      }

      const containerSummary = containers.map((c) => {
        const cid = String(c.id);
        const necProd = activeProducts
          .filter((p) => p.category === "recipiente" && String(p.containerId) === cid)
          .reduce((sum, p) => sum + (projByProductId[String(p.id)]?.nTotalRecipientes || 0), 0);
        const fixos = Math.max(0, Math.floor(Number(c.fixosLinha ?? 0)));
        const totalNec = necProd + fixos;
        const stockC = Math.max(0, Math.floor(Number(c.stockCaixas ?? 0)));
        const stockT = Math.max(0, Math.floor(Number(c.stockTampas ?? 0)));
        const usaTampa = Boolean(c.usaTampa);
        const comprarC = Math.max(0, totalNec - stockC);
        const comprarT = usaTampa ? Math.max(0, totalNec - stockT) : 0;
        const pC = typeof c.precoUnitCaixa === "number" && c.precoUnitCaixa >= 0 ? c.precoUnitCaixa : 0;
        const pT = usaTampa && typeof c.precoUnitTampa === "number" && c.precoUnitTampa >= 0 ? c.precoUnitTampa : 0;
        const custo = Number((comprarC * pC + comprarT * pT).toFixed(2));
        return {
          nome: c.nome,
          necessario: totalNec,
          stockCaixas: stockC,
          aComprarCaixas: comprarC,
          ...(usaTampa ? { stockTampas: stockT, aComprarTampas: comprarT } : {}),
          custoEstimado: custo,
        };
      });

      const gunSummary = guns.map((g) => {
        const gid = String(g.id);
        const totalNec = activeProducts
          .filter((p) => p.category === "pistola" && String(p.gunId) === gid)
          .reduce((sum, p) => sum + (projByProductId[String(p.id)]?.nTotalPistolas || 0), 0);
        const stock = Math.max(0, Math.floor(Number(g.stockAtual ?? 0)));
        const comprar = Math.max(0, totalNec - stock);
        const pU = typeof g.precoUnit === "number" && g.precoUnit >= 0 ? g.precoUnit : 0;
        return {
          nome: g.nome,
          necessario: totalNec,
          stockAtual: stock,
          aComprar: comprar,
          custoEstimado: Number((comprar * pU).toFixed(2)),
        };
      });

      const shoppingContainers = containerSummary.filter(
        (c) => c.aComprarCaixas > 0 || (c.aComprarTampas ?? 0) > 0
      );
      const shoppingGuns = gunSummary.filter((g) => g.aComprar > 0);
      const totalCaixas = containerSummary.reduce((s, c) => s + c.aComprarCaixas, 0);
      const totalTampas = containerSummary.reduce((s, c) => s + (c.aComprarTampas ?? 0), 0);
      const totalPistolas = gunSummary.reduce((s, g) => s + g.aComprar, 0);
      const custoTotal = Number(
        (
          containerSummary.reduce((s, c) => s + c.custoEstimado, 0) +
          gunSummary.reduce((s, g) => s + g.custoEstimado, 0)
        ).toFixed(2)
      );

      const freezerAlerts = activeProducts
        .filter((p) => p.category === "congelado" && projByProductId[String(p.id)]?.alertaArca)
        .map((p) => ({
          nome: p.nome,
          ocupacaoPct: projByProductId[String(p.id)].ocupacaoArcaPct,
          vezesStockagem: projByProductId[String(p.id)].vezesStockagem,
        }));

      sections.push(
        `## STOCKCHEF & LISTA DE COMPRAS (Loja ativa: ${String(active.nome || "—")})`,
        `Parâmetros simulação: vendas pico €${vPico}, buffer copa ${bufferCopa}%, folhas OCR: ${sheets
          .map((s) => `${String(s.dataLabel || "—")} (€${String(s.vendas ?? 0)})`)
          .join(", ")}`,
        `LISTA DE COMPRAS (Resumo): ${totalCaixas} caixas + ${totalTampas} tampas + ${totalPistolas} pistolas a comprar | Custo estimado total: €${custoTotal}`,
        `Recipientes a comprar (${shoppingContainers.length}): ${
          shoppingContainers.length > 0 ? JSON.stringify(shoppingContainers) : "Nenhum (stock suficiente)"
        }`,
        `Pistolas a comprar (${shoppingGuns.length}): ${
          shoppingGuns.length > 0 ? JSON.stringify(shoppingGuns) : "Nenhuma (stock suficiente)"
        }`,
        `Todos os recipientes (stock vs necessário): ${JSON.stringify(containerSummary)}`,
        `Todas as pistolas (stock vs necessário): ${JSON.stringify(gunSummary)}`,
        `Alertas de arcas de congelados (${freezerAlerts.length}): ${
          freezerAlerts.length > 0 ? JSON.stringify(freezerAlerts) : "Nenhum alerta"
        }`
      );
    }
  }

  // 2. LV — Volta de Gerente
  const lv = modules.lv as Record<string, unknown> | undefined;
  if (lv) {
    const dataAtiva = String(lv.dataAtiva || "—");
    const turnoAtivo = String(lv.turnoAtivo || "—");
    const shiftKey = `${dataAtiva}_${turnoAtivo}`;
    const checkpoints = Array.isArray(lv.checkpoints)
      ? (lv.checkpoints as Array<Record<string, unknown>>)
      : [];
    const notas = Array.isArray(lv.notasPassagem)
      ? (lv.notasPassagem as Array<Record<string, unknown>>)
      : [];
    const objetivos = Array.isArray(lv.objetivosSemanais)
      ? (lv.objetivosSemanais as Array<Record<string, unknown>>)
      : [];
    const logs = Array.isArray(lv.logs)
      ? (lv.logs as Array<Record<string, unknown>>)
      : [];
    const kpisMap = (lv.kpisPorTurno || {}) as Record<string, unknown>;
    const planoMap = (lv.planoParaleloPorTurno || {}) as Record<
      string,
      Array<Record<string, unknown>>
    >;

    const anomalias = checkpoints
      .filter((c) => Boolean(c.comAnomalia))
      .map((c) => ({
        nome: c.nome,
        zona: c.zona,
        notas: c.notas,
        ultimoGerente: c.ultimoGerente,
        ultimaVerificacao: c.ultimaVerificacao,
      }));
    const notasPendentes = notas
      .filter((n) => !n.resolvida)
      .map((n) => ({
        texto: n.texto,
        autor: n.autor,
        dataDia: n.dataDia,
        turno: n.turno,
      }));
    const verificadosTurno = logs.filter(
      (l) => l.dataDia === dataAtiva && l.turno === turnoAtivo
    ).length;

    sections.push(
      `## LV — VOLTA DE GERENTE`,
      `Turno ativo: ${dataAtiva} (${turnoAtivo}) · Gerente: ${String(lv.gerenteAtivo || "—")}`,
      `Checkpoints: ${checkpoints.length} total, ${verificadosTurno} registos no turno ativo, ${anomalias.length} anomalias abertas`,
      `Anomalias abertas: ${JSON.stringify(anomalias)}`,
      `Notas de passagem pendentes (${notasPendentes.length}): ${JSON.stringify(notasPendentes)}`,
      `KPIs turno ativo: ${JSON.stringify(kpisMap[shiftKey] || null)}`,
      `Plano paralelo turno ativo: ${JSON.stringify(planoMap[shiftKey] || [])}`,
      `Objetivos semanais (${objetivos.length}): ${JSON.stringify(
        objetivos.map((o) => ({
          titulo: o.titulo,
          zona: o.zona,
          metaSemanal: o.metaSemanal,
          totalConclusoes: Array.isArray(o.conclusoes)
            ? o.conclusoes.length
            : 0,
        }))
      )}`
    );
  }

  // 3. Formações
  const form = modules.formacoes as Record<string, unknown> | undefined;
  if (form) {
    const stations = Array.isArray(form.stations)
      ? (form.stations as Array<Record<string, unknown>>)
      : [];
    const staff = Array.isArray(form.staff)
      ? (form.staff as Array<Record<string, unknown>>)
      : [];
    const presentIds = new Set(
      Array.isArray(form.presentStaffIds)
        ? (form.presentStaffIds as string[])
        : []
    );
    const history = Array.isArray(form.history)
      ? (form.history as Array<Record<string, unknown>>)
      : [];
    const initialPlans = Array.isArray(form.initialPlans)
      ? (form.initialPlans as Array<Record<string, unknown>>)
      : [];

    const stationNameById: Record<string, string> = {};
    for (const st of stations) {
      stationNameById[String(st.id)] = String(st.nome || st.id);
    }

    const staffSummary = staff.map((m) => {
      const skillsObj = (m.skills || {}) as Record<string, number>;
      const nonZero: string[] = [];
      let allAtLeast2 = stations.length > 0;
      const lvl3: string[] = [];
      for (const st of stations) {
        const sid = String(st.id);
        const val = Number(skillsObj[sid] ?? 0);
        if (val < 2) allAtLeast2 = false;
        if (val === 3) lvl3.push(stationNameById[sid]);
        if (val > 0) nonZero.push(`${stationNameById[sid]}=${val}`);
      }
      const tags = [
        m.novoNaEquipa ? "Novo" : "",
        presentIds.has(String(m.id)) ? "Presente" : "",
      ]
        .filter(Boolean)
        .join(",");
      const tagStr = tags ? ` [${tags}]` : "";
      if (allAtLeast2) {
        return `${String(m.nome)}${tagStr}: todos>=2${lvl3.length ? ` (Treinador: ${lvl3.join(", ")})` : ""}`;
      }
      return `${String(m.nome)}${tagStr}: ${nonZero.length ? nonZero.join(", ") : "todos=0"}`;
    });

    const initialPending = initialPlans.map((p) => {
      const items = Array.isArray(p.items)
        ? (p.items as Array<Record<string, unknown>>)
        : [];
      const pendentes = items
        .filter((it) => !it.concluida && !it.naoAplicavel)
        .map((it) => ({
          nome: it.nome,
          dataPrevista: it.dataPrevista,
          categoria: it.categoria,
        }));
      return {
        funcionario: p.funcionarioNome,
        pendentesCount: pendentes.length,
        proximos: pendentes.slice(0, 6),
      };
    });

    sections.push(
      `## FORMAÇÕES (0=Sem formação, 1=Em formação, 2=Autónomo, 3=Treinador)`,
      `Postos (${stations.length}): ${stations.map((s) => String(s.nome)).join(", ")}`,
      `Presentes hoje (${presentIds.size}/${staff.length}): ${staff
        .filter((m) => presentIds.has(String(m.id)))
        .map((m) => String(m.nome))
        .join(", ") || "nenhum selecionado"}`,
      `Equipa (${staff.length}):\n${staffSummary.join("\n")}`,
      `Formação Inicial pendente: ${JSON.stringify(initialPending)}`,
      `Últimas sessões (${Math.min(history.length, 10)} de ${history.length}): ${JSON.stringify(
        history.slice(0, 10)
      )}`
    );
  }

  // 4. Planta (sem base64 imageDataUrl para poupar tokens)
  const planta = modules.planta as Record<string, unknown> | undefined;
  if (planta && Array.isArray(planta.zones)) {
    const zones = (planta.zones as Array<Record<string, unknown>>).map((z) => ({
      nome: z.nome,
      lvZona: z.lvZona || null,
      formacaoPostos: z.formacaoPostos || [],
      stockChefCategorias: z.stockChefCategorias || [],
    }));
    sections.push(`## PLANTA DA LOJA (${zones.length} zonas)`, JSON.stringify(zones));
  }

  return sections.join("\n");
}

async function callGemini(
  apiKey: string,
  payload: Record<string, unknown>
): Promise<{ text: string; model: string }> {
  const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
  const errors: string[] = [];

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const raw = await res.text();

    if (res.ok) {
      const data = JSON.parse(raw) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const parts = data.candidates?.[0]?.content?.parts || [];
      const text = parts
        .map((p) => p.text || "")
        .join("")
        .trim();

      if (!text) {
        throw new Error(
          "A IA devolveu uma resposta vazia. Tenta reformular a pergunta."
        );
      }
      return { text, model };
    }

    errors.push(`${model} (${res.status}): ${raw.slice(0, 260)}`);
  }

  throw new Error(errors.join(" | "));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Método não permitido." }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Sessão inválida. Inicia sessão primeiro." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    let geminiApiKey = Deno.env.get("GEMINI_API_KEY")?.trim() || "";

    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: "Configuração do Supabase em falta." }, 500);
    }

    const body = (await req.json()) as RequestBody;
    const question = (body.question || "").trim();
    const lojaKey = (body.lojaKey || "loja-principal").trim() || "loja-principal";
    const scope = body.scope || "auto";
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const images = Array.isArray(body.images) ? body.images.slice(0, 4) : [];

    if (!question && images.length === 0) {
      return jsonResponse(
        { error: "Escreve uma pergunta ou anexa pelo menos uma foto." },
        400
      );
    }

    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } =
      await supabaseClient.auth.getUser();
    if (userErr || !userData?.user) {
      return jsonResponse({ error: "Não autenticado." }, 401);
    }

    if (!geminiApiKey && supabaseServiceRoleKey) {
      const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);
      const { data: secretRow } = await adminClient
        .from("app_secrets")
        .select("value")
        .eq("key", "GEMINI_API_KEY")
        .maybeSingle();
      if (secretRow?.value) {
        geminiApiKey = String(secretRow.value).trim();
      }
    }

    if (!geminiApiKey) {
      return jsonResponse(
        {
          error:
            "Chave GEMINI_API_KEY não encontrada (nem em Secrets nem em app_secrets).",
        },
        500
      );
    }

    const targetModules = resolveTargetModules(scope, question);
    const moduleIds = targetModules.map((k) => `${lojaKey}:${k}`);

    const { data: rows, error: dbErr } = await supabaseClient
      .from("loja_databases")
      .select("id, payload")
      .in("id", moduleIds);

    if (dbErr) {
      return jsonResponse(
        { error: `Erro ao ler base de dados: ${dbErr.message}` },
        500
      );
    }

    const modules: Record<string, unknown> = {};
    if (rows && rows.length > 0) {
      for (const row of rows) {
        for (const k of targetModules) {
          if (row.id === `${lojaKey}:${k}`) {
            modules[k] = row.payload;
          }
        }
      }
    } else {
      const { data: legacy } = await supabaseClient
        .from("loja_databases")
        .select("payload")
        .eq("id", lojaKey)
        .maybeSingle();
      if (legacy?.payload && typeof legacy.payload === "object") {
        const legModules = (legacy.payload as Record<string, unknown>).modules;
        if (legModules && typeof legModules === "object") {
          for (const k of targetModules) {
            modules[k] = (legModules as Record<string, unknown>)[k];
          }
        }
      }
    }

    const dbContext = summarizeDatabase(modules);

    const contents: Array<{
      role: "user" | "model";
      parts: Array<Record<string, unknown>>;
    }> = [];

    for (const msg of history) {
      if (!msg?.text?.trim()) continue;
      contents.push({
        role: msg.role === "model" ? "model" : "user",
        parts: [{ text: msg.text.trim() }],
      });
    }

    const userParts: Array<Record<string, unknown>> = [];
    for (const img of images) {
      if (!img?.data || !img?.mimeType) continue;
      userParts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.data,
        },
      });
    }
    userParts.push({
      text:
        question ||
        "Analisa as fotos enviadas tendo em conta o contexto operacional da loja.",
    });

    contents.push({
      role: "user",
      parts: userParts,
    });

    const systemInstruction = {
      parts: [
        {
          text: [
            "És o Assistente IA operacional do Centro de Operações / StockChef Mc.",
            "Responde sempre em Português de Portugal (PT-PT), de forma clara, direta e prática para gerentes de turno.",
            "Usa apenas os dados fornecidos abaixo da base de dados em tempo real e as imagens enviadas pelo utilizador. Não inventes números que não estejam nos dados.",
            "Quando o utilizador enviar uma foto (ex: folha OCR, horário de turno, anomalia, stock ou equipamento), analisa cuidadosamente o conteúdo visível e cruza com os dados da loja quando fizer sentido.",
            "Quando apropriado, usa listas curtas e negritos para leitura rápida em telemóvel.",
            "",
            "--- DADOS ATUAIS DA LOJA ---",
            dbContext || "(Sem dados carregados)",
          ].join("\n"),
        },
      ],
    };

    const { text, model } = await callGemini(geminiApiKey, {
      systemInstruction,
      contents,
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1200,
      },
    });

    return jsonResponse({ answer: text, model, loadedModules: targetModules });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro interno no assistente IA.";
    console.error("[ai-assistant] error:", message);
    return jsonResponse({ error: message }, 500);
  }
});

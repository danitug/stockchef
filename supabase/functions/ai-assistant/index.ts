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

interface RequestBody {
  question?: string;
  lojaKey?: string;
  history?: HistoryMessage[];
  images?: ImageInput[];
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

function summarizeDatabase(
  modules: Record<string, unknown>
): string {
  const sections: string[] = [];

  // 1. StockChef
  const sc = modules.stockchef as Record<string, unknown> | undefined;
  if (sc && Array.isArray(sc.profiles)) {
    const profiles = sc.profiles as Array<Record<string, unknown>>;
    const active =
      profiles.find((p) => p.id === sc.activeProfileId) || profiles[0];
    if (active) {
      const params = (active.params || {}) as Record<string, unknown>;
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

      const activeProducts = products
        .filter((p) => p.ativo)
        .map((p) => ({
          nome: p.nome,
          categoria: p.category,
          unidade: p.unidade,
          capacidadePorRecipiente: p.capacidadePorRecipiente,
          capacidadeArca: p.capacidadeArca,
          sacosPorCaixa: p.sacosPorCaixa,
          maxOperacional: p.maxOperacional,
        }));

      sections.push(
        `## STOCKCHEF (Loja ativa: ${String(active.nome || "—")})`,
        `Parâmetros: vendas pico €${String(params.vPico ?? "—")}, buffer copa ${String(params.bufferCopa ?? "—")}%`,
        `Recipientes (${containers.length}): ${JSON.stringify(
          containers.map((c) => ({
            nome: c.nome,
            fixosLinha: c.fixosLinha,
            stockCaixas: c.stockCaixas,
            stockTampas: c.stockTampas,
            usaTampa: c.usaTampa,
            precoCaixa: c.precoUnitCaixa,
            precoTampa: c.precoUnitTampa,
          }))
        )}`,
        `Pistolas (${guns.length}): ${JSON.stringify(
          guns.map((g) => ({
            nome: g.nome,
            stockAtual: g.stockAtual,
            precoUnit: g.precoUnit,
          }))
        )}`,
        `Produtos ativos (${activeProducts.length}): ${JSON.stringify(activeProducts)}`,
        `Folhas OCR (${sheets.length} dias): ${sheets
          .map((s) => `${String(s.dataLabel || "—")} (€${String(s.vendas ?? 0)})`)
          .join(", ")}`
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
      const mappedSkills: Record<string, number> = {};
      for (const st of stations) {
        const sid = String(st.id);
        mappedSkills[stationNameById[sid]] = Number(skillsObj[sid] ?? 0);
      }
      return {
        nome: m.nome,
        novo: Boolean(m.novoNaEquipa),
        presenteHoje: presentIds.has(String(m.id)),
        niveis: mappedSkills,
      };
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
      `Equipa e matriz (${staff.length}): ${JSON.stringify(staffSummary)}`,
      `Formação Inicial pendente: ${JSON.stringify(initialPending)}`,
      `Últimas sessões (${Math.min(history.length, 15)} de ${history.length}): ${JSON.stringify(
        history.slice(0, 15)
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
  const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
  const errors: string[] = [];

  const attempt = async (url: string, headers: Record<string, string>) => {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      body: JSON.stringify(payload),
    });
    const raw = await res.text();
    return { res, raw };
  };

  for (const model of models) {
    const endpoints = apiKey.startsWith("AQ.")
      ? [
          {
            label: `vertex:${model}`,
            url: `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
            headers: {} as Record<string, string>,
          },
          {
            label: `aistudio:${model}`,
            url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
            headers: {} as Record<string, string>,
          },
        ]
      : [
          {
            label: `aistudio:${model}`,
            url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
            headers: { "x-goog-api-key": apiKey },
          },
        ];

    for (const ep of endpoints) {
      const { res, raw } = await attempt(ep.url, ep.headers);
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

      errors.push(`${ep.label} (${res.status}): ${raw.slice(0, 220)}`);
    }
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

    const moduleKeys = ["stockchef", "lv", "formacoes", "planta"] as const;
    const moduleIds = moduleKeys.map((k) => `${lojaKey}:${k}`);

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
        for (const k of moduleKeys) {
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
          Object.assign(modules, legModules as Record<string, unknown>);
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
        temperature: 0.3,
        maxOutputTokens: 2048,
      },
    });

    return jsonResponse({ answer: text, model });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro interno no assistente IA.";
    console.error("[ai-assistant] error:", message);
    return jsonResponse({ error: message }, 500);
  }
});

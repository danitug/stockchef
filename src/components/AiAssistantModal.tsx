import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { supabase, supabaseLojaKey } from '../lib/supabaseClient';
import {
  OcrProductDayValue,
  ProductConfig,
  StaffMember,
} from '../types';

interface FileAttachment {
  id: string;
  name: string;
  kind: 'image' | 'pdf';
  mimeType: string;
  data: string; // base64 without data: prefix
  previewUrl?: string;
}

type AiScope = 'auto' | 'stockchef' | 'lv' | 'formacoes' | 'planta' | 'all';

const SCOPE_OPTIONS: Array<{ key: AiScope; label: string }> = [
  { key: 'auto', label: 'Auto' },
  { key: 'stockchef', label: 'StockChef' },
  { key: 'lv', label: 'LV' },
  { key: 'formacoes', label: 'Formações' },
  { key: 'planta', label: 'Planta' },
  { key: 'all', label: 'Tudo' },
];

const MODULE_NAMES: Record<string, string> = {
  stockchef: 'StockChef',
  lv: 'LV',
  formacoes: 'Formações',
  planta: 'Planta',
};

interface PendingScheduleImport {
  kind: 'schedule';
  selectedIds: string[];
  unmatchedNames: string[];
  applied?: boolean;
}

interface PendingOcrImport {
  kind: 'ocr';
  dataLabel: string;
  vendas: number;
  values: Record<string, OcrProductDayValue>;
  applied?: boolean;
}

type PendingAiImport = PendingScheduleImport | PendingOcrImport;

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  attachments?: Array<{ kind: 'image' | 'pdf'; name: string; previewUrl?: string }>;
  loadedModules?: string[];
  isError?: boolean;
  pendingImport?: PendingAiImport;
}

interface AiAssistantModalProps {
  isOpen: boolean;
  staff: StaffMember[];
  products: ProductConfig[];
  onClose: () => void;
  onApplyPresentStaff: (staffIds: string[]) => void;
  onImportOcrSheet: (
    dataLabel: string,
    vendas: number,
    values: Record<string, OcrProductDayValue>
  ) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const MAX_FILES = 4;
const MAX_IMAGE_DIM = 1024;
const MAX_PDF_BYTES = 6 * 1024 * 1024; // 6 MB

const QUICK_PROMPTS = [
  'Quem devo meter em formação hoje?',
  'Anomalias e notas pendentes da LV',
  'Resumo do stock e compras',
  'Anexar foto ou PDF para analisar',
];

async function compressImageForAi(file: File): Promise<FileAttachment> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Erro ao ler "${file.name}".`));
      el.src = objectUrl;
    });

    const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Não foi possível comprimir a imagem.');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
    const base64 = dataUrl.split(',')[1] || '';

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name || 'print.jpg',
      kind: 'image',
      mimeType: 'image/jpeg',
      data: base64,
      previewUrl: dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function readPdfForAi(file: File): Promise<FileAttachment> {
  if (file.size > MAX_PDF_BYTES) {
    throw new Error(
      `O PDF "${file.name}" excede 6 MB. Comprime-o ou envia apenas as páginas necessárias.`
    );
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Erro ao ler "${file.name}".`));
    reader.readAsDataURL(file);
  });
  const base64 = dataUrl.split(',')[1] || '';
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name || 'documento.pdf',
    kind: 'pdf',
    mimeType: 'application/pdf',
    data: base64,
  };
}

function extractJsonFromText(raw: string): Record<string, unknown> | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  staff,
  products,
  onClose,
  onApplyPresentStaff,
  onImportOcrSheet,
  onToast,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [scope, setScope] = useState<AiScope>('auto');
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [armedImportMode, setArmedImportMode] = useState<
    'schedule' | 'ocr' | null
  >(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const processFilesRef = useRef<(files: File[]) => Promise<void>>(async () => {});

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onWindowPaste = (e: ClipboardEvent) => {
      const items = Array.from(e.clipboardData?.items || []);
      const pastedFiles: File[] = [];
      for (const item of items) {
        if (
          item.kind === 'file' &&
          (item.type.startsWith('image/') || item.type === 'application/pdf')
        ) {
          const f = item.getAsFile();
          if (f) pastedFiles.push(f);
        }
      }
      if (pastedFiles.length > 0) {
        e.preventDefault();
        void processFilesRef.current(pastedFiles);
      }
    };
    window.addEventListener('paste', onWindowPaste);
    return () => window.removeEventListener('paste', onWindowPaste);
  }, [isOpen]);

  if (!isOpen) return null;

  const processFiles = async (files: File[]) => {
    if (files.length === 0) return;

    setUploadError(null);
    const remaining = MAX_FILES - attachments.length;
    if (remaining <= 0) {
      setUploadError(`Máximo de ${MAX_FILES} ficheiros por mensagem.`);
      return;
    }

    const toProcess = files.slice(0, remaining);
    try {
      const processed: FileAttachment[] = [];
      for (const f of toProcess) {
        if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
          processed.push(await readPdfForAi(f));
        } else if (f.type.startsWith('image/')) {
          processed.push(await compressImageForAi(f));
        } else {
          throw new Error(
            `Formato não suportado (${f.name}). Envia imagens (PNG/JPG/WebP) ou PDF.`
          );
        }
      }
      setAttachments((prev) => {
        const next = [...prev, ...processed];
        if (armedImportMode && next.length > 0) {
          window.setTimeout(() => {
            void runStructuredImport(armedImportMode, next);
          }, 30);
        }
        return next;
      });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Erro ao processar ficheiros.'
      );
    }
  };

  processFilesRef.current = processFiles;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    await processFiles(files);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleClearChat = () => {
    setMessages([]);
    setAttachments([]);
    setUploadError(null);
  };

  const runStructuredImport = async (
    mode: 'schedule' | 'ocr',
    overrideFiles?: FileAttachment[]
  ) => {
    if (loading || !supabase) return;
    const filesToUse = overrideFiles ?? attachments;
    if (filesToUse.length === 0) {
      setArmedImportMode(mode);
      return;
    }

    const currentAttachments = [...filesToUse];
    const userLabel =
      mode === 'schedule'
        ? 'Extrair colaboradores presentes a partir deste horário.'
        : 'Extrair valores da folha Abastecimento 24/2 e Ambientação para o StockChef.';

    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        text: userLabel,
        attachments: currentAttachments.map((a) => ({
          kind: a.kind,
          name: a.name,
          previewUrl: a.previewUrl,
        })),
      },
    ]);
    setAttachments([]);
    setArmedImportMode(null);
    setUploadError(null);
    setLoading(true);

    try {
      const prompt =
        mode === 'schedule'
          ? [
              'Analisa a imagem/PDF do horário diário enviado e identifica TODOS os colaboradores escalados/presentes.',
              'Faz correspondência com a lista oficial da equipa abaixo (mesmo que na folha apareça só primeiro+último nome ou abreviado):',
              JSON.stringify(staff.map((s) => ({ id: s.id, nome: s.nome }))),
              'Devolve APENAS um objeto JSON válido (sem texto extra) neste formato exato:',
              '{"matchedIds":["stf-17"],"unmatchedNames":["Nome não encontrado"],"resumo":"Breve resumo em PT-PT"}',
            ].join('\n')
          : [
              'Analisa a foto/PDF da folha "Abastecimento 24/2 e Ambientação" e extrai a data (ex: "26/12"), as vendas (€) se visíveis (ou 20000 por defeito) e os valores numéricos por produto.',
              'Regras das tabelas:',
              '- tabela1_ambientacao: extrai "pico2Vagas" (soma máxima de 2 vagas consecutivas na linha Ambientação) e "pico1Vaga" (maior vaga isolada).',
              '- tabela2_preparacao: extrai "maiorTurno" (maior valor da linha Preparação, ignorando Consumo e Dia).',
              '- tabela3_abastecimento: extrai "maiorTurno" (máximo entre 1º, 2º e 3º turno).',
              'Catálogo de produtos (usa exatamente estes IDs como chaves em "values"):',
              JSON.stringify(
                products.map((p) => ({
                  id: p.id,
                  nome: p.nome,
                  unidade: p.unidade,
                  sourceTable: p.sourceTable,
                }))
              ),
              'Devolve APENAS um objeto JSON válido neste formato exato:',
              '{"dataLabel":"26/12","vendas":20000,"values":{"prod-id":{"pico2Vagas":4,"pico1Vaga":2,"maiorTurno":6}},"resumo":"Breve resumo"}',
            ].join('\n');

      const { data, error } = await supabase.functions.invoke('ai-assistant', {
        body: {
          question: prompt,
          lojaKey: supabaseLojaKey,
          scope: mode === 'schedule' ? 'formacoes' : 'stockchef',
          history: [],
          images: currentAttachments.map((a) => ({
            mimeType: a.mimeType,
            data: a.data,
          })),
        },
      });

      if (error) throw new Error(error.message || 'Erro ao contactar IA.');
      if (data?.error) throw new Error(String(data.error));

      const answerText = String(data?.answer || '').trim();
      const parsed = extractJsonFromText(answerText);
      if (!parsed) {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text:
              answerText ||
              'Não consegui extrair dados estruturados desta imagem. Tenta uma foto mais nítida.',
          },
        ]);
        return;
      }

      if (mode === 'schedule') {
        const validStaffIds = new Set(staff.map((s) => s.id));
        const matchedIds = Array.isArray(parsed.matchedIds)
          ? parsed.matchedIds.filter(
              (id): id is string =>
                typeof id === 'string' && validStaffIds.has(id)
            )
          : [];
        const unmatchedNames = Array.isArray(parsed.unmatchedNames)
          ? parsed.unmatchedNames.filter(
              (n): n is string => typeof n === 'string' && n.trim().length > 0
            )
          : [];
        const resumo =
          typeof parsed.resumo === 'string' && parsed.resumo.trim()
            ? parsed.resumo.trim()
            : `Detetados ${matchedIds.length} colaborador(es) da equipa na imagem.`;

        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text: resumo,
            pendingImport: {
              kind: 'schedule',
              selectedIds: matchedIds,
              unmatchedNames,
            },
          },
        ]);
      } else {
        const dataLabel =
          typeof parsed.dataLabel === 'string' && parsed.dataLabel.trim()
            ? parsed.dataLabel.trim()
            : new Date().toLocaleDateString('pt-PT', {
                day: '2-digit',
                month: '2-digit',
              });
        const vendas =
          typeof parsed.vendas === 'number' && Number.isFinite(parsed.vendas)
            ? Math.max(0, Math.round(parsed.vendas))
            : 20000;
        const validProdIds = new Set(products.map((p) => p.id));
        const cleanValues: Record<string, OcrProductDayValue> = {};
        if (parsed.values && typeof parsed.values === 'object') {
          for (const [pid, rawVal] of Object.entries(
            parsed.values as Record<string, unknown>
          )) {
            if (!validProdIds.has(pid) || !rawVal || typeof rawVal !== 'object')
              continue;
            const rv = rawVal as Record<string, unknown>;
            const entry: OcrProductDayValue = {};
            if (typeof rv.pico2Vagas === 'number' && Number.isFinite(rv.pico2Vagas))
              entry.pico2Vagas = rv.pico2Vagas;
            if (typeof rv.pico1Vaga === 'number' && Number.isFinite(rv.pico1Vaga))
              entry.pico1Vaga = rv.pico1Vaga;
            if (typeof rv.maiorTurno === 'number' && Number.isFinite(rv.maiorTurno))
              entry.maiorTurno = rv.maiorTurno;
            if (Object.keys(entry).length > 0) {
              cleanValues[pid] = entry;
            }
          }
        }
        const resumo =
          typeof parsed.resumo === 'string' && parsed.resumo.trim()
            ? parsed.resumo.trim()
            : `Extraídos ${Object.keys(cleanValues).length} produto(s) da folha ${dataLabel}.`;

        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text: resumo,
            pendingImport: {
              kind: 'ocr',
              dataLabel,
              vendas,
              values: cleanValues,
            },
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'model',
          text:
            err instanceof Error
              ? err.message
              : 'Erro ao extrair dados com a IA.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const updatePendingImport = (
    msgId: string,
    updater: (prev: PendingAiImport) => PendingAiImport
  ) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.pendingImport
          ? { ...m, pendingImport: updater(m.pendingImport) }
          : m
      )
    );
  };

  const sendMessage = async (overrideText?: string) => {
    if (loading) return;
    const question = (overrideText ?? input).trim();
    if (!question && attachments.length === 0) return;
    if (!supabase) return;

    const currentAttachments = [...attachments];
    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text:
        question ||
        (currentAttachments.length === 1
          ? 'Analisa este ficheiro.'
          : 'Analisa estes ficheiros.'),
      attachments: currentAttachments.map((a) => ({
        kind: a.kind,
        name: a.name,
        previewUrl: a.previewUrl,
      })),
    };

    const historyPayload = messages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setAttachments([]);
    setUploadError(null);
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('ai-assistant', {
        body: {
          question: userMessage.text,
          lojaKey: supabaseLojaKey,
          scope,
          history: historyPayload,
          images: currentAttachments.map((a) => ({
            mimeType: a.mimeType,
            data: a.data,
          })),
        },
      });

      if (error) {
        let detailed = error.message || 'Erro ao contactar o Assistente IA.';
        const ctx = (error as { context?: Response }).context;
        if (ctx && typeof ctx.json === 'function') {
          try {
            const errJson = (await ctx.json()) as { error?: string };
            if (errJson?.error) detailed = errJson.error;
          } catch {
            // Keep default error message
          }
        }
        throw new Error(detailed);
      }
      if (data?.error) {
        throw new Error(String(data.error));
      }

      const answerText = String(data?.answer || '').trim();
      const loadedModules = Array.isArray(data?.loadedModules)
        ? (data.loadedModules as string[])
        : undefined;
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: answerText || 'Sem resposta do modelo.',
          loadedModules,
        },
      ]);
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Não foi possível obter resposta do Assistente IA.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'model',
          text: errMsg,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Assistente IA"
        className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/25">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Assistente IA
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                BD em tempo real · Fotos, Ctrl+V e PDF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                title="Limpar conversa"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Limpar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar assistente"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Context Scope Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50/80 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/80">
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Contexto:
          </span>
          {SCOPE_OPTIONS.map((opt) => {
            const active = scope === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setScope(opt.key)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Pergunta sobre a loja, cola um print ou envia PDF
              </h3>
              <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                Cruza StockChef, LV, Formações e Planta em tempo real. Podes
                fazer <strong>Ctrl+V</strong> de qualquer print diretamente aqui.
              </p>

              <div className="mt-5 grid w-full gap-2">
                <button
                  type="button"
                  onClick={() => void runStructuredImport('schedule')}
                  className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50/80 px-3.5 py-2.5 text-left text-xs font-bold text-amber-950 transition hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
                >
                  <Users className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>Importar Horário (Ctrl+V print ou PDF) → Marcar Presentes</span>
                </button>
                <button
                  type="button"
                  onClick={() => void runStructuredImport('ocr')}
                  className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50/80 px-3.5 py-2.5 text-left text-xs font-bold text-emerald-950 transition hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200"
                >
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>Importar Folha 24/2 (Ctrl+V print ou PDF) → StockChef OCR</span>
                </button>
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      if (prompt === 'Anexar foto ou PDF para analisar') {
                        fileInputRef.current?.click();
                      } else {
                        void sendMessage(prompt);
                      }
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-amber-500/40 dark:hover:bg-amber-500/10"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                      : msg.isError
                        ? 'border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200'
                        : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {msg.attachments.map((att, idx) =>
                        att.kind === 'pdf' ? (
                          <span
                            key={`${msg.id}-att-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold ring-1 ring-white/25 dark:bg-slate-950/15 dark:ring-slate-950/20"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            <span className="max-w-[160px] truncate">
                              {att.name}
                            </span>
                          </span>
                        ) : (
                          <img
                            key={`${msg.id}-att-${idx}`}
                            src={att.previewUrl}
                            alt={att.name}
                            className="h-20 w-20 rounded-lg object-cover ring-1 ring-white/30"
                          />
                        )
                      )}
                    </div>
                  )}
                  <div className="whitespace-pre-wrap break-words">
                    {msg.isError && (
                      <AlertCircle className="mr-1.5 inline h-3.5 w-3.5 -translate-y-[1px]" />
                    )}
                    {msg.text}
                  </div>

                  {/* Interactive Confirmation Card for Schedule Import */}
                  {msg.pendingImport?.kind === 'schedule' && (
                    <div className="mt-2.5 space-y-2.5 rounded-xl border border-amber-300 bg-white p-3 text-xs text-slate-800 dark:border-amber-500/40 dark:bg-slate-900 dark:text-slate-100">
                      <div className="font-extrabold text-amber-900 dark:text-amber-300">
                        Confirmar Presenças Detetadas (
                        {msg.pendingImport.selectedIds.length})
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {staff.map((s) => {
                          const sel =
                            msg.pendingImport?.kind === 'schedule' &&
                            msg.pendingImport.selectedIds.includes(s.id);
                          if (!sel && msg.pendingImport?.applied) return null;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              disabled={msg.pendingImport?.applied}
                              onClick={() =>
                                updatePendingImport(msg.id, (prev) => {
                                  if (prev.kind !== 'schedule') return prev;
                                  const has = prev.selectedIds.includes(s.id);
                                  return {
                                    ...prev,
                                    selectedIds: has
                                      ? prev.selectedIds.filter(
                                          (x) => x !== s.id
                                        )
                                      : [...prev.selectedIds, s.id],
                                  };
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                                sel
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {sel && <Check className="h-2.5 w-2.5" />}
                              {s.nome}
                            </button>
                          );
                        })}
                      </div>
                      {msg.pendingImport.unmatchedNames.length > 0 && (
                        <div className="text-[10px] text-slate-500">
                          Não encontrados na lista:{' '}
                          {msg.pendingImport.unmatchedNames.join(', ')}
                        </div>
                      )}
                      {msg.pendingImport.applied ? (
                        <div className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Presenças atualizadas no Plano de Turno!
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (msg.pendingImport?.kind !== 'schedule') return;
                            onApplyPresentStaff(msg.pendingImport.selectedIds);
                            updatePendingImport(msg.id, (p) => ({
                              ...p,
                              applied: true,
                            }));
                            onToast(
                              'success',
                              `${msg.pendingImport.selectedIds.length} colaborador(es) marcados como presentes no turno!`
                            );
                          }}
                          className="w-full rounded-xl bg-amber-500 px-3 py-2 text-center text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                        >
                          Confirmar e Marcar{' '}
                          {msg.pendingImport.selectedIds.length} Presentes
                        </button>
                      )}
                    </div>
                  )}

                  {/* Interactive Confirmation Card for OCR Sheet Import */}
                  {msg.pendingImport?.kind === 'ocr' && (
                    <div className="mt-2.5 space-y-2.5 rounded-xl border border-emerald-300 bg-white p-3 text-xs text-slate-800 dark:border-emerald-500/40 dark:bg-slate-900 dark:text-slate-100">
                      <div className="font-extrabold text-emerald-800 dark:text-emerald-300">
                        Confirmar Nova Folha OCR (
                        {Object.keys(msg.pendingImport.values).length} produtos
                        lidos)
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="text-[10px] font-bold text-slate-500">
                            Data da Folha
                          </span>
                          <input
                            type="text"
                            disabled={msg.pendingImport.applied}
                            value={msg.pendingImport.dataLabel}
                            onChange={(e) =>
                              updatePendingImport(msg.id, (prev) =>
                                prev.kind === 'ocr'
                                  ? { ...prev, dataLabel: e.target.value }
                                  : prev
                              )
                            }
                            className="mt-0.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[10px] font-bold text-slate-500">
                            Vendas do Dia (€)
                          </span>
                          <input
                            type="number"
                            disabled={msg.pendingImport.applied}
                            value={msg.pendingImport.vendas}
                            onChange={(e) =>
                              updatePendingImport(msg.id, (prev) =>
                                prev.kind === 'ocr'
                                  ? {
                                      ...prev,
                                      vendas: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                    }
                                  : prev
                              )
                            }
                            className="font-mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                          />
                        </label>
                      </div>
                      {msg.pendingImport.applied ? (
                        <div className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Folha OCR criada no StockChef!
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (msg.pendingImport?.kind !== 'ocr') return;
                            onImportOcrSheet(
                              msg.pendingImport.dataLabel,
                              msg.pendingImport.vendas,
                              msg.pendingImport.values
                            );
                            updatePendingImport(msg.id, (p) => ({
                              ...p,
                              applied: true,
                            }));
                            onToast(
                              'success',
                              `Folha OCR "${msg.pendingImport.dataLabel}" (${msg.pendingImport.vendas.toLocaleString('pt-PT')} €) importada para o StockChef!`
                            );
                          }}
                          className="w-full rounded-xl bg-emerald-600 px-3 py-2 text-center text-xs font-extrabold text-white hover:bg-emerald-500"
                        >
                          Confirmar e Criar Folha OCR no StockChef
                        </button>
                      )}
                    </div>
                  )}
                  {msg.role === 'model' &&
                    !msg.isError &&
                    msg.loadedModules &&
                    msg.loadedModules.length > 0 && (
                      <div className="mt-1.5 border-t border-slate-200/70 pt-1 text-[10px] text-slate-400 dark:border-slate-700/70 dark:text-slate-500">
                        Lido:{' '}
                        {msg.loadedModules
                          .map((m) => MODULE_NAMES[m] || m)
                          .join(' · ')}
                      </div>
                    )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                <span>A responder...</span>
              </div>
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Composer */}
        <div className="border-t border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/90">
          {armedImportMode && attachments.length === 0 && (
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-100">
              <span className="font-bold">
                {armedImportMode === 'schedule'
                  ? 'Modo Horário ativo: faz Ctrl+V do print agora ou escolhe o ficheiro!'
                  : 'Modo Folha 24/2 ativo: faz Ctrl+V do print agora ou escolhe o ficheiro!'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 hover:bg-amber-400"
                >
                  Escolher ficheiro
                </button>
                <button
                  type="button"
                  onClick={() => setArmedImportMode(null)}
                  className="rounded-lg p-1 text-amber-800 hover:bg-amber-200/60 dark:text-amber-200"
                  title="Cancelar"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {uploadError && (
            <div className="mb-2 flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {attachments.length > 0 && (
            <div className="mb-2 space-y-2">
              <div className="flex flex-wrap gap-2">
                {attachments.map((att) => (
                  <div key={att.id} className="relative">
                    {att.kind === 'pdf' ? (
                      <div className="flex h-14 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 pr-4 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <FileText className="h-4 w-4 shrink-0 text-rose-500" />
                        <span className="max-w-[130px] truncate">{att.name}</span>
                      </div>
                    ) : (
                      <img
                        src={att.previewUrl}
                        alt={att.name}
                        className="h-14 w-14 rounded-lg object-cover ring-1 ring-slate-300 dark:ring-slate-600"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeAttachment(att.id)}
                      aria-label="Remover ficheiro"
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white shadow-xs hover:bg-rose-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void runStructuredImport('schedule')}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  <Users className="h-3 w-3" />
                  Importar como Horário → Presentes
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void runStructuredImport('ocr')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-3 w-3" />
                  Importar como Folha 24/2 → StockChef OCR
                </button>
              </div>
            </div>
          )}

          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              multiple
              onChange={(e) => {
                void handleFileChange(e);
              }}
              className="hidden"
            />
            <button
              type="button"
              disabled={loading || attachments.length >= MAX_FILES}
              onClick={() => fileInputRef.current?.click()}
              title={`Anexar fotos ou PDF (máx. ${MAX_FILES})`}
              aria-label="Anexar fotos ou PDF"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <ImagePlus className="h-4.5 w-4.5" />
            </button>

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder="Pergunta ou cola um print (Ctrl+V)..."
              className="max-h-28 min-h-[40px] flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
            />

            <button
              type="button"
              disabled={loading || (!input.trim() && attachments.length === 0)}
              onClick={() => {
                void sendMessage();
              }}
              aria-label="Enviar mensagem"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default AiAssistantModal;

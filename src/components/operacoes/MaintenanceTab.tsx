import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Copy,
  Hash,
  Plus,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  EquipmentIssue,
  EquipmentIssueSeverity,
  EquipmentIssueStatus,
  LvZone,
} from '../../types';
import { LV_ZONES } from '../../data/lvSeedData';
import { generateId } from '../../data/ocrSeedData';
import { EQUIPMENT_PRESETS } from '../../data/operacoesSeedData';

interface MaintenanceTabProps {
  issues: EquipmentIssue[];
  activeManager: string;
  onUpdateIssues: (updater: (prev: EquipmentIssue[]) => EquipmentIssue[]) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const STATUS_META: Record<
  EquipmentIssueStatus,
  { label: string; badge: string }
> = {
  por_abrir: {
    label: 'Por abrir chamado',
    badge:
      'bg-rose-100 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/30',
  },
  chamado_aberto: {
    label: 'Chamado aberto',
    badge:
      'bg-amber-100 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/30',
  },
  resolvido: {
    label: 'Resolvido',
    badge:
      'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-500/30',
  },
};

async function compressIssuePhoto(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Erro ao ler fotografia.'));
      el.src = objectUrl;
    });
    const maxDim = 640;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas indisponível.');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const MaintenanceTab: React.FC<MaintenanceTabProps> = ({
  issues,
  activeManager,
  onUpdateIssues,
  onToast,
}) => {
  const [filter, setFilter] = useState<'open' | 'resolved' | 'all'>('open');
  const [equipamento, setEquipamento] = useState('');
  const [zona, setZona] = useState<LvZone>('Cozinha');
  const [severidade, setSeveridade] =
    useState<EquipmentIssueSeverity>('critico');
  const [numeroChamado, setNumeroChamado] = useState('');
  const [descricao, setDescricao] = useState('');
  const [fotoDataUrl, setFotoDataUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const openIssues = useMemo(
    () => issues.filter((i) => i.estado !== 'resolvido'),
    [issues]
  );

  const visibleIssues = useMemo(() => {
    const list =
      filter === 'open'
        ? openIssues
        : filter === 'resolved'
          ? issues.filter((i) => i.estado === 'resolvido')
          : issues;
    return [...list].sort((a, b) => {
      if (a.estado === 'resolvido' && b.estado !== 'resolvido') return 1;
      if (a.estado !== 'resolvido' && b.estado === 'resolvido') return -1;
      if (a.severidade !== b.severidade) {
        return a.severidade === 'critico' ? -1 : 1;
      }
      return b.criadoEm.localeCompare(a.criadoEm);
    });
  }, [issues, openIssues, filter]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const compressed = await compressIssuePhoto(f);
      setFotoDataUrl(compressed);
    } catch {
      onToast('error', 'Não foi possível processar a fotografia.');
    }
  };

  const handleAddIssue = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEq = equipamento.trim();
    if (!trimmedEq) return;

    const hasTicket = Boolean(numeroChamado.trim());
    const newIssue: EquipmentIssue = {
      id: generateId('mnt'),
      equipamento: trimmedEq,
      zona,
      severidade,
      estado: hasTicket ? 'chamado_aberto' : 'por_abrir',
      numeroChamado: numeroChamado.trim() || undefined,
      descricao: descricao.trim() || 'Avaria registada em turno.',
      fotoDataUrl,
      reportadoPor: activeManager || 'Gerente',
      criadoEm: new Date().toISOString(),
    };

    onUpdateIssues((prev) => [newIssue, ...prev]);
    setEquipamento('');
    setNumeroChamado('');
    setDescricao('');
    setFotoDataUrl(null);
    onToast('success', `Avaria em "${trimmedEq}" registada.`);
  };

  const handleSetStatus = (id: string, estado: EquipmentIssueStatus) => {
    onUpdateIssues((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              estado,
              resolvidoEm:
                estado === 'resolvido' ? new Date().toISOString() : null,
            }
          : item
      )
    );
  };

  const handleUpdateTicket = (id: string, ticket: string) => {
    onUpdateIssues((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              numeroChamado: ticket || undefined,
              estado:
                item.estado === 'por_abrir' && ticket.trim()
                  ? 'chamado_aberto'
                  : item.estado,
            }
          : item
      )
    );
  };

  const handleDelete = (id: string) => {
    onUpdateIssues((prev) => prev.filter((i) => i.id !== id));
    onToast('success', 'Registo de manutenção removido.');
  };

  const handleCopyWhatsApp = async () => {
    if (openIssues.length === 0) {
      onToast('success', 'Não existem avarias abertas neste momento.');
      return;
    }
    const lines = [
      `🔧 *MANUTENÇÃO & AVARIAS EM ABERTO (${openIssues.length})*`,
      '',
      ...openIssues.map((i) => {
        const sev =
          i.severidade === 'critico' ? '🔴 PARADO/CRÍTICO' : '🟡 C/ LIMITAÇÃO';
        const ch = i.numeroChamado
          ? `Chamado #${i.numeroChamado}`
          : '⚠️ Sem nº chamado';
        return `• *${i.equipamento}* (${i.zona}) — ${sev} | ${ch}\n  _${i.descricao}_`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onToast('success', 'Lista de avarias copiada para WhatsApp!');
    } catch {
      onToast('error', 'Não foi possível copiar para a área de transferência.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Add New Breakdown Form */}
      <form
        onSubmit={handleAddIssue}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Wrench className="h-5 w-5 text-amber-500" />
              Registar Avaria / Manutenção de Equipamento
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acompanha equipamentos parados ou com limitação entre passagens de turno até resolução técnica.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500"
          >
            <Copy className="h-3.5 w-3.5" />
            Copiar Abertas → WhatsApp
          </button>
        </div>

        {/* Quick Equipment Presets */}
        <div className="flex flex-wrap gap-1.5">
          {EQUIPMENT_PRESETS.map((p) => (
            <button
              key={p.nome}
              type="button"
              onClick={() => {
                setEquipamento(p.nome);
                setZona(p.zona);
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                equipamento === p.nome
                  ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {p.nome}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Equipamento *
            </label>
            <input
              type="text"
              required
              value={equipamento}
              onChange={(e) => setEquipamento(e.target.value)}
              placeholder="Ex: Grelha 2 — Prato direito"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Zona da Loja
            </label>
            <select
              value={zona}
              onChange={(e) => setZona(e.target.value as LvZone)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {LV_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Prioridade / Impacto
            </label>
            <select
              value={severidade}
              onChange={(e) =>
                setSeveridade(e.target.value as EquipmentIssueSeverity)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="critico">Parado / Crítico</option>
              <option value="limitado">Operacional c/ limitação</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Nº Chamado Técnico (opcional)
            </label>
            <input
              type="text"
              value={numeroChamado}
              onChange={(e) => setNumeroChamado(e.target.value)}
              placeholder="Ex: INC-48291"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Sintoma / detalhe (ex: erro E04, não atinge temperatura, ecrã bloqueado)..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Camera className="h-3.5 w-3.5 text-amber-500" />
            {fotoDataUrl ? 'Foto Anexada ✓' : 'Tirar / Anexar Foto'}
          </button>

          {fotoDataUrl && (
            <button
              type="button"
              onClick={() => setFotoDataUrl(null)}
              className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"
              title="Remover foto"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-xs transition hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            Registar Avaria
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              { key: 'open', label: `Em Aberto (${openIssues.length})` },
              {
                key: 'resolved',
                label: `Resolvidas (${issues.length - openIssues.length})`,
              },
              { key: 'all', label: `Todas (${issues.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                filter === f.key
                  ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Issues List */}
      {visibleIssues.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-400">
          {filter === 'open'
            ? 'Todos os equipamentos estão operacionais — nenhuma avaria em aberto!'
            : 'Nenhum registo encontrado neste filtro.'}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visibleIssues.map((issue) => {
            const st = STATUS_META[issue.estado];
            const isResolved = issue.estado === 'resolvido';
            return (
              <div
                key={issue.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs dark:bg-slate-900 ${
                  isResolved
                    ? 'border-slate-200 opacity-80 dark:border-slate-800'
                    : issue.severidade === 'critico'
                      ? 'border-rose-300 dark:border-rose-500/40'
                      : 'border-amber-300 dark:border-amber-500/40'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          issue.severidade === 'critico'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-500 text-slate-950'
                        }`}
                      >
                        {issue.severidade === 'critico' ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <Wrench className="h-3 w-3" />
                        )}
                        {issue.severidade === 'critico'
                          ? 'Parado / Crítico'
                          : 'C/ Limitação'}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {issue.zona}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.badge}`}
                      >
                        {st.label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(issue.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20"
                      title="Eliminar registo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <h3 className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                    {issue.equipamento}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {issue.descricao}
                  </p>

                  {issue.fotoDataUrl && (
                    <img
                      src={issue.fotoDataUrl}
                      alt={issue.equipamento}
                      className="mt-2.5 max-h-36 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                    />
                  )}

                  <div className="mt-3 flex items-center gap-2">
                    <Hash className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <input
                      type="text"
                      value={issue.numeroChamado || ''}
                      onChange={(e) =>
                        handleUpdateTicket(issue.id, e.target.value)
                      }
                      placeholder="Inserir nº de chamado técnico..."
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-400 dark:border-slate-800">
                  <span>
                    {issue.reportadoPor} ·{' '}
                    {new Date(issue.criadoEm).toLocaleDateString('pt-PT')}
                  </span>

                  <div className="flex flex-wrap gap-1.5">
                    {issue.estado !== 'chamado_aberto' && !isResolved && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSetStatus(issue.id, 'chamado_aberto')
                        }
                        className="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300"
                      >
                        Marcar Chamado Aberto
                      </button>
                    )}
                    {!isResolved ? (
                      <button
                        type="button"
                        onClick={() => handleSetStatus(issue.id, 'resolvido')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Resolvido
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetStatus(issue.id, 'por_abrir')}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                      >
                        Reabrir
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

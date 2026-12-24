import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  GraduationCap,
  ImagePlus,
  List,
  Map as MapIcon,
  MessageSquare,
  Package,
  PencilRuler,
  Plus,
  RotateCcw,
  Snowflake,
  Target,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  ContainerAggregation,
  FormacoesModuleState,
  GunAggregation,
  LvModuleState,
  PlantaModuleState,
  PlantaPoint,
  PlantaStockChefCategory,
  PlantaZone,
  ProductConfig,
  ProductProjection,
} from '../../types';
import {
  DEFAULT_PLANTA_IMAGE,
  clampCoord,
  compressPlantaImage,
  getPolygonCentroid,
} from '../../data/plantaSeedData';
import { generateId } from '../../data/ocrSeedData';
import { isSupabaseConfigured, supabase } from '../../lib/supabaseClient';
import { getPlantaSignedUrl, uploadPlantaImage } from '../../storage/plantaStorage';
import { buildTrainingSuggestions } from '../formacoes/formacoesHelpers';
import { PlantaLayer, ZoneSeverity, computeZoneSummary } from './plantaHelpers';
import { PlantaZoneDrawer } from './PlantaZoneDrawer';
import { PlantaZoneModal } from './PlantaZoneModal';

interface PlantaModuleProps {
  plantaState: PlantaModuleState;
  lvState: LvModuleState;
  formacoesState: FormacoesModuleState;
  products: ProductConfig[];
  projections: Record<string, ProductProjection>;
  containerAggs: ContainerAggregation[];
  gunAggs: GunAggregation[];
  onUpdatePlanta: (updater: (prev: PlantaModuleState) => PlantaModuleState) => void;
  onUpdateLv: (updater: (prev: LvModuleState) => LvModuleState) => void;
  onUpdateFormacoes: (
    updater: (prev: FormacoesModuleState) => FormacoesModuleState
  ) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const SEVERITY_COLORS: Record<
  ZoneSeverity,
  { stroke: string; fill: string; pin: string; glow: string }
> = {
  red: {
    stroke: '#f43f5e',
    fill: 'rgba(244, 63, 94, 0.24)',
    pin: 'bg-rose-600 text-white ring-2 ring-white dark:ring-slate-900',
    glow: 'drop-shadow(0 0 6px rgba(244,63,94,0.85))',
  },
  yellow: {
    stroke: '#f59e0b',
    fill: 'rgba(245, 158, 11, 0.24)',
    pin: 'bg-amber-500 text-slate-950 ring-2 ring-white dark:ring-slate-900',
    glow: 'drop-shadow(0 0 6px rgba(245,158,11,0.85))',
  },
  blue: {
    stroke: '#6366f1',
    fill: 'rgba(99, 102, 241, 0.24)',
    pin: 'bg-indigo-600 text-white ring-2 ring-white dark:ring-slate-900',
    glow: 'drop-shadow(0 0 6px rgba(99,102,241,0.85))',
  },
  green: {
    stroke: '#10b981',
    fill: 'rgba(16, 185, 129, 0.16)',
    pin: 'bg-emerald-600/90 text-white ring-2 ring-white/90 dark:ring-slate-900',
    glow: 'drop-shadow(0 0 5px rgba(16,185,129,0.75))',
  },
};

function pointsToSvg(points: PlantaPoint[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}

export const PlantaModule: React.FC<PlantaModuleProps> = ({
  plantaState,
  lvState,
  formacoesState,
  products,
  projections,
  containerAggs,
  gunAggs,
  onUpdatePlanta,
  onUpdateLv,
  onUpdateFormacoes,
  onToast,
}) => {
  const [layer, setLayer] = useState<PlantaLayer>('all');
  const [voltaLvMode, setVoltaLvMode] = useState(false);
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');
  const [editMode, setEditMode] = useState(false);
  const [drawingMode, setDrawingMode] = useState(false);
  const [draftPoints, setDraftPoints] = useState<PlantaPoint[]>([]);
  const [cursorPct, setCursorPct] = useState<PlantaPoint | null>(null);
  const [selectedEditZoneId, setSelectedEditZoneId] = useState<string | null>(null);
  const [draggingVertex, setDraggingVertex] = useState<{
    zoneId: string;
    index: number;
  } | null>(null);

  // Hover popup
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Drawer (click)
  const [drawerZoneId, setDrawerZoneId] = useState<string | null>(null);

  // Modal for new/edit zone
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [pendingPoints, setPendingPoints] = useState<PlantaPoint[] | null>(null);
  const [resolvedStorageUrl, setResolvedStorageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const path = plantaState.imageStoragePath;
    if (!path || !isSupabaseConfigured) {
      setResolvedStorageUrl(null);
      return;
    }

    getPlantaSignedUrl(path)
      .then((url) => {
        if (!cancelled) setResolvedStorageUrl(url);
      })
      .catch(() => {
        if (!cancelled) setResolvedStorageUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [plantaState.imageStoragePath]);

  const nowMs = Date.now();
  const allSuggestions = useMemo(
    () => buildTrainingSuggestions(formacoesState),
    [formacoesState]
  );

  const effectiveLayer: PlantaLayer = voltaLvMode ? 'lv' : layer;

  const summaries = useMemo(() => {
    return plantaState.zones.map((zone) =>
      computeZoneSummary(
        zone,
        lvState,
        formacoesState,
        products,
        projections,
        containerAggs,
        gunAggs,
        effectiveLayer,
        nowMs,
        allSuggestions
      )
    );
  }, [
    plantaState.zones,
    lvState,
    formacoesState,
    products,
    projections,
    containerAggs,
    gunAggs,
    effectiveLayer,
    nowMs,
    allSuggestions,
  ]);

  const summaryById = useMemo(() => {
    const map: Record<string, (typeof summaries)[number]> = {};
    for (const s of summaries) map[s.zone.id] = s;
    return map;
  }, [summaries]);

  const pendingLvZonesCount = useMemo(
    () => summaries.filter((s) => s.isLvPending).length,
    [summaries]
  );

  const SEVERITY_ORDER: Record<ZoneSeverity, number> = {
    red: 0,
    yellow: 1,
    blue: 2,
    green: 3,
  };
  const sortedSummaries = useMemo(() => {
    return [...summaries].sort(
      (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
    );
  }, [summaries]);

  const hoveredSummary =
    !editMode && hoveredZoneId ? summaryById[hoveredZoneId] || null : null;
  const drawerSummary = drawerZoneId ? summaryById[drawerZoneId] || null : null;
  const selectedEditZone = selectedEditZoneId
    ? plantaState.zones.find((z) => z.id === selectedEditZoneId) || null
    : null;

  const imageSrc =
    resolvedStorageUrl || plantaState.imageDataUrl || DEFAULT_PLANTA_IMAGE;

  const getPctFromClient = (clientX: number, clientY: number): PlantaPoint => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    return {
      x: clampCoord(((clientX - rect.left) / rect.width) * 100),
      y: clampCoord(((clientY - rect.top) / rect.height) * 100),
    };
  };

  const handleToggleEditMode = () => {
    setEditMode((prev) => {
      const next = !prev;
      if (next) {
        setHoveredZoneId(null);
        setDrawerZoneId(null);
      } else {
        setDrawingMode(false);
        setDraftPoints([]);
        setSelectedEditZoneId(null);
        setDraggingVertex(null);
      }
      return next;
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImage(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { storagePath, signedUrl } = await uploadPlantaImage(file);
        setResolvedStorageUrl(signedUrl);
        onUpdatePlanta((prev) => ({
          ...prev,
          imageStoragePath: storagePath,
          imageDataUrl: null,
        }));
        onToast('success', 'Nova planta enviada para o Supabase Storage.');
      } else {
        const dataUrl = await compressPlantaImage(file);
        onUpdatePlanta((prev) => ({
          ...prev,
          imageDataUrl: dataUrl,
          imageStoragePath: null,
        }));
        onToast('success', 'Nova planta carregada localmente com sucesso.');
      }
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'Erro ao processar a imagem.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleResetImage = () => {
    setResolvedStorageUrl(null);
    onUpdatePlanta((prev) => ({
      ...prev,
      imageDataUrl: null,
      imageStoragePath: null,
    }));
    onToast('success', 'Fotografia padrão da loja reposta.');
  };

  const startDrawing = () => {
    setDrawingMode(true);
    setSelectedEditZoneId(null);
    setDraftPoints([]);
  };

  const finishDrawing = () => {
    if (draftPoints.length < 3) {
      onToast('error', 'Adiciona pelo menos 3 pontos para fechar a zona.');
      return;
    }
    setPendingPoints(draftPoints);
    setModalMode('create');
    setModalOpen(true);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editMode || !drawingMode) return;
    const pt = getPctFromClient(e.clientX, e.clientY);
    setDraftPoints((prev) => [...prev, pt]);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingVertex) {
      const pt = getPctFromClient(e.clientX, e.clientY);
      onUpdatePlanta((prev) => ({
        ...prev,
        zones: prev.zones.map((z) =>
          z.id === draggingVertex.zoneId
            ? {
                ...z,
                points: z.points.map((p, i) =>
                  i === draggingVertex.index ? pt : p
                ),
              }
            : z
        ),
      }));
      return;
    }
    if (editMode && drawingMode) {
      setCursorPct(getPctFromClient(e.clientX, e.clientY));
    }
  };

  const handleCanvasPointerUp = () => {
    if (draggingVertex) {
      setDraggingVertex(null);
    }
  };

  const handleSaveZoneModal = (data: {
    nome: string;
    lvZona?: string;
    formacaoPostos?: string[];
    stockChefCategorias?: PlantaStockChefCategory[];
  }) => {
    if (modalMode === 'create' && pendingPoints && pendingPoints.length >= 3) {
      const newZone: PlantaZone = {
        id: generateId('planta'),
        nome: data.nome,
        points: pendingPoints,
        lvZona: data.lvZona,
        formacaoPostos: data.formacaoPostos,
        stockChefCategorias: data.stockChefCategorias,
      };
      onUpdatePlanta((prev) => ({
        ...prev,
        zones: [...prev.zones, newZone],
      }));
      setSelectedEditZoneId(newZone.id);
      setDrawingMode(false);
      setDraftPoints([]);
      setPendingPoints(null);
      setModalOpen(false);
      onToast('success', `Zona "${newZone.nome}" criada.`);
    } else if (modalMode === 'edit' && selectedEditZone) {
      onUpdatePlanta((prev) => ({
        ...prev,
        zones: prev.zones.map((z) =>
          z.id === selectedEditZone.id
            ? {
                ...z,
                nome: data.nome,
                lvZona: data.lvZona,
                formacaoPostos: data.formacaoPostos,
                stockChefCategorias: data.stockChefCategorias,
              }
            : z
        ),
      }));
      setModalOpen(false);
      onToast('success', `Zona "${data.nome}" atualizada.`);
    }
  };

  const handleDeleteSelectedZone = () => {
    if (!selectedEditZone) return;
    const ok = window.confirm(
      `Apagar a zona "${selectedEditZone.nome}" da planta?`
    );
    if (!ok) return;
    onUpdatePlanta((prev) => ({
      ...prev,
      zones: prev.zones.filter((z) => z.id !== selectedEditZone.id),
    }));
    setSelectedEditZoneId(null);
    onToast('success', `Zona "${selectedEditZone.nome}" apagada.`);
  };

  // Smart clamped popup position
  const getPopupStyle = (): React.CSSProperties => {
    const popupW = 285;
    const popupH = 190;
    const offset = 16;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

    let left = hoverPos.x + offset;
    let top = hoverPos.y + offset;
    if (left + popupW > vw - 12) left = hoverPos.x - popupW - offset;
    if (left < 12) left = 12;
    if (top + popupH > vh - 12) top = hoverPos.y - popupH - offset;
    if (top < 12) top = 12;

    return { left, top, width: popupW };
  };

  const layerButtons: Array<{ key: PlantaLayer; label: string }> = [
    { key: 'all', label: 'Tudo' },
    { key: 'lv', label: 'Só LV' },
    { key: 'formacoes', label: 'Só Formações' },
    { key: 'stockchef', label: 'Só Stock/Arcas' },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-5 sm:px-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Layer filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          {layerButtons.map((btn) => {
            const active = !voltaLvMode && layer === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => {
                  setVoltaLvMode(false);
                  setLayer(btn.key);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        {/* Volta LV + Edit toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setVoltaLvMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              voltaLvMode
                ? 'bg-rose-600 text-white shadow-sm'
                : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Fazer Volta LV</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                voltaLvMode
                  ? 'bg-white/25 text-white'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {pendingLvZonesCount > 0
                ? `${pendingLvZonesCount} zona${pendingLvZonesCount > 1 ? 's' : ''} por verificar`
                : 'Tudo OK'}
            </span>
          </button>

          {/* Mobile Mapa / Lista toggle */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 md:hidden dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                mobileView === 'map'
                  ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Mapa
            </button>
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                mobileView === 'list'
                  ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Lista
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleEditMode}
            className={`hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition md:inline-flex ${
              editMode
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <PencilRuler className="h-3.5 w-3.5" />
            {editMode ? 'Concluir Edição' : 'Editar Planta'}
          </button>
        </div>
      </div>

      {/* Edit Mode Sub-toolbar */}
      {editMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs dark:border-amber-500/40 dark:bg-amber-500/10">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingImage}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-bold text-slate-800 shadow-xs ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-60 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700"
            >
              <ImagePlus className="h-3.5 w-3.5 text-amber-600" />
              {uploadingImage ? 'A enviar...' : 'Carregar Nova Planta'}
            </button>

            {(plantaState.imageDataUrl || plantaState.imageStoragePath) && (
              <button
                type="button"
                onClick={handleResetImage}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white/80 px-2.5 py-1.5 font-semibold text-amber-900 hover:bg-white dark:border-amber-500/40 dark:bg-slate-800 dark:text-amber-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Repor Foto Padrão
              </button>
            )}

            {!drawingMode ? (
              <button
                type="button"
                onClick={startDrawing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950"
              >
                <Plus className="h-3.5 w-3.5" />
                Desenhar Zona
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={finishDrawing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-500"
                >
                  <Check className="h-3.5 w-3.5" />
                  Fechar Zona ({draftPoints.length} pts)
                </button>
                <button
                  type="button"
                  onClick={() => setDraftPoints((p) => p.slice(0, -1))}
                  disabled={draftPoints.length === 0}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-slate-700 ring-1 ring-slate-200 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Desfazer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawingMode(false);
                    setDraftPoints([]);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancelar
                </button>
              </>
            )}
          </div>

          {selectedEditZone && !drawingMode && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-amber-950 dark:text-amber-200">
                Selecionada: {selectedEditZone.nome}
              </span>
              <button
                type="button"
                onClick={() => {
                  setModalMode('edit');
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Editar Ligações
              </button>
              <button
                type="button"
                onClick={handleDeleteSelectedZone}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 font-bold text-white hover:bg-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Apagar
              </button>
            </div>
          )}

          {!selectedEditZone && !drawingMode && (
            <span className="text-[11px] font-medium text-amber-900/80 dark:text-amber-200/80">
              Clica numa zona para arrastar vértices ou editar ligações.
            </span>
          )}
        </div>
      )}

      {/* Mobile Quick Zone List */}
      {mobileView === 'list' && (
        <div className="space-y-2 md:hidden">
          {sortedSummaries.map((s) => {
            const { zone, severity, badgeText, statusLabel } = s;
            if (voltaLvMode && severity === 'green') return null;
            const colors = SEVERITY_COLORS[severity];
            return (
              <button
                key={`list-${zone.id}`}
                type="button"
                onClick={() => setDrawerZoneId(zone.id)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full px-2 text-xs font-extrabold ${colors.pin}`}
                  >
                    {severity === 'green' ? (
                      <Check className="h-4 w-4 stroke-[3]" />
                    ) : (
                      badgeText
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {zone.nome}
                    </div>
                    <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {statusLabel}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Abrir
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive Floor Plan Canvas */}
      <div
        className={`overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-sm dark:border-slate-800 ${
          mobileView === 'list' ? 'hidden md:block' : ''
        }`}
      >
        <div
          ref={canvasRef}
          onClick={handleCanvasClick}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={() => {
            setHoveredZoneId(null);
            setCursorPct(null);
          }}
          className={`relative w-full select-none ${
            editMode && drawingMode ? 'cursor-crosshair' : ''
          }`}
        >
          <img
            src={imageSrc}
            alt="Planta aérea da loja"
            draggable={false}
            className="block h-auto w-full select-none"
          />

          {/* SVG Polygon Overlay */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
          >
            <defs>
              <mask id="planta-dim-mask">
                <rect x="0" y="0" width="100" height="100" fill="white" />
                {hoveredSummary && !editMode && (
                  <polygon
                    points={pointsToSvg(hoveredSummary.zone.points)}
                    fill="black"
                  />
                )}
              </mask>
            </defs>

            {/* Dim rest of map when hovering a zone */}
            {hoveredSummary && !editMode && (
              <rect
                x="0"
                y="0"
                width="100"
                height="100"
                fill="rgba(15, 23, 42, 0.42)"
                mask="url(#planta-dim-mask)"
                className="pointer-events-none transition-opacity duration-150"
              />
            )}

            {/* Zones */}
            {summaries.map((s) => {
              const { zone, severity } = s;
              const isHiddenByVolta =
                voltaLvMode && !editMode && severity === 'green';
              if (isHiddenByVolta) return null;

              const colors = SEVERITY_COLORS[severity];
              const isHovered = !editMode && hoveredZoneId === zone.id;
              const isSelectedEdit = editMode && selectedEditZoneId === zone.id;
              const isHighlight = isHovered || isSelectedEdit;

              return (
                <polygon
                  key={zone.id}
                  points={pointsToSvg(zone.points)}
                  fill={isHighlight ? colors.fill : 'transparent'}
                  stroke={colors.stroke}
                  strokeWidth={isHighlight ? 3 : voltaLvMode ? 2.2 : 1.4}
                  strokeOpacity={isHighlight ? 0.98 : voltaLvMode ? 0.85 : 0.42}
                  vectorEffect="non-scaling-stroke"
                  style={isHighlight ? { filter: colors.glow } : undefined}
                  className={
                    editMode
                      ? drawingMode
                        ? 'pointer-events-none'
                        : 'cursor-pointer transition-all'
                      : 'cursor-pointer transition-all duration-150'
                  }
                  onMouseEnter={(e) => {
                    if (editMode) return;
                    setHoveredZoneId(zone.id);
                    setHoverPos({ x: e.clientX, y: e.clientY });
                  }}
                  onMouseMove={(e) => {
                    if (editMode) return;
                    setHoverPos({ x: e.clientX, y: e.clientY });
                  }}
                  onMouseLeave={() => {
                    if (editMode) return;
                    setHoveredZoneId((prev) =>
                      prev === zone.id ? null : prev
                    );
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (editMode) {
                      if (drawingMode) return;
                      setSelectedEditZoneId(zone.id);
                      return;
                    }
                    setHoveredZoneId(null);
                    setDrawerZoneId(zone.id);
                  }}
                />
              );
            })}

            {/* Drawing Preview */}
            {editMode && drawingMode && draftPoints.length > 0 && (
              <g className="pointer-events-none">
                <polyline
                  points={pointsToSvg(draftPoints)}
                  fill="rgba(245, 158, 11, 0.2)"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  vectorEffect="non-scaling-stroke"
                />
                {cursorPct && (
                  <line
                    x1={draftPoints[draftPoints.length - 1].x}
                    y1={draftPoints[draftPoints.length - 1].y}
                    x2={cursorPct.x}
                    y2={cursorPct.y}
                    stroke="#f59e0b"
                    strokeWidth={1.8}
                    strokeDasharray="1.5 1"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </g>
            )}
          </svg>

          {/* HTML Centroid Pins (never distorted) */}
          <div className="pointer-events-none absolute inset-0">
            {summaries.map((s) => {
              const { zone, severity, badgeText } = s;
              const isHiddenByVolta =
                voltaLvMode && !editMode && severity === 'green';
              if (isHiddenByVolta) return null;

              const centroid = getPolygonCentroid(zone.points);
              const colors = SEVERITY_COLORS[severity];
              const isPulsing = severity === 'red' && !editMode;
              const isHovered = !editMode && hoveredZoneId === zone.id;

              return (
                <button
                  key={`pin-${zone.id}`}
                  type="button"
                  style={{
                    left: `${centroid.x}%`,
                    top: `${centroid.y}%`,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (editMode) {
                      if (drawingMode) return;
                      setSelectedEditZoneId(zone.id);
                      return;
                    }
                    setHoveredZoneId(null);
                    setDrawerZoneId(zone.id);
                  }}
                  aria-label={`Abrir zona ${zone.nome}`}
                  className={`pointer-events-auto absolute flex min-h-[44px] min-w-[44px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isHovered ? 'scale-110' : ''
                  }`}
                >
                  <div className="relative flex flex-col items-center gap-1">
                    {isPulsing && (
                      <span className="absolute inline-flex h-7 w-7 animate-ping rounded-full bg-rose-500/70" />
                    )}
                    <span
                      className={`relative flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold shadow-lg ${colors.pin}`}
                    >
                      {severity === 'green' ? (
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      ) : (
                        badgeText
                      )}
                    </span>
                    <span className="hidden whitespace-nowrap rounded-md bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm backdrop-blur-[2px] sm:inline-block">
                      {zone.nome}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Drawing Vertex Dots (HTML, first dot clickable to close) */}
          {editMode && drawingMode && draftPoints.length > 0 && (
            <div className="pointer-events-none absolute inset-0">
              {draftPoints.map((pt, idx) => (
                <button
                  key={`draft-${idx}`}
                  type="button"
                  style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (idx === 0 && draftPoints.length >= 3) {
                      finishDrawing();
                    }
                  }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ${
                    idx === 0
                      ? 'h-4 w-4 bg-emerald-500 hover:scale-125'
                      : 'h-3 w-3 bg-amber-500'
                  }`}
                  title={
                    idx === 0 && draftPoints.length >= 3
                      ? 'Clica aqui para fechar a zona'
                      : `Vértice ${idx + 1}`
                  }
                />
              ))}
            </div>
          )}

          {/* Draggable Vertex Handles for Selected Zone in Edit Mode */}
          {editMode && !drawingMode && selectedEditZone && (
            <div className="pointer-events-none absolute inset-0">
              {selectedEditZone.points.map((pt, idx) => (
                <div
                  key={`handle-${selectedEditZone.id}-${idx}`}
                  style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as HTMLDivElement).setPointerCapture(
                      e.pointerId
                    );
                    setDraggingVertex({
                      zoneId: selectedEditZone.id,
                      index: idx,
                    });
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="pointer-events-auto absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-amber-500 shadow-lg ring-2 ring-slate-900/40 active:cursor-grabbing"
                  title={`Arrastar vértice ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Compact Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            Em atraso / Anomalia / Arca crítica
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            A vencer / Falta de stock
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
            Formação sugerida hoje
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Tudo em dia
          </span>
        </div>
        <span>Passa o rato para espreitar · Clica numa zona para agir</span>
      </div>

      {/* Floating Read-Only Hover Popup */}
      {hoveredSummary && (
        <div
          style={getPopupStyle()}
          className="pointer-events-none fixed z-30 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
              {hoveredSummary.zone.nome}
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                hoveredSummary.severity === 'red'
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                  : hoveredSummary.severity === 'yellow'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                    : hoveredSummary.severity === 'blue'
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
              }`}
            >
              {hoveredSummary.statusLabel}
            </span>
          </div>

          <div className="mt-2 space-y-1.5 text-[11px] text-slate-700 dark:text-slate-200">
            {/* LV urgent items */}
            {(effectiveLayer === 'all' || effectiveLayer === 'lv') &&
              hoveredSummary.urgentCheckpoints.map(({ cp, label }) => (
                <div key={cp.id} className="flex items-start justify-between gap-2">
                  <span className="truncate font-medium">
                    • {cp.nome}
                  </span>
                  <span className="shrink-0 text-[10px] text-slate-500 dark:text-slate-400">
                    {label}
                  </span>
                </div>
              ))}

            {(effectiveLayer === 'all' || effectiveLayer === 'lv') &&
              hoveredSummary.hasHandoverNote && (
                <div className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                  <MessageSquare className="h-3 w-3" />
                  Nota de passagem pendente
                </div>
              )}

            {/* Weekly Goal */}
            {(effectiveLayer === 'all' || effectiveLayer === 'lv') &&
              hoveredSummary.pendingGoals.length > 0 && (
                <div className="inline-flex items-center gap-1 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-semibold text-purple-800 dark:bg-purple-500/20 dark:text-purple-300">
                  <Target className="h-3 w-3" />
                  Objetivo semanal: {hoveredSummary.pendingGoals[0].goal.titulo}
                </div>
              )}

            {/* Training suggestion */}
            {(effectiveLayer === 'all' || effectiveLayer === 'formacoes') &&
              hoveredSummary.trainingSuggestions[0] && (
                <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    Treinar:{' '}
                    <strong>
                      {hoveredSummary.trainingSuggestions[0].formando.nome}
                    </strong>
                    {hoveredSummary.trainingSuggestions[0].trainers[0]
                      ? ` · Treinador: ${hoveredSummary.trainingSuggestions[0].trainers[0].member.nome}`
                      : ''}
                  </span>
                </div>
              )}

            {/* StockChef alert */}
            {(effectiveLayer === 'all' || effectiveLayer === 'stockchef') &&
              hoveredSummary.freezerAlerts[0] && (
                <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300">
                  <Snowflake className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    Arca:{' '}
                    <strong>{hoveredSummary.freezerAlerts[0].product.nome}</strong>{' '}
                    ({Math.round(hoveredSummary.freezerAlerts[0].proj.ocupacaoArcaPct)}%)
                  </span>
                </div>
              )}

            {(effectiveLayer === 'all' || effectiveLayer === 'stockchef') &&
              hoveredSummary.freezerAlerts.length === 0 &&
              hoveredSummary.stockWarningCount > 0 && (
                <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                  <Package className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {hoveredSummary.stockWarningCount} item(ns) com falta de stock
                  </span>
                </div>
              )}
          </div>

          <div className="mt-2 border-t border-slate-100 pt-1.5 text-[10px] font-medium text-slate-400 dark:border-slate-800 dark:text-slate-500">
            Clica para abrir ações
          </div>
        </div>
      )}

      {/* Action Drawer */}
      <PlantaZoneDrawer
        summary={drawerSummary}
        lvState={lvState}
        formacoesState={formacoesState}
        onClose={() => setDrawerZoneId(null)}
        onUpdateLv={onUpdateLv}
        onUpdateFormacoes={onUpdateFormacoes}
        onToast={onToast}
      />

      {/* Zone Create/Edit Modal */}
      <PlantaZoneModal
        isOpen={modalOpen}
        initialZone={modalMode === 'edit' ? selectedEditZone : null}
        stations={formacoesState.stations}
        onClose={() => {
          setModalOpen(false);
          setPendingPoints(null);
        }}
        onSave={handleSaveZoneModal}
      />
    </div>
  );
};

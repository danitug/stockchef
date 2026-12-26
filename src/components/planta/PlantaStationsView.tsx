import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  PencilRuler,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { FormacoesModuleState, PlantaPoint } from '../../types';
import { clampCoord } from '../../data/plantaSeedData';

interface PlantaStationsViewProps {
  formacoesState: FormacoesModuleState;
  imageSrc: string;
  stationPins: Record<string, PlantaPoint>;
  onUpdateStationPins: (
    updater: (prev: Record<string, PlantaPoint>) => Record<string, PlantaPoint>
  ) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const PlantaStationsView: React.FC<PlantaStationsViewProps> = ({
  formacoesState,
  imageSrc,
  stationPins,
  onUpdateStationPins,
  onToast,
}) => {
  const [viewMode, setViewMode] = useState<'cards' | 'map'>('cards');
  const [editPins, setEditPins] = useState(false);
  const [placingStationId, setPlacingStationId] = useState<string | null>(null);
  const [draggingStationId, setDraggingStationId] = useState<string | null>(
    null
  );
  const [hoveredStationId, setHoveredStationId] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    null
  );

  const mapRef = useRef<HTMLDivElement | null>(null);
  const totalStaff = formacoesState.staff.length;

  const stationStats = useMemo(() => {
    const sorted = [...formacoesState.stations].sort(
      (a, b) => a.prioridade - b.prioridade
    );
    return sorted.map((station) => {
      const level3Members = formacoesState.staff.filter(
        (m) => (m.skills[station.id] ?? 0) === 3
      );
      const pct =
        totalStaff > 0
          ? Math.round((level3Members.length / totalStaff) * 100)
          : 0;
      return {
        station,
        level3Members,
        count: level3Members.length,
        pct,
      };
    });
  }, [formacoesState.stations, formacoesState.staff, totalStaff]);

  const statsById = useMemo(() => {
    const map: Record<string, (typeof stationStats)[number]> = {};
    for (const item of stationStats) map[item.station.id] = item;
    return map;
  }, [stationStats]);

  const avgPct = useMemo(() => {
    if (stationStats.length === 0) return 0;
    const sum = stationStats.reduce((acc, s) => acc + s.pct, 0);
    return Math.round(sum / stationStats.length);
  }, [stationStats]);

  const placedCount = useMemo(
    () => stationStats.filter((s) => Boolean(stationPins[s.station.id])).length,
    [stationStats, stationPins]
  );

  const getTone = (pct: number) => {
    if (pct >= 50) {
      return {
        text: 'text-emerald-600 dark:text-emerald-400',
        stroke: '#10b981',
        bar: 'bg-emerald-500',
        pin: 'bg-emerald-600 text-white ring-2 ring-white shadow-emerald-900/30 dark:ring-slate-900',
        badge:
          'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200/70 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-500/30',
      };
    }
    if (pct >= 25) {
      return {
        text: 'text-amber-600 dark:text-amber-400',
        stroke: '#f59e0b',
        bar: 'bg-amber-500',
        pin: 'bg-amber-500 text-slate-950 ring-2 ring-white shadow-amber-900/25 dark:ring-slate-900',
        badge:
          'bg-amber-100 text-amber-800 ring-1 ring-amber-200/70 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/30',
      };
    }
    return {
      text: 'text-rose-600 dark:text-rose-400',
      stroke: '#f43f5e',
      bar: 'bg-rose-500',
      pin: 'bg-rose-600 text-white ring-2 ring-white shadow-rose-900/30 dark:ring-slate-900',
      badge:
        'bg-rose-100 text-rose-800 ring-1 ring-rose-200/70 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/30',
    };
  };

  const getPctFromClient = (clientX: number, clientY: number): PlantaPoint => {
    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    return {
      x: clampCoord(((clientX - rect.left) / rect.width) * 100),
      y: clampCoord(((clientY - rect.top) / rect.height) * 100),
    };
  };

  const handleToggleEditPins = () => {
    setEditPins((prev) => {
      const next = !prev;
      if (next) {
        setHoveredStationId(null);
        setSelectedStationId(null);
        const firstUnplaced = stationStats.find(
          (s) => !stationPins[s.station.id]
        );
        setPlacingStationId(
          firstUnplaced?.station.id || stationStats[0]?.station.id || null
        );
      } else {
        setPlacingStationId(null);
        setDraggingStationId(null);
      }
      return next;
    });
  };

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editPins || !placingStationId) return;
    const pt = getPctFromClient(e.clientX, e.clientY);
    const placedId = placingStationId;
    const stationName = statsById[placedId]?.station.nome || 'Posto';

    onUpdateStationPins((prev) => ({
      ...prev,
      [placedId]: pt,
    }));

    // Auto-select next unplaced station for fast placement
    const nextUnplaced = stationStats.find(
      (s) => s.station.id !== placedId && !stationPins[s.station.id]
    );
    setPlacingStationId(nextUnplaced ? nextUnplaced.station.id : null);
    onToast('success', `Bolinha de "${stationName}" colocada no mapa.`);
  };

  const handleMapPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingStationId) return;
    const pt = getPctFromClient(e.clientX, e.clientY);
    onUpdateStationPins((prev) => ({
      ...prev,
      [draggingStationId]: pt,
    }));
  };

  const handleMapPointerUp = () => {
    if (draggingStationId) {
      setDraggingStationId(null);
    }
  };

  const handleRemovePin = (stationId: string) => {
    const stationName = statsById[stationId]?.station.nome || 'Posto';
    onUpdateStationPins((prev) => {
      const next = { ...prev };
      delete next[stationId];
      return next;
    });
    if (selectedStationId === stationId) setSelectedStationId(null);
    setPlacingStationId(stationId);
    onToast('success', `Bolinha de "${stationName}" removida do mapa.`);
  };

  const getPopupStyle = (): React.CSSProperties => {
    const popupW = 260;
    const popupH = 160;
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

  const hoveredItem =
    !editPins && hoveredStationId ? statsById[hoveredStationId] || null : null;
  const selectedItem =
    !editPins && selectedStationId
      ? statsById[selectedStationId] || null
      : null;

  return (
    <div className="space-y-4">
      {/* Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Award className="h-5 w-5 text-amber-500" />
            Cobertura por Posto · Nível 3 (Confiança)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Percentagem da equipa com nível 3 (Confiança) em cada posto da loja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View mode toggle: Cartões vs Ver no Mapa */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setViewMode('cards');
                setEditPins(false);
                setHoveredStationId(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'cards'
                  ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cartões
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'map'
                  ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Ver no Mapa
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-center dark:border-slate-700 dark:bg-slate-800">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Equipa
            </div>
            <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-slate-900 dark:text-white">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              {totalStaff}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-center dark:border-amber-500/40 dark:bg-amber-500/15">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Média
            </div>
            <div className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
              {avgPct}%
            </div>
          </div>
        </div>
      </div>

      {/* MAP VIEW */}
      {viewMode === 'map' && (
        <div className="space-y-3">
          {/* Map Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <MapPin className="h-4 w-4 text-amber-500" />
              <span className="font-semibold">
                {placedCount}/{stationStats.length} postos no mapa
              </span>
              {!editPins && placedCount < stationStats.length && (
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  · Clica em “Posicionar Bolinhas” para colocar os restantes
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleEditPins}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                editPins
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <PencilRuler className="h-3.5 w-3.5" />
              {editPins ? 'Concluir Posicionamento' : 'Posicionar Bolinhas'}
            </button>
          </div>

          {/* Station Picker Bar (when editing pins) */}
          {editPins && (
            <div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-500/40 dark:bg-amber-500/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-amber-950 dark:text-amber-200">
                  {placingStationId
                    ? `Clica no mapa para colocar "${statsById[placingStationId]?.station.nome}" — ou arrasta qualquer bolinha.`
                    : 'Seleciona um posto abaixo para colocar/mover, ou arrasta as bolinhas diretamente no mapa.'}
                </span>
                {placingStationId && stationPins[placingStationId] && (
                  <button
                    type="button"
                    onClick={() => handleRemovePin(placingStationId)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remover do mapa
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {stationStats.map(({ station, pct }) => {
                  const isPlaced = Boolean(stationPins[station.id]);
                  const isActive = placingStationId === station.id;
                  return (
                    <button
                      key={station.id}
                      type="button"
                      onClick={() =>
                        setPlacingStationId((prev) =>
                          prev === station.id ? null : station.id
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                        isActive
                          ? 'bg-slate-900 text-white ring-2 ring-amber-500 dark:bg-amber-500 dark:text-slate-950'
                          : isPlaced
                            ? 'bg-white text-slate-800 ring-1 ring-emerald-300 hover:bg-emerald-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-emerald-500/40'
                            : 'border border-dashed border-amber-400 bg-white/80 text-amber-950 hover:bg-white dark:border-amber-500/50 dark:bg-slate-900/70 dark:text-amber-200'
                      }`}
                    >
                      {isPlaced ? (
                        <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <MapPin className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                      )}
                      <span>{station.nome}</span>
                      <span className="opacity-70">{pct}%</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Floor Plan Canvas with Station Bolinhas */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-sm dark:border-slate-800">
            <div
              ref={mapRef}
              onClick={handleMapClick}
              onPointerMove={handleMapPointerMove}
              onPointerUp={handleMapPointerUp}
              onPointerLeave={() => {
                setHoveredStationId(null);
              }}
              className={`relative w-full select-none ${
                editPins && placingStationId ? 'cursor-crosshair' : ''
              }`}
            >
              <img
                src={imageSrc}
                alt="Planta da loja — Postos Confiança"
                draggable={false}
                className="block h-auto w-full select-none"
              />

              {/* Station Bolinhas */}
              <div className="pointer-events-none absolute inset-0">
                {stationStats.map(({ station, pct }) => {
                  const pt = stationPins[station.id];
                  if (!pt) return null;
                  const tone = getTone(pct);
                  const isSelected =
                    (editPins && placingStationId === station.id) ||
                    (!editPins && selectedStationId === station.id);
                  const isHovered = !editPins && hoveredStationId === station.id;

                  return (
                    <div
                      key={`st-pin-${station.id}`}
                      style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                      onPointerDown={(e) => {
                        if (!editPins) return;
                        e.stopPropagation();
                        (e.currentTarget as HTMLDivElement).setPointerCapture(
                          e.pointerId
                        );
                        setPlacingStationId(station.id);
                        setDraggingStationId(station.id);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (editPins) {
                          setPlacingStationId(station.id);
                          return;
                        }
                        setSelectedStationId((prev) =>
                          prev === station.id ? null : station.id
                        );
                      }}
                      onMouseEnter={(e) => {
                        if (editPins) return;
                        setHoveredStationId(station.id);
                        setHoverPos({ x: e.clientX, y: e.clientY });
                      }}
                      onMouseMove={(e) => {
                        if (editPins) return;
                        setHoverPos({ x: e.clientX, y: e.clientY });
                      }}
                      onMouseLeave={() => {
                        if (editPins) return;
                        setHoveredStationId((prev) =>
                          prev === station.id ? null : prev
                        );
                      }}
                      className={`pointer-events-auto absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 transition-transform duration-150 ${
                        editPins
                          ? 'cursor-grab active:cursor-grabbing'
                          : 'cursor-pointer'
                      } ${isHovered || isSelected ? 'z-20 scale-110' : 'z-10'}`}
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-black tabular-nums shadow-xl transition-shadow ${tone.pin} ${
                          isSelected
                            ? 'ring-4 ring-amber-400 shadow-amber-500/40'
                            : isHovered
                              ? 'shadow-2xl'
                              : ''
                        }`}
                      >
                        {pct}%
                      </span>
                      <span className="whitespace-nowrap rounded-md bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm backdrop-blur-[2px]">
                        {station.nome}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Station Detail Card (click on bolinha) */}
          {selectedItem && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {selectedItem.station.nome}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-black ${
                        getTone(selectedItem.pct).badge
                      }`}
                    >
                      {selectedItem.pct}%
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {selectedItem.count} de {totalStaff} colaboradores em nível
                    3 (Confiança)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStationId(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  aria-label="Fechar detalhe"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3">
                {selectedItem.level3Members.length === 0 ? (
                  <span className="text-xs italic text-slate-400 dark:text-slate-500">
                    Sem colaboradores em nível 3 (Confiança)
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedItem.level3Members.map((m) => (
                      <span
                        key={m.id}
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          getTone(selectedItem.pct).badge
                        }`}
                      >
                        {m.nome}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                50%+ Confiança
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                25%–49% Confiança
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
                &lt; 25% Confiança
              </span>
            </div>
            <span>
              {editPins
                ? 'Clica no mapa para colocar ou arrasta as bolinhas'
                : 'Passa o rato ou clica numa bolinha para ver a equipa'}
            </span>
          </div>

          {/* Hover Popup for Bolinha */}
          {hoveredItem && (
            <div
              style={getPopupStyle()}
              className="animate-panel-in pointer-events-none fixed z-30 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-xl shadow-slate-900/15 backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  {hoveredItem.station.nome}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                    getTone(hoveredItem.pct).badge
                  }`}
                >
                  {hoveredItem.pct}%
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {hoveredItem.count} de {totalStaff} colaboradores em Confiança
              </div>
              {hoveredItem.level3Members.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {hoveredItem.level3Members.slice(0, 8).map((m) => (
                    <span
                      key={m.id}
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {m.nome}
                    </span>
                  ))}
                  {hoveredItem.level3Members.length > 8 && (
                    <span className="text-[10px] font-semibold text-slate-400">
                      +{hoveredItem.level3Members.length - 8}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* CARDS VIEW */}
      {viewMode === 'cards' &&
        (stationStats.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            Nenhum posto configurado nas Formações.
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {stationStats.map(({ station, level3Members, count, pct }) => {
              const tone = getTone(pct);
              const radius = 23;
              const circumference = 2 * Math.PI * radius;
              const dashOffset =
                circumference - (Math.max(0, Math.min(100, pct)) / 100) * circumference;

              return (
                <div
                  key={station.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900/95 dark:hover:border-slate-700"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                          {station.nome}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <strong className="font-mono-num text-slate-700 dark:text-slate-200">
                            {count}
                          </strong>{' '}
                          de {totalStaff} em Confiança
                        </p>
                      </div>

                      {/* Circular SVG percentage ring */}
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                        <svg
                          viewBox="0 0 56 56"
                          className="h-14 w-14 -rotate-90"
                          aria-hidden="true"
                        >
                          <circle
                            cx="28"
                            cy="28"
                            r={radius}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4.5"
                            className="text-slate-100 dark:text-slate-800"
                          />
                          <circle
                            cx="28"
                            cy="28"
                            r={radius}
                            fill="none"
                            stroke={tone.stroke}
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashOffset}
                            className="transition-all duration-500 ease-out"
                          />
                        </svg>
                        <span
                          className={`font-mono-num absolute text-xs font-extrabold ${tone.text}`}
                        >
                          {pct}%
                        </span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ease-out ${tone.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Members at Level 3 */}
                  <div className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {level3Members.length === 0 ? (
                      <span className="text-[11px] italic text-slate-400 dark:text-slate-500">
                        Sem colaboradores em nível 3 (Confiança)
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {level3Members.map((m) => (
                          <span
                            key={m.id}
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone.badge}`}
                          >
                            {m.nome}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
    </div>
  );
};

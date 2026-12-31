import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { PlantaModuleState, PlantaPoint } from '../../types';
import {
  DEFAULT_PLANTA_IMAGE,
  getPolygonCentroid,
} from '../../data/plantaSeedData';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { getPlantaSignedUrl } from '../../storage/plantaStorage';

export type HourlyZoneSeverity = 'red' | 'amber' | 'green' | 'idle';

export interface HourlyZoneStatus {
  severity: HourlyZoneSeverity;
  overdueCount: number;
  pendingCount: number;
  doneCount: number;
  totalCount: number;
}

interface HourlyPlantaCanvasProps {
  plantaState: PlantaModuleState;
  zoneStatusById: Record<string, HourlyZoneStatus>;
  selectedZoneId: string | null;
  highlightedZoneId: string | null;
  onSelectZone: (zoneId: string | null) => void;
}

const ZONE_STYLE: Record<
  HourlyZoneSeverity,
  { stroke: string; fill: string; pin: string; glow: string }
> = {
  red: {
    stroke: '#f43f5e',
    fill: 'rgba(244, 63, 94, 0.28)',
    pin: 'bg-rose-600 text-white ring-2 ring-white dark:ring-slate-900',
    glow: 'drop-shadow(0 0 8px rgba(244, 63, 94, 0.9))',
  },
  amber: {
    stroke: '#f59e0b',
    fill: 'rgba(245, 158, 11, 0.26)',
    pin: 'bg-amber-500 text-slate-950 ring-2 ring-white dark:ring-slate-900',
    glow: 'drop-shadow(0 0 8px rgba(245, 158, 11, 0.85))',
  },
  green: {
    stroke: '#10b981',
    fill: 'rgba(16, 185, 129, 0.22)',
    pin: 'bg-emerald-600 text-white ring-2 ring-white dark:ring-slate-900',
    glow: 'drop-shadow(0 0 6px rgba(16, 185, 129, 0.8))',
  },
  idle: {
    stroke: '#94a3b8',
    fill: 'rgba(148, 163, 184, 0.14)',
    pin: 'bg-slate-700/85 text-slate-200 ring-1 ring-white/70',
    glow: 'drop-shadow(0 0 4px rgba(148, 163, 184, 0.5))',
  },
};

function pointsToSvg(points: PlantaPoint[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}

export const HourlyPlantaCanvas: React.FC<HourlyPlantaCanvasProps> = ({
  plantaState,
  zoneStatusById,
  selectedZoneId,
  highlightedZoneId,
  onSelectZone,
}) => {
  const [resolvedStorageUrl, setResolvedStorageUrl] = useState<string | null>(
    null
  );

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

  const imageSrc =
    resolvedStorageUrl || plantaState.imageDataUrl || DEFAULT_PLANTA_IMAGE;

  const focusedZoneId = highlightedZoneId || selectedZoneId;
  const focusedZone = focusedZoneId
    ? plantaState.zones.find((z) => z.id === focusedZoneId) || null
    : null;

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-950 p-1.5 shadow-md dark:border-slate-800">
      <div
        className="relative inline-flex max-h-full max-w-full items-center justify-center select-none"
        onClick={() => onSelectZone(null)}
      >
        <img
          src={imageSrc}
          alt="Planta da loja — Checklist por Hora"
          draggable={false}
          className="block max-h-[44vh] max-w-full rounded-lg object-contain select-none md:max-h-[calc(100dvh-190px)]"
        />

        {/* SVG Polygon Overlay */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <mask id="hourly-planta-dim-mask">
              <rect x="0" y="0" width="100" height="100" fill="white" />
              {focusedZone && (
                <polygon
                  points={pointsToSvg(focusedZone.points)}
                  fill="black"
                />
              )}
            </mask>
          </defs>

          {focusedZone && (
            <rect
              x="0"
              y="0"
              width="100"
              height="100"
              fill="rgba(2, 6, 23, 0.48)"
              mask="url(#hourly-planta-dim-mask)"
              className="pointer-events-none transition-opacity duration-150"
            />
          )}

          {plantaState.zones.map((zone) => {
            const st = zoneStatusById[zone.id] || {
              severity: 'idle' as HourlyZoneSeverity,
              overdueCount: 0,
              pendingCount: 0,
              doneCount: 0,
              totalCount: 0,
            };
            const style = ZONE_STYLE[st.severity];
            const isActive =
              selectedZoneId === zone.id || highlightedZoneId === zone.id;

            return (
              <polygon
                key={zone.id}
                points={pointsToSvg(zone.points)}
                fill={
                  isActive
                    ? style.fill
                    : st.severity === 'red'
                      ? 'rgba(244, 63, 94, 0.14)'
                      : st.severity === 'amber'
                        ? 'rgba(245, 158, 11, 0.10)'
                        : 'transparent'
                }
                stroke={style.stroke}
                strokeWidth={isActive ? 3.2 : st.severity === 'idle' ? 1 : 2}
                strokeOpacity={
                  isActive ? 1 : st.severity === 'idle' ? 0.35 : 0.8
                }
                vectorEffect="non-scaling-stroke"
                style={isActive ? { filter: style.glow } : undefined}
                className="cursor-pointer transition-all duration-150"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectZone(selectedZoneId === zone.id ? null : zone.id);
                }}
              />
            );
          })}
        </svg>

        {/* Touch-Friendly Centroid Badges */}
        <div className="pointer-events-none absolute inset-0">
          {plantaState.zones.map((zone) => {
            const st = zoneStatusById[zone.id] || {
              severity: 'idle' as HourlyZoneSeverity,
              overdueCount: 0,
              pendingCount: 0,
              doneCount: 0,
              totalCount: 0,
            };
            const style = ZONE_STYLE[st.severity];
            const centroid = getPolygonCentroid(zone.points);
            const isSelected = selectedZoneId === zone.id;
            const isHighlighted = highlightedZoneId === zone.id;
            const isPulsing = st.severity === 'red';

            const badgeLabel =
              st.severity === 'red'
                ? `${st.overdueCount}!`
                : st.severity === 'amber'
                  ? `${st.pendingCount}`
                  : st.severity === 'green'
                    ? 'ok'
                    : '·';

            return (
              <button
                key={`hpin-${zone.id}`}
                type="button"
                style={{ left: `${centroid.x}%`, top: `${centroid.y}%` }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectZone(isSelected ? null : zone.id);
                }}
                aria-label={`Filtrar zona ${zone.nome}`}
                className={`pointer-events-auto absolute flex min-h-[48px] min-w-[48px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 transition-transform duration-150 focus:outline-none ${
                  isSelected || isHighlighted ? 'z-20 scale-115' : 'z-10'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  {isPulsing && (
                    <span className="absolute inline-flex h-8 w-8 animate-ping rounded-full bg-rose-500/75" />
                  )}
                  <span
                    className={`relative flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-xs font-black shadow-lg ${style.pin} ${
                      isSelected || isHighlighted
                        ? 'ring-4 ring-amber-300 dark:ring-amber-400'
                        : ''
                    }`}
                  >
                    {badgeLabel === 'ok' ? (
                      <Check className="h-4 w-4 stroke-[3]" />
                    ) : (
                      badgeLabel
                    )}
                  </span>
                </div>
                <span
                  className={`whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-extrabold shadow-sm backdrop-blur-xs ${
                    isSelected || isHighlighted
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-950/80 text-white'
                  }`}
                >
                  {zone.nome}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

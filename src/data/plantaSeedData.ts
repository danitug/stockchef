import {
  PlantaModuleState,
  PlantaPoint,
  PlantaZone,
} from '../types';

export const DEFAULT_PLANTA_IMAGE = './planta-loja.jpg';

export function createDefaultPlantaZones(): PlantaZone[] {
  return [
    {
      id: 'planta-frente',
      nome: 'Frente / Quiosques',
      points: [
        { x: 3, y: 43 },
        { x: 28, y: 43 },
        { x: 28, y: 98 },
        { x: 3, y: 98 },
      ],
      lvZona: 'Sala / WC',
      formacaoPostos: ['st-caixa-drive'],
    },
    {
      id: 'planta-camara-positiva',
      nome: 'Câmara Positiva',
      points: [
        { x: 61, y: 2 },
        { x: 77, y: 2 },
        { x: 77, y: 42 },
        { x: 43, y: 42 },
      ],
      lvZona: 'Câmaras',
      stockChefCategorias: ['recipientes'],
    },
    {
      id: 'planta-linha-cozinha',
      nome: 'Linha Cozinha',
      points: [
        { x: 29, y: 44 },
        { x: 76, y: 44 },
        { x: 76, y: 66 },
        { x: 29, y: 66 },
      ],
      lvZona: 'Cozinha',
      formacaoPostos: ['st-iniciador', 'st-montador'],
    },
    {
      id: 'planta-grelhas',
      nome: 'Grelhas / Fritadeiras / Batatas',
      points: [
        { x: 30, y: 67 },
        { x: 76, y: 67 },
        { x: 76, y: 78 },
        { x: 30, y: 78 },
      ],
      lvZona: 'Cozinha',
      formacaoPostos: ['st-grelhador', 'st-fritadeiras', 'st-batatas'],
      stockChefCategorias: ['congelados'],
    },
    {
      id: 'planta-camara-negativa',
      nome: 'Câmara Negativa',
      points: [
        { x: 31, y: 78 },
        { x: 51, y: 78 },
        { x: 51, y: 98 },
        { x: 31, y: 98 },
      ],
      lvZona: 'Câmaras',
      stockChefCategorias: ['congelados'],
    },
    {
      id: 'planta-copa',
      nome: 'Copa',
      points: [
        { x: 52, y: 78 },
        { x: 77, y: 78 },
        { x: 77, y: 98 },
        { x: 52, y: 98 },
      ],
      lvZona: 'Copa / Lixos',
    },
    {
      id: 'planta-stock',
      nome: 'Stock Interior',
      points: [
        { x: 78, y: 2 },
        { x: 99, y: 2 },
        { x: 99, y: 98 },
        { x: 78, y: 98 },
      ],
      lvZona: 'Stock / Embalagens',
      stockChefCategorias: ['recipientes', 'pistolas'],
    },
  ];
}

export function createInitialPlantaState(): PlantaModuleState {
  return {
    imageDataUrl: null,
    zones: createDefaultPlantaZones(),
  };
}

export function getPolygonCentroid(points: PlantaPoint[]): PlantaPoint {
  if (!points || points.length === 0) return { x: 50, y: 50 };
  if (points.length < 3) {
    const sx = points.reduce((acc, p) => acc + p.x, 0);
    const sy = points.reduce((acc, p) => acc + p.y, 0);
    return { x: sx / points.length, y: sy / points.length };
  }

  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];
    const cross = p1.x * p2.y - p2.x * p1.y;
    area2 += cross;
    cx += (p1.x + p2.x) * cross;
    cy += (p1.y + p2.y) * cross;
  }

  if (Math.abs(area2) < 1e-6) {
    const sx = points.reduce((acc, p) => acc + p.x, 0);
    const sy = points.reduce((acc, p) => acc + p.y, 0);
    return { x: sx / points.length, y: sy / points.length };
  }

  return {
    x: cx / (3 * area2),
    y: cy / (3 * area2),
  };
}

export function clampCoord(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v * 10) / 10));
}

export async function compressPlantaImage(file: File): Promise<string> {
  const maxDim = 1800;
  const quality = 0.82;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) {
      throw new Error('Dimensões da imagem inválidas.');
    }

    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D indisponível para comprimir a imagem.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

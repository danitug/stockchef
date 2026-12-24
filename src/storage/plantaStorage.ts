import { compressPlantaImage } from '../data/plantaSeedData';
import {
  isSupabaseConfigured,
  supabase,
  supabaseLojaKey,
} from '../lib/supabaseClient';

export const PLANTA_STORAGE_BUCKET = 'planta-assets';
const SIGNED_URL_EXPIRES_SEC = 3600;

export async function uploadPlantaImage(
  file: File
): Promise<{ storagePath: string; signedUrl: string }> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase Storage não está configurado.');
  }

  const dataUrl = await compressPlantaImage(file);
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const contentType = blob.type || 'image/webp';
  const ext = contentType.includes('webp') ? 'webp' : 'jpg';
  const storagePath = `${supabaseLojaKey}/planta.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(PLANTA_STORAGE_BUCKET)
    .upload(storagePath, blob, {
      upsert: true,
      contentType,
      cacheControl: '60',
    });

  if (uploadError) {
    throw new Error(`Erro ao enviar imagem: ${uploadError.message}`);
  }

  const signedUrl = await getPlantaSignedUrl(storagePath);
  if (!signedUrl) {
    throw new Error('Imagem enviada, mas não foi possível gerar o link.');
  }

  const sep = signedUrl.includes('?') ? '&' : '?';
  return {
    storagePath,
    signedUrl: `${signedUrl}${sep}v=${Date.now()}`,
  };
}

export async function getPlantaSignedUrl(
  storagePath: string
): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase || !storagePath.trim()) {
    return null;
  }

  const { data, error } = await supabase.storage
    .from(PLANTA_STORAGE_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_EXPIRES_SEC);

  if (error || !data?.signedUrl) {
    return null;
  }

  return data.signedUrl;
}

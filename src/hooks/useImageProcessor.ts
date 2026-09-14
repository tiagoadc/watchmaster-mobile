import { useState } from 'react';
import { supabase } from '../integrations/supabase/client';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

async function dataUrlToArrayBuffer(dataUrl: string): Promise<ArrayBuffer> {
  const response = await fetch(dataUrl);
  return response.arrayBuffer();
}

export function useImageProcessor() {
  const [isProcessing, setIsProcessing] = useState(false);

  const processImage = async (
    imageUri: string,
    mimeType = 'image/jpeg',
  ): Promise<string | null> => {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      return null;
    }

    setIsProcessing(true);

    try {
      const ext = mimeType.split('/')[1] ?? 'jpg';
      const formData = new FormData();
      formData.append('image', {
        uri: imageUri,
        name: `photo.${ext}`,
        type: mimeType,
      } as unknown as Blob);

      const response = await fetch(`${SUPABASE_URL}/functions/v1/remove-background`, {
        method: 'POST',
        body: formData,
        headers: {
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      });

      const result = await response.json();

      if (!result.success || !result.image) {
        return null;
      }

      const dataUrl = String(result.image);
      const arrayBuffer = await dataUrlToArrayBuffer(dataUrl);

      const fileName = `processed_${Date.now()}.png`;
      const { error: uploadError } = await supabase.storage
        .from('watch-images')
        .upload(fileName, arrayBuffer, { contentType: 'image/png' });

      if (uploadError) {
        return null;
      }

      const { data: publicUrlData } = supabase.storage
        .from('watch-images')
        .getPublicUrl(fileName);

      return publicUrlData.publicUrl;
    } catch {
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  return { processImage, isProcessing };
}

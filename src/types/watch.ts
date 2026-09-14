export interface Watch {
  id: string;
  brand: string;
  model: string;
  year: number | null;
  value_cents?: number | null;
  notes: string | null;
  image_url: string | null;
  user_id: string;
  created_at: string;
  updated_at?: string;
  background_id: string | null;
  use_ai_studio: boolean | null;
  price_is_public?: boolean | null;
}

export interface WatchFormData {
  brand: string;
  model: string;
  year: number | null;
  value_cents: number | null;
  notes: string;
  imageUri: string | null;
  existingImageUrl?: string;
  imageMimeType?: string;
  processedImageUrl?: string;
  selectedBackgroundId?: string;
  useAiStudio?: boolean;
  price_is_public?: boolean;
}

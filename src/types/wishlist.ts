export type WishlistModerationStatus = 'pending' | 'approved' | 'rejected';

export interface WishlistItem {
  id: string;
  brand: string;
  model: string;
  reference?: string | null;
  image_url: string;
  user_id: string;
  created_at: string;
  submission_id?: string | null;
  submission_status?: WishlistModerationStatus | null;
  rejection_reason?: string | null;
  /** ID do relógio de origem (ex.: coleção de um amigo). */
  source_watch_id?: string | null;
  /** Identificador local usado apenas na migração inicial para Supabase. */
  legacy_local_id?: string | null;
  updated_at?: string;
}

export interface WishlistFormData {
  brand: string;
  model: string;
  reference?: string | null;
  imageUri: string;
  imageMimeType?: string;
  needsModeration: boolean;
}

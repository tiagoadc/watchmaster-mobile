import { useQuery } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';

export type BannerPosition =
  | 'desktop_sidebar'
  | 'mobile_top'
  | 'mobile_footer'
  | 'in_grid';

export type Banner = {
  id: string;
  title: string | null;
  image_url: string;
  target_url: string | null;
  position: BannerPosition;
  is_active: boolean;
  created_at: string;
};

async function fetchActiveBanners(position?: BannerPosition): Promise<Banner[]> {
  let query = supabase
    .from('banners' as never)
    .select('id,title,image_url,target_url,position,is_active,created_at')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (position) {
    query = query.eq('position', position);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Banner[];
}

export function useBanners(position?: BannerPosition) {
  return useQuery({
    queryKey: ['banners', { position: position ?? 'all' }],
    queryFn: () => fetchActiveBanners(position),
    staleTime: 60_000,
  });
}

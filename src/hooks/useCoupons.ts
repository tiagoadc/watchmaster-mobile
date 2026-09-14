import { useQuery } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import type { Coupon } from '../types/coupon';

export function useCoupons() {
  const { user } = useAuth();

  const couponsQuery = useQuery({
    queryKey: ['coupons'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coupons' as never)
        .select('*')
        .order('partner_name', { ascending: true });

      if (error) throw error;
      return (data ?? []) as Coupon[];
    },
  });

  const trackCopy = async (couponId: string) => {
    if (!user?.id) return;
    await supabase.from('coupon_clicks' as never).insert({
      coupon_id: couponId,
      user_id: user.id,
    } as never);
  };

  return {
    coupons: couponsQuery.data ?? [],
    isLoading: couponsQuery.isLoading,
    trackCopy,
  };
}

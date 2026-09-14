import { useQuery } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import type { AppEvent } from '../types/event';

export function useUpcomingEvent() {
  return useQuery({
    queryKey: ['upcoming-event'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events' as never)
        .select('id, title, date, location, description')
        .gte('date', new Date().toISOString())
        .order('date', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return (data ?? null) as AppEvent | null;
    },
  });
}

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import type { AppEvent, EventRegistrationForm } from '../types/event';
import { useSubscription } from './useSubscription';

export function useEvents() {
  const { user } = useAuth();
  const { requirePremium } = useSubscription();
  const queryClient = useQueryClient();

  const eventsQuery = useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events' as never)
        .select('*')
        .gte('date', new Date().toISOString())
        .order('date', { ascending: true });

      if (error) throw error;
      return (data ?? []) as AppEvent[];
    },
  });

  const registrationsQuery = useQuery({
    queryKey: ['event-registrations', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_registrations' as never)
        .select('event_id')
        .eq('user_id', user!.id);

      if (error) throw error;
      return (data ?? []) as { event_id: string }[];
    },
  });

  const registeredEventIds = useMemo(
    () => new Set((registrationsQuery.data ?? []).map((r) => r.event_id)),
    [registrationsQuery.data],
  );

  const registerMutation = useMutation({
    mutationFn: async ({
      eventId,
      form,
    }: {
      eventId: string;
      form: EventRegistrationForm;
    }) => {
      if (!user?.id) throw new Error('Usuário não autenticado');
      if (!requirePremium('se inscrever em eventos')) {
        throw new Error('PREMIUM_REQUIRED');
      }

      const { error } = await supabase
        .from('event_registrations' as never)
        .insert({
          event_id: eventId,
          user_id: user.id,
          name: form.name,
          email: form.email,
          cpf: form.cpf,
          phone: form.phone,
        } as never);

      if (error) {
        if (error.code === '23505') {
          throw new Error('ALREADY_REGISTERED');
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['event-registrations', user?.id],
      });
    },
  });

  return {
    events: eventsQuery.data ?? [],
    isLoading: eventsQuery.isLoading,
    registeredEventIds,
    registerForEvent: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    refetchRegistrations: registrationsQuery.refetch,
  };
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../integrations/supabase/client';
import type { Watch, WatchFormData } from '../types/watch';
import { useSubscription } from './useSubscription';

async function uploadWatchImage(
  imageUri: string,
  userId: string,
  mimeType = 'image/jpeg',
) {
  const response = await fetch(imageUri);
  const arrayBuffer = await response.arrayBuffer();
  const ext = mimeType.split('/')[1] ?? 'jpg';
  const path = `${userId}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('watch-images')
    .upload(path, arrayBuffer, { contentType: mimeType, upsert: false });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('watch-images').getPublicUrl(path);
  return data.publicUrl;
}

export function useWatches() {
  const { user, isAuthenticated } = useAuth();
  const { requirePremium } = useSubscription();
  const queryClient = useQueryClient();

  const watchesQuery = useQuery({
    queryKey: ['watches', user?.id],
    enabled: isAuthenticated && !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('watches')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data ?? []) as Watch[];
    },
  });

  const addMutation = useMutation({
    mutationFn: async (form: WatchFormData) => {
      if (!user) throw new Error('Usuário não autenticado');
      if (!requirePremium('adicionar relógios')) throw new Error('PREMIUM_REQUIRED');

      const current = watchesQuery.data ?? [];
      if (current.length >= 100) {
        throw new Error(
          'Limite atingido: você só pode adicionar até 100 peças na coleção.',
        );
      }

      if (!form.imageUri) {
        throw new Error('Envie uma imagem do relógio para cadastrar a peça.');
      }

      let imageUrl: string;

      if (form.useAiStudio && form.processedImageUrl) {
        imageUrl = form.processedImageUrl;
      } else {
        imageUrl = await uploadWatchImage(
          form.imageUri,
          user.id,
          form.imageMimeType,
        );
      }

      const { data, error } = await supabase
        .from('watches')
        .insert({
          user_id: user.id,
          brand: form.brand,
          model: form.model,
          year: form.year,
          value_cents: form.value_cents,
          price_is_public: form.price_is_public ?? true,
          notes: form.notes || null,
          image_url: imageUrl,
          use_ai_studio: form.useAiStudio ?? false,
          background_id: form.useAiStudio ? form.selectedBackgroundId ?? 'transparent' : null,
        } as never)
        .select('*')
        .single();

      if (error) throw error;
      return data as Watch;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watches', user?.id] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!user) throw new Error('Usuário não autenticado');

      const { error } = await supabase
        .from('watches')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watches', user?.id] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, form }: { id: string; form: WatchFormData }) => {
      if (!user) throw new Error('Usuário não autenticado');
      if (!requirePremium('editar relógios')) throw new Error('PREMIUM_REQUIRED');

      let imageUrl = form.existingImageUrl ?? form.imageUri;
      const hasNewLocalImage =
        !!form.imageUri &&
        form.imageUri !== form.existingImageUrl &&
        !/^https?:\/\//i.test(form.imageUri);

      if (form.useAiStudio && form.processedImageUrl) {
        imageUrl = form.processedImageUrl;
      } else if (hasNewLocalImage && form.imageUri) {
        imageUrl = await uploadWatchImage(
          form.imageUri,
          user.id,
          form.imageMimeType,
        );
      }
      if (!imageUrl) throw new Error('A imagem do relógio é obrigatória.');

      const { data, error } = await supabase
        .from('watches')
        .update({
          brand: form.brand,
          model: form.model,
          year: form.year,
          value_cents: form.value_cents,
          price_is_public: form.price_is_public ?? true,
          notes: form.notes || null,
          image_url: imageUrl,
          use_ai_studio: form.useAiStudio ?? false,
          background_id: form.useAiStudio
            ? form.selectedBackgroundId ?? 'transparent'
            : null,
        } as never)
        .eq('id', id)
        .eq('user_id', user.id)
        .select('*')
        .single();
      if (error) throw error;
      return data as Watch;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watches', user?.id] });
    },
  });

  return {
    watches: watchesQuery.data ?? [],
    isLoading: watchesQuery.isLoading,
    isError: watchesQuery.isError,
    addWatch: addMutation.mutateAsync,
    updateWatch: updateMutation.mutateAsync,
    deleteWatch: deleteMutation.mutateAsync,
    isAdding: addMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    refetch: watchesQuery.refetch,
  };
}

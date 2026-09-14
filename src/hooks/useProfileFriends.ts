import { useQuery } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';

const SCHEMA_CACHE_MISSING_COLUMN = 'PGRST204';
const POSTGRES_UNDEFINED_COLUMN = '42703';
const isMissingColumnError = (code: string) =>
  code === SCHEMA_CACHE_MISSING_COLUMN || code === POSTGRES_UNDEFINED_COLUMN;

export type ProfileFriend = {
  id: string;
  nickname?: string | null;
  username?: string | null;
  avatar_url?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
};

export function useProfileFriends() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['profile-friends', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: friendships, error } = await supabase
        .from('friendships' as never)
        .select('*')
        .or(`user1_id.eq.${user?.id},user2_id.eq.${user?.id}`);
      if (error) throw error;

      const friendIds = (friendships ?? []).map(
        (f: { user1_id: string; user2_id: string }) =>
          f.user1_id === user?.id ? f.user2_id : f.user1_id,
      );
      if (!friendIds.length) return [] as ProfileFriend[];

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles' as never)
        .select('id, nickname, username, avatar_url, gender')
        .in('id', friendIds);

      if (profilesError) {
        const code = 'code' in profilesError ? String(profilesError.code) : '';
        if (isMissingColumnError(code)) {
          const fallback = await supabase
            .from('profiles' as never)
            .select('id, nickname, username, avatar_url')
            .in('id', friendIds);
          if (fallback.error) throw fallback.error;
          return (fallback.data ?? []) as ProfileFriend[];
        }
        throw profilesError;
      }

      return (profilesData ?? []) as ProfileFriend[];
    },
  });
}

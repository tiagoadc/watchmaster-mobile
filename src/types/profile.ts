export type PublicProfile = {
  id: string;
  email?: string | null;
  nickname?: string | null;
  username?: string | null;
  name?: string | null;
  avatar_url?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  is_public?: boolean | null;
};

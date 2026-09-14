export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '14.1';
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      watches: {
        Row: {
          background_id: string | null;
          brand: string;
          created_at: string;
          id: string;
          image_url: string | null;
          model: string;
          notes: string | null;
          updated_at: string;
          use_ai_studio: boolean | null;
          user_id: string;
          year: number | null;
        };
        Insert: {
          background_id?: string | null;
          brand: string;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          model: string;
          notes?: string | null;
          updated_at?: string;
          use_ai_studio?: boolean | null;
          user_id: string;
          year?: number | null;
        };
        Update: {
          background_id?: string | null;
          brand?: string;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          model?: string;
          notes?: string | null;
          updated_at?: string;
          use_ai_studio?: boolean | null;
          user_id?: string;
          year?: number | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

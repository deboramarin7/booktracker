export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      active_rereads: {
        Row: {
          book_id: string
          created_at: string
          id: string
          pages_read: number
          started_at: string
          user_id: string
        }
        Insert: {
          book_id: string
          created_at?: string
          id?: string
          pages_read?: number
          started_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          id?: string
          pages_read?: number
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      book_of_year_selections: {
        Row: {
          finalists: Json
          id: string
          monthly_picks: Json
          semifinalists: Json
          updated_at: string
          user_id: string
          winner_id: string | null
          year: number
        }
        Insert: {
          finalists?: Json
          id?: string
          monthly_picks?: Json
          semifinalists?: Json
          updated_at?: string
          user_id: string
          winner_id?: string | null
          year: number
        }
        Update: {
          finalists?: Json
          id?: string
          monthly_picks?: Json
          semifinalists?: Json
          updated_at?: string
          user_id?: string
          winner_id?: string | null
          year?: number
        }
        Relationships: []
      }
      book_rereads: {
        Row: {
          book_id: string
          created_at: string
          finished_at: string
          id: string
          notes: string | null
          pages_read: number
          rating: number
          started_at: string | null
          user_id: string
        }
        Insert: {
          book_id: string
          created_at?: string
          finished_at?: string
          id?: string
          notes?: string | null
          pages_read?: number
          rating?: number
          started_at?: string | null
          user_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          finished_at?: string
          id?: string
          notes?: string | null
          pages_read?: number
          rating?: number
          started_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      books: {
        Row: {
          added_at: string | null
          author: string
          cover_url: string | null
          end_date: string | null
          format: string | null
          genre: string | null
          has_saga: boolean | null
          id: string
          notes: string | null
          pages_read: number | null
          price: string | null
          rating: number | null
          saga: string | null
          saga_order: string | null
          source: string | null
          start_date: string | null
          status: string | null
          synopsis: string | null
          tags: string[] | null
          title: string
          total_pages: number | null
          user_id: string | null
        }
        Insert: {
          added_at?: string | null
          author: string
          cover_url?: string | null
          end_date?: string | null
          format?: string | null
          genre?: string | null
          has_saga?: boolean | null
          id?: string
          notes?: string | null
          pages_read?: number | null
          price?: string | null
          rating?: number | null
          saga?: string | null
          saga_order?: string | null
          source?: string | null
          start_date?: string | null
          status?: string | null
          synopsis?: string | null
          tags?: string[] | null
          title: string
          total_pages?: number | null
          user_id?: string | null
        }
        Update: {
          added_at?: string | null
          author?: string
          cover_url?: string | null
          end_date?: string | null
          format?: string | null
          genre?: string | null
          has_saga?: boolean | null
          id?: string
          notes?: string | null
          pages_read?: number | null
          price?: string | null
          rating?: number | null
          saga?: string | null
          saga_order?: string | null
          source?: string | null
          start_date?: string | null
          status?: string | null
          synopsis?: string | null
          tags?: string[] | null
          title?: string
          total_pages?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      collection_books: {
        Row: {
          added_at: string
          book_id: string
          collection_id: string
        }
        Insert: {
          added_at?: string
          book_id: string
          collection_id: string
        }
        Update: {
          added_at?: string
          book_id?: string
          collection_id?: string
        }
        Relationships: []
      }
      collections: {
        Row: {
          color: string
          created_at: string
          description: string
          emoji: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          description?: string
          emoji?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string
          emoji?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      custom_achievements: {
        Row: {
          created_at: string
          emoji: string
          id: string
          rule_type: string
          rule_value: string
          target: number
          title: string
          user_id: string
          year: number
        }
        Insert: {
          created_at?: string
          emoji?: string
          id?: string
          rule_type: string
          rule_value?: string
          target: number
          title: string
          user_id?: string
          year: number
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          rule_type?: string
          rule_value?: string
          target?: number
          title?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      monthly_goals: {
        Row: {
          goal: number | null
          id: string
          month: string | null
          user_id: string
        }
        Insert: {
          goal?: number | null
          id?: string
          month?: string | null
          user_id: string
        }
        Update: {
          goal?: number | null
          id?: string
          month?: string | null
          user_id?: string
        }
        Relationships: []
      }
      reading_goals: {
        Row: {
          goal: number | null
          id: string
          user_id: string
          year: number | null
        }
        Insert: {
          goal?: number | null
          id?: string
          user_id?: string
          year?: number | null
        }
        Update: {
          goal?: number | null
          id?: string
          user_id?: string
          year?: number | null
        }
        Relationships: []
      }
      reading_habits: {
        Row: {
          date: string | null
          id: string | null
          user_id: string | null
        }
        Insert: {
          date?: string | null
          id?: string | null
          user_id?: string | null
        }
        Update: {
          date?: string | null
          id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      shelf_orders: {
        Row: {
          book_ids: string[]
          updated_at: string
          user_id: string
          view: string
        }
        Insert: {
          book_ids?: string[]
          updated_at?: string
          user_id?: string
          view: string
        }
        Update: {
          book_ids?: string[]
          updated_at?: string
          user_id?: string
          view?: string
        }
        Relationships: []
      }
      wishlist: {
        Row: {
          added_at: string | null
          author: string
          cover_url: string | null
          genre: string | null
          has_saga: boolean | null
          id: string
          notes: string
          priority: number | null
          saga: string | null
          saga_order: string | null
          status: string | null
          synopsis: string | null
          title: string
          total_pages: number | null
          user_id: string | null
        }
        Insert: {
          added_at?: string | null
          author: string
          cover_url?: string | null
          genre?: string | null
          has_saga?: boolean | null
          id?: string
          notes?: string
          priority?: number | null
          saga?: string | null
          saga_order?: string | null
          status?: string | null
          synopsis?: string | null
          title: string
          total_pages?: number | null
          user_id?: string | null
        }
        Update: {
          added_at?: string | null
          author?: string
          cover_url?: string | null
          genre?: string | null
          has_saga?: boolean | null
          id?: string
          notes?: string
          priority?: number | null
          saga?: string | null
          saga_order?: string | null
          status?: string | null
          synopsis?: string | null
          title?: string
          total_pages?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

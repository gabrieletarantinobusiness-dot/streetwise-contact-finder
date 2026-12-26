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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_approvals: {
        Row: {
          action_type: string
          body: string
          created_at: string
          decided_at: string | null
          discord_message_id: string | null
          error: string | null
          id: string
          lead_id: string
          lead_name: string
          preview_url: string
          recipient: string
          status: string
          subject: string
          telegram_message_id: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_type?: string
          body: string
          created_at?: string
          decided_at?: string | null
          discord_message_id?: string | null
          error?: string | null
          id?: string
          lead_id: string
          lead_name: string
          preview_url: string
          recipient: string
          status?: string
          subject: string
          telegram_message_id?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          action_type?: string
          body?: string
          created_at?: string
          decided_at?: string | null
          discord_message_id?: string | null
          error?: string | null
          id?: string
          lead_id?: string
          lead_name?: string
          preview_url?: string
          recipient?: string
          status?: string
          subject?: string
          telegram_message_id?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      apify_runs: {
        Row: {
          cache_key: string
          created_at: string
          dataset_id: string
          run_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          dataset_id: string
          run_id: string
          user_id: string
        }
        Update: {
          cache_key?: string
          created_at?: string
          dataset_id?: string
          run_id?: string
          user_id?: string
        }
        Relationships: []
      }
      crm_leads: {
        Row: {
          data: NonNullable<Json>
          lead_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          lead_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: NonNullable<Json>
          lead_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      discord_links: {
        Row: {
          approver_id: string
          channel_id: string
          channel_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approver_id: string
          channel_id: string
          channel_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approver_id?: string
          channel_id?: string
          channel_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_lookup_usage: {
        Row: {
          day: string
          used: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          used?: number
          user_id: string
        }
        Update: {
          day?: string
          used?: number
          user_id?: string
        }
        Relationships: []
      }
      email_sends: {
        Row: {
          id: string
          lead_id: string
          recipient: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          lead_id: string
          recipient: string
          sent_at?: string
          user_id: string
        }
        Update: {
          id?: string
          lead_id?: string
          recipient?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      outreach_email_access: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      preview_links: {
        Row: {
          access_token: string
          data: string
          first_viewed_at: string | null
          id: string
          last_viewed_at: string | null
          lead_id: string
          updated_at: string
          user_id: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          data: string
          first_viewed_at?: string | null
          id: string
          last_viewed_at?: string | null
          lead_id: string
          updated_at?: string
          user_id: string
          views_count?: number
        }
        Update: {
          access_token?: string
          data?: string
          first_viewed_at?: string | null
          id?: string
          last_viewed_at?: string | null
          lead_id?: string
          updated_at?: string
          user_id?: string
          views_count?: number
        }
        Relationships: []
      }
      preview_visits: {
        Row: {
          preview_link_id: string
          viewed_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          preview_link_id: string
          viewed_at?: string
          visit_id: string
        }
        Update: {
          preview_link_id?: string
          viewed_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "preview_visits_preview_link_id_fkey"
            columns: ["preview_link_id"]
            isOneToOne: false
            referencedRelation: "preview_links"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_links: {
        Row: {
          chat_id: number | null
          code_expires_at: string | null
          link_code: string | null
          rewrite_approval_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id?: number | null
          code_expires_at?: string | null
          link_code?: string | null
          rewrite_approval_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          chat_id?: number | null
          code_expires_at?: string | null
          link_code?: string | null
          rewrite_approval_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vercel_publications: {
        Row: {
          deployment_id: string | null
          error_message: string | null
          lead_id: string
          project_name: string
          published_url: string | null
          state: string
          team_id: string | null
          updated_at: string
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          deployment_id?: string | null
          error_message?: string | null
          lead_id: string
          project_name: string
          published_url?: string | null
          state?: string
          team_id?: string | null
          updated_at?: string
          url?: string | null
          user_id: string
        }
        Update: {
          deployment_id?: string | null
          error_message?: string | null
          lead_id?: string
          project_name?: string
          published_url?: string | null
          state?: string
          team_id?: string | null
          updated_at?: string
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vercel_publications_user_id_lead_id_fkey"
            columns: ["user_id", "lead_id"]
            isOneToOne: true
            referencedRelation: "crm_leads"
            referencedColumns: ["user_id", "lead_id"]
          },
        ]
      }
      vercel_publish_access: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_email_lookup: {
        Args: { _limit: number; _user_id: string }
        Returns: boolean
      }
      get_preview_link: { Args: { _id: string }; Returns: string }
      register_preview_view: {
        Args: { _id: string; _visit_id: string }
        Returns: boolean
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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

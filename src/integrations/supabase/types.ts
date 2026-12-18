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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_attempts: {
        Row: {
          created_at: string
          email: string
          id: string
          success: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          success?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          success?: boolean
        }
        Relationships: []
      }
      admin_owner: {
        Row: {
          user_id: string
        }
        ComputedFields: never
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      admin_security: {
        Row: {
          created_at: string
          double_hash: string
          email: string
          email_hash: string
          pbkdf2_hash: string
          salt: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          double_hash: string
          email: string
          email_hash: string
          pbkdf2_hash: string
          salt: string
        }
        Update: {
          created_at?: string
          double_hash?: string
          email?: string
          email_hash?: string
          pbkdf2_hash?: string
          salt?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          offer_id: string
          participant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          offer_id: string
          participant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          offer_id?: string
          participant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      market_settings: {
        Row: {
          accounts_frozen: boolean
          daily_withdraw_limit: number
          id: string
          usdt_syp: number
          withdrawals_paused: boolean
        }
        ComputedFields: never
        Insert: {
          accounts_frozen?: boolean
          daily_withdraw_limit?: number
          id?: string
          usdt_syp: number
          withdrawals_paused?: boolean
        }
        Update: {
          accounts_frozen?: boolean
          daily_withdraw_limit?: number
          id?: string
          usdt_syp?: number
          withdrawals_paused?: boolean
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          amount: number
          coin: string
          created_at: string
          demo_rating: number | null
          demo_trader_name: string | null
          demo_trades: number | null
          id: string
          is_demo: boolean
          methods: string[]
          owner_id: string | null
          price: number
          status: string
          type: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          coin?: string
          created_at?: string
          demo_rating?: number | null
          demo_trader_name?: string | null
          demo_trades?: number | null
          id?: string
          is_demo?: boolean
          methods: string[]
          owner_id?: string | null
          price: number
          status?: string
          type: string
        }
        Update: {
          amount?: number
          coin?: string
          created_at?: string
          demo_rating?: number | null
          demo_trader_name?: string | null
          demo_trades?: number | null
          id?: string
          is_demo?: boolean
          methods?: string[]
          owner_id?: string | null
          price?: number
          status?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      private_phones: {
        Row: {
          phone: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          phone: string
          user_id: string
        }
        Update: {
          phone?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          rating: number
          successful_trades: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id: string
          rating?: number
          successful_trades?: number
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          rating?: number
          successful_trades?: number
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          offer_id: string
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          offer_id: string
          reason: string
          reporter_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          offer_id?: string
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      trades: {
        Row: {
          amount: number
          buyer_id: string | null
          completed_at: string | null
          created_at: string
          id: string
          initiator_id: string
          method: string
          offer_id: string
          price: number
          seller_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          buyer_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          initiator_id: string
          method: string
          offer_id: string
          price: number
          seller_id?: string | null
          status?: string
        }
        Update: {
          amount?: number
          buyer_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          initiator_id?: string
          method?: string
          offer_id?: string
          price?: number
          seller_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "trades_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trades_initiator_id_fkey"
            columns: ["initiator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trades_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trades_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          coin: string
          created_at: string
          id: string
          kind: string
          note: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          coin?: string
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          coin?: string
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_addresses: {
        Row: {
          address: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          dai_balance: number
          is_demo: boolean
          syp: number
          updated_at: string
          usdc_balance: number
          usdt: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dai_balance?: number
          is_demo?: boolean
          syp?: number
          updated_at?: string
          usdc_balance?: number
          usdt?: number
          user_id: string
        }
        Update: {
          dai_balance?: number
          is_demo?: boolean
          syp?: number
          updated_at?: string
          usdc_balance?: number
          usdt?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_begin_attempt: {
        Args: { p_email: string }
        Returns: {
          attempt_id: string
          locked_seconds: number
        }[]
      }
      confirm_trade: { Args: { p_trade_id: string }; Returns: undefined }
      create_offer: {
        Args: {
          p_amount: number
          p_methods: string[]
          p_price: number
          p_type: string
        }
        Returns: string
      }
      report_offer: {
        Args: { p_offer_id: string; p_reason: string }
        Returns: string
      }
      send_message: {
        Args: { p_body: string; p_offer_id: string }
        Returns: string
      }
      start_trade: {
        Args: { p_amount: number; p_method: string; p_offer_id: string }
        Returns: string
      }
      wallet_move: {
        Args: { p_amount: number; p_kind: string }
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

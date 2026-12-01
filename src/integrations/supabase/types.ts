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
      ad_breakdown_metrics: {
        Row: {
          account_id: string | null
          breakdown_key: string
          breakdown_value: NonNullable<Json>
          campaign_id: string
          created_at: string
          date_from: string
          date_to: string
          id: string
          meta_raw: NonNullable<Json>
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          breakdown_key: string
          breakdown_value: NonNullable<Json>
          campaign_id: string
          created_at?: string
          date_from: string
          date_to: string
          id?: string
          meta_raw: NonNullable<Json>
          updated_at?: string
          workspace_id: string
        }
        Update: {
          account_id?: string | null
          breakdown_key?: string
          breakdown_value?: NonNullable<Json>
          campaign_id?: string
          created_at?: string
          date_from?: string
          date_to?: string
          id?: string
          meta_raw?: NonNullable<Json>
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      ad_connections: {
        Row: {
          access_token: string | null
          account_id: string | null
          account_name: string | null
          created_at: string
          expires_at: string | null
          id: string
          platform: string
          refresh_token: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          account_id?: string | null
          account_name?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          platform: string
          refresh_token?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          access_token?: string | null
          account_id?: string | null
          account_name?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          platform?: string
          refresh_token?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_connections_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_metrics: {
        Row: {
          account_id: string | null
          ad_id: string | null
          ad_name: string | null
          ad_set_id: string | null
          ad_set_name: string | null
          adset_id: string | null
          adset_name: string | null
          average_cpc: number | null
          bid_strategy: string | null
          buying_type: string | null
          campaign_id: string | null
          campaign_name: string | null
          clicks: number
          conversions: number
          conversions_value: number | null
          cpa: number | null
          created_at: string
          creative_thumb_url: string | null
          ctr: number | null
          daily_budget: number | null
          date: string
          effective_status: string | null
          id: string
          impressions: number
          level: string
          lifetime_budget: number | null
          meta_raw: Json | null
          objective: string | null
          platform: string
          quality_score: number | null
          revenue: number
          roas: number | null
          search_impression_share: number | null
          signal: string | null
          source: string | null
          spend: number
          start_time: string | null
          stop_time: string | null
          upload_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          ad_id?: string | null
          ad_name?: string | null
          ad_set_id?: string | null
          ad_set_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          average_cpc?: number | null
          bid_strategy?: string | null
          buying_type?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          clicks?: number
          conversions?: number
          conversions_value?: number | null
          cpa?: number | null
          created_at?: string
          creative_thumb_url?: string | null
          ctr?: number | null
          daily_budget?: number | null
          date: string
          effective_status?: string | null
          id?: string
          impressions?: number
          level?: string
          lifetime_budget?: number | null
          meta_raw?: Json | null
          objective?: string | null
          platform: string
          quality_score?: number | null
          revenue?: number
          roas?: number | null
          search_impression_share?: number | null
          signal?: string | null
          source?: string | null
          spend?: number
          start_time?: string | null
          stop_time?: string | null
          upload_id?: string | null
          workspace_id: string
        }
        Update: {
          account_id?: string | null
          ad_id?: string | null
          ad_name?: string | null
          ad_set_id?: string | null
          ad_set_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          average_cpc?: number | null
          bid_strategy?: string | null
          buying_type?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          clicks?: number
          conversions?: number
          conversions_value?: number | null
          cpa?: number | null
          created_at?: string
          creative_thumb_url?: string | null
          ctr?: number | null
          daily_budget?: number | null
          date?: string
          effective_status?: string | null
          id?: string
          impressions?: number
          level?: string
          lifetime_budget?: number | null
          meta_raw?: Json | null
          objective?: string | null
          platform?: string
          quality_score?: number | null
          revenue?: number
          roas?: number | null
          search_impression_share?: number | null
          signal?: string | null
          source?: string | null
          spend?: number
          start_time?: string | null
          stop_time?: string | null
          upload_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_metrics_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "csv_uploads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_metrics_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          check_in: string | null
          check_out: string | null
          created_at: string
          date: string
          id: string
          member_id: string
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          date?: string
          id?: string
          member_id: string
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          date?: string
          id?: string
          member_id?: string
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      business_costs: {
        Row: {
          amount: number
          amount_bdt: number
          category: string
          cost_date: string
          created_at: string
          currency: string
          id: string
          is_recurring: boolean
          note: string | null
          quantity: number
          unit_cost: number | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          amount_bdt?: number
          category: string
          cost_date: string
          created_at?: string
          currency?: string
          id?: string
          is_recurring?: boolean
          note?: string | null
          quantity?: number
          unit_cost?: number | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          amount_bdt?: number
          category?: string
          cost_date?: string
          created_at?: string
          currency?: string
          id?: string
          is_recurring?: boolean
          note?: string | null
          quantity?: number
          unit_cost?: number | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_costs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_progress: {
        Row: {
          channel: string
          client_id: string
          completed_at: string | null
          created_at: string
          id: string
          is_completed: boolean
          item_key: string
          updated_at: string
          user_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          client_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          item_key: string
          updated_at?: string
          user_id?: string | null
          workspace_id: string
        }
        Update: {
          channel?: string
          client_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          item_key?: string
          updated_at?: string
          user_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_progress_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_progress_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      client_communications: {
        Row: {
          client_id: string
          created_at: string
          id: string
          logged_by: string | null
          logged_by_name: string | null
          summary: string
          type: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          logged_by?: string | null
          logged_by_name?: string | null
          summary: string
          type?: string
          workspace_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          logged_by?: string | null
          logged_by_name?: string | null
          summary?: string
          type?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_communications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_documents: {
        Row: {
          client_id: string
          file_name: string
          file_path: string
          file_size: number | null
          folder: string
          id: string
          uploaded_at: string
          uploaded_by: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          file_name: string
          file_path: string
          file_size?: number | null
          folder?: string
          id?: string
          uploaded_at?: string
          uploaded_by?: string | null
          workspace_id: string
        }
        Update: {
          client_id?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          folder?: string
          id?: string
          uploaded_at?: string
          uploaded_by?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_health_history: {
        Row: {
          breakdown: NonNullable<Json>
          client_id: string
          created_at: string
          id: string
          period: string
          score: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          breakdown?: NonNullable<Json>
          client_id: string
          created_at?: string
          id?: string
          period: string
          score: number
          workspace_id: string
        }
        Update: {
          breakdown?: NonNullable<Json>
          client_id?: string
          created_at?: string
          id?: string
          period?: string
          score?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_health_history_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_onboarding_steps: {
        Row: {
          client_id: string
          completed_at: string | null
          created_at: string
          done: boolean
          id: string
          notes: string | null
          step_key: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          completed_at?: string | null
          created_at?: string
          done?: boolean
          id?: string
          notes?: string | null
          step_key: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          client_id?: string
          completed_at?: string | null
          created_at?: string
          done?: boolean
          id?: string
          notes?: string | null
          step_key?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_onboarding_steps_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_portal_access: {
        Row: {
          ad_account_ids: string[]
          campaign_ids: string[]
          client_id: string
          created_at: string
          id: string
          invited_user_id: string | null
          is_active: boolean
          last_login: string | null
          permissions: NonNullable<Json>
          portal_email: string
          updated_at: string
          visible_sections: string[]
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          ad_account_ids?: string[]
          campaign_ids?: string[]
          client_id: string
          created_at?: string
          id?: string
          invited_user_id?: string | null
          is_active?: boolean
          last_login?: string | null
          permissions?: NonNullable<Json>
          portal_email: string
          updated_at?: string
          visible_sections?: string[]
          workspace_id: string
        }
        Update: {
          ad_account_ids?: string[]
          campaign_ids?: string[]
          client_id?: string
          created_at?: string
          id?: string
          invited_user_id?: string | null
          is_active?: boolean
          last_login?: string | null
          permissions?: NonNullable<Json>
          portal_email?: string
          updated_at?: string
          visible_sections?: string[]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_portal_access_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          assigned_members: string[]
          business_type: string | null
          color: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          contract_end: string | null
          contract_start: string | null
          created_at: string
          created_by: string | null
          currency: string
          deleted_at: string | null
          health_score: number
          id: string
          industry: string | null
          is_pinned: boolean
          last_activity_at: string
          logo_url: string | null
          monthly_value: number
          name: string
          notes: string | null
          onboarding_started_at: string | null
          platforms: string[]
          position: number
          services: string[]
          source: string
          source_detail: string | null
          status: string
          updated_at: string
          website_url: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_members?: string[]
          business_type?: string | null
          color?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contract_end?: string | null
          contract_start?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          health_score?: number
          id?: string
          industry?: string | null
          is_pinned?: boolean
          last_activity_at?: string
          logo_url?: string | null
          monthly_value?: number
          name: string
          notes?: string | null
          onboarding_started_at?: string | null
          platforms?: string[]
          position?: number
          services?: string[]
          source?: string
          source_detail?: string | null
          status?: string
          updated_at?: string
          website_url?: string | null
          workspace_id: string
        }
        Update: {
          assigned_members?: string[]
          business_type?: string | null
          color?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contract_end?: string | null
          contract_start?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          health_score?: number
          id?: string
          industry?: string | null
          is_pinned?: boolean
          last_activity_at?: string
          logo_url?: string | null
          monthly_value?: number
          name?: string
          notes?: string | null
          onboarding_started_at?: string | null
          platforms?: string[]
          position?: number
          services?: string[]
          source?: string
          source_detail?: string | null
          status?: string
          updated_at?: string
          website_url?: string | null
          workspace_id?: string
        }
        Relationships: []
      }
      column_preferences: {
        Row: {
          columns: NonNullable<Json>
          created_at: string
          id: string
          preset_name: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          columns?: NonNullable<Json>
          created_at?: string
          id?: string
          preset_name?: string
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          columns?: NonNullable<Json>
          created_at?: string
          id?: string
          preset_name?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "column_preferences_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      competitor_ads: {
        Row: {
          ad_archive_id: string
          ad_start_date: string | null
          advertiser_id: string
          ai_angle: string | null
          ai_emotion: string | null
          ai_hook: string | null
          ai_summary: string | null
          body_text: string | null
          created_at: string
          creative_type: string | null
          cta_text: string | null
          days_running: number | null
          estimated_impressions_max: number | null
          estimated_impressions_min: number | null
          estimated_spend_max: number | null
          estimated_spend_min: number | null
          first_seen: string
          headline: string | null
          id: string
          is_active: boolean | null
          is_winner: boolean | null
          landing_url: string | null
          last_seen: string
          page_name: string | null
          publisher_platforms: Json | null
          raw: Json | null
          thumbnail_url: string | null
          updated_at: string
          video_url: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          ad_archive_id: string
          ad_start_date?: string | null
          advertiser_id: string
          ai_angle?: string | null
          ai_emotion?: string | null
          ai_hook?: string | null
          ai_summary?: string | null
          body_text?: string | null
          created_at?: string
          creative_type?: string | null
          cta_text?: string | null
          days_running?: number | null
          estimated_impressions_max?: number | null
          estimated_impressions_min?: number | null
          estimated_spend_max?: number | null
          estimated_spend_min?: number | null
          first_seen?: string
          headline?: string | null
          id?: string
          is_active?: boolean | null
          is_winner?: boolean | null
          landing_url?: string | null
          last_seen?: string
          page_name?: string | null
          publisher_platforms?: Json | null
          raw?: Json | null
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
          workspace_id: string
        }
        Update: {
          ad_archive_id?: string
          ad_start_date?: string | null
          advertiser_id?: string
          ai_angle?: string | null
          ai_emotion?: string | null
          ai_hook?: string | null
          ai_summary?: string | null
          body_text?: string | null
          created_at?: string
          creative_type?: string | null
          cta_text?: string | null
          days_running?: number | null
          estimated_impressions_max?: number | null
          estimated_impressions_min?: number | null
          estimated_spend_max?: number | null
          estimated_spend_min?: number | null
          first_seen?: string
          headline?: string | null
          id?: string
          is_active?: boolean | null
          is_winner?: boolean | null
          landing_url?: string | null
          last_seen?: string
          page_name?: string | null
          publisher_platforms?: Json | null
          raw?: Json | null
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competitor_ads_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "competitor_advertisers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitor_ads_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      competitor_advertisers: {
        Row: {
          country: string | null
          created_at: string
          decoded_at: string | null
          id: string
          last_synced_at: string | null
          notes: string | null
          page_id: string | null
          page_name: string
          page_url: string | null
          strategy_json: Json | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          decoded_at?: string | null
          id?: string
          last_synced_at?: string | null
          notes?: string | null
          page_id?: string | null
          page_name: string
          page_url?: string | null
          strategy_json?: Json | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          country?: string | null
          created_at?: string
          decoded_at?: string | null
          id?: string
          last_synced_at?: string | null
          notes?: string | null
          page_id?: string | null
          page_name?: string
          page_url?: string | null
          strategy_json?: Json | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competitor_advertisers_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      connected_pages: {
        Row: {
          access_token: string | null
          created_at: string
          fan_count: number | null
          id: string
          is_active: boolean
          page_id: string
          page_name: string | null
          page_picture_url: string | null
          platform: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          created_at?: string
          fan_count?: number | null
          id?: string
          is_active?: boolean
          page_id: string
          page_name?: string | null
          page_picture_url?: string | null
          platform?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          access_token?: string | null
          created_at?: string
          fan_count?: number | null
          id?: string
          is_active?: boolean
          page_id?: string
          page_name?: string | null
          page_picture_url?: string | null
          platform?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "connected_pages_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      content_calendar_items: {
        Row: {
          content_type: string | null
          created_at: string
          goal_id: string
          hook: string | null
          id: string
          platform: string | null
          scheduled_date: string
          status: string
          topic: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          content_type?: string | null
          created_at?: string
          goal_id: string
          hook?: string | null
          id?: string
          platform?: string | null
          scheduled_date: string
          status?: string
          topic: string
          user_id: string
          workspace_id: string
        }
        Update: {
          content_type?: string | null
          created_at?: string
          goal_id?: string
          hook?: string | null
          id?: string
          platform?: string | null
          scheduled_date?: string
          status?: string
          topic?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_calendar_items_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "personal_goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_calendar_items_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_labels: {
        Row: {
          added_at: string
          added_by: string | null
          conversation_id: string
          id: string
          label_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          added_by?: string | null
          conversation_id: string
          id?: string
          label_id: string
        }
        Update: {
          added_at?: string
          added_by?: string | null
          conversation_id?: string
          id?: string
          label_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_labels_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "social_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_labels_label_id_fkey"
            columns: ["label_id"]
            isOneToOne: false
            referencedRelation: "labels"
            referencedColumns: ["id"]
          },
        ]
      }
      courier_connections: {
        Row: {
          config: NonNullable<Json>
          courier: string
          created_at: string
          credentials_ciphertext: string
          credentials_iv: string
          id: string
          is_enabled: boolean
          last_sync_error: string | null
          last_synced_at: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          courier: string
          created_at?: string
          credentials_ciphertext: string
          credentials_iv: string
          id?: string
          is_enabled?: boolean
          last_sync_error?: string | null
          last_synced_at?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          config?: NonNullable<Json>
          courier?: string
          created_at?: string
          credentials_ciphertext?: string
          credentials_iv?: string
          id?: string
          is_enabled?: boolean
          last_sync_error?: string | null
          last_synced_at?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "courier_connections_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      courier_orders: {
        Row: {
          campaign_ref: string | null
          cod_amount: number
          cod_fee: number
          consignment_id: string
          courier: string
          created_at: string
          customer_name: string | null
          delivered_date: string | null
          delivery_charge: number
          id: string
          order_date: string | null
          order_ref: string | null
          raw_data: NonNullable<Json>
          return_charge: number
          returned_date: string | null
          status: string
          synced_at: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_ref?: string | null
          cod_amount?: number
          cod_fee?: number
          consignment_id: string
          courier: string
          created_at?: string
          customer_name?: string | null
          delivered_date?: string | null
          delivery_charge?: number
          id?: string
          order_date?: string | null
          order_ref?: string | null
          raw_data?: NonNullable<Json>
          return_charge?: number
          returned_date?: string | null
          status?: string
          synced_at?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          campaign_ref?: string | null
          cod_amount?: number
          cod_fee?: number
          consignment_id?: string
          courier?: string
          created_at?: string
          customer_name?: string | null
          delivered_date?: string | null
          delivery_charge?: number
          id?: string
          order_date?: string | null
          order_ref?: string | null
          raw_data?: NonNullable<Json>
          return_charge?: number
          returned_date?: string | null
          status?: string
          synced_at?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "courier_orders_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      csv_uploads: {
        Row: {
          created_at: string
          date_range_end: string | null
          date_range_start: string | null
          filename: string | null
          id: string
          platform: string | null
          row_count: number | null
          uploaded_by: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_range_end?: string | null
          date_range_start?: string | null
          filename?: string | null
          id?: string
          platform?: string | null
          row_count?: number | null
          uploaded_by: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          date_range_end?: string | null
          date_range_start?: string | null
          filename?: string | null
          id?: string
          platform?: string | null
          row_count?: number | null
          uploaded_by?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "csv_uploads_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_action_items: {
        Row: {
          actual_minutes: number
          category: string | null
          completed_count: number
          created_at: string
          date: string
          done: boolean
          est_minutes: number | null
          goal_id: string
          id: string
          notes: string | null
          target_count: number
          task_title: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actual_minutes?: number
          category?: string | null
          completed_count?: number
          created_at?: string
          date?: string
          done?: boolean
          est_minutes?: number | null
          goal_id: string
          id?: string
          notes?: string | null
          target_count?: number
          task_title: string
          user_id: string
          workspace_id: string
        }
        Update: {
          actual_minutes?: number
          category?: string | null
          completed_count?: number
          created_at?: string
          date?: string
          done?: boolean
          est_minutes?: number | null
          goal_id?: string
          id?: string
          notes?: string | null
          target_count?: number
          task_title?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_action_items_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "personal_goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_action_items_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_completions: {
        Row: {
          completed_at: string
          completed_by: string | null
          completed_date: string
          id: string
          routine_task_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          completed_by?: string | null
          completed_date?: string
          id?: string
          routine_task_id: string
          workspace_id: string
        }
        Update: {
          completed_at?: string
          completed_by?: string | null
          completed_date?: string
          id?: string
          routine_task_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_completions_routine_task_id_fkey"
            columns: ["routine_task_id"]
            isOneToOne: false
            referencedRelation: "routine_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      dashboard_preferences: {
        Row: {
          created_at: string
          id: string
          layout: NonNullable<Json>
          page_key: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          layout?: NonNullable<Json>
          page_key: string
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          layout?: NonNullable<Json>
          page_key?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string
          element_class: string | null
          element_id: string | null
          event_type: string
          id: string
          page_url: string | null
          scroll_depth: number | null
          session_id: string | null
          workspace_id: string
          x_pct: number | null
          y_pct: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          element_class?: string | null
          element_id?: string | null
          event_type: string
          id?: string
          page_url?: string | null
          scroll_depth?: number | null
          session_id?: string | null
          workspace_id: string
          x_pct?: number | null
          y_pct?: number | null
        }
        Update: {
          created_at?: string
          element_class?: string | null
          element_id?: string | null
          event_type?: string
          id?: string
          page_url?: string | null
          scroll_depth?: number | null
          session_id?: string | null
          workspace_id?: string
          x_pct?: number | null
          y_pct?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_rates: {
        Row: {
          created_at: string
          id: string
          is_override: boolean
          rate_date: string
          source: string
          usd_to_bdt: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_override?: boolean
          rate_date: string
          source?: string
          usd_to_bdt: number
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_override?: boolean
          rate_date?: string
          source?: string
          usd_to_bdt?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exchange_rates_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          created_at: string
          created_by: string | null
          end_date: string
          id: string
          metric_key: string
          name: string
          period: string
          start_date: string
          tab: string
          target_value: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          end_date?: string
          id?: string
          metric_key: string
          name: string
          period?: string
          start_date?: string
          tab?: string
          target_value?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_date?: string
          id?: string
          metric_key?: string
          name?: string
          period?: string
          start_date?: string
          tab?: string
          target_value?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      google_ads_connections: {
        Row: {
          created_at: string
          currency: string | null
          customer_id: string
          customer_name: string | null
          id: string
          last_sync_at: string | null
          login_customer_id: string | null
          refresh_token: string
          status: string
          timezone: string | null
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string | null
          customer_id: string
          customer_name?: string | null
          id?: string
          last_sync_at?: string | null
          login_customer_id?: string | null
          refresh_token: string
          status?: string
          timezone?: string | null
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          currency?: string | null
          customer_id?: string
          customer_name?: string | null
          id?: string
          last_sync_at?: string | null
          login_customer_id?: string | null
          refresh_token?: string
          status?: string
          timezone?: string | null
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_ads_connections_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      holidays: {
        Row: {
          created_at: string
          date: string
          id: string
          name: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          name: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          name?: string
          workspace_id?: string
        }
        Relationships: []
      }
      insights: {
        Row: {
          action_taken: boolean
          created_at: string
          description: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          severity: string
          title: string
          type: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: boolean
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          severity: string
          title: string
          type: string
          workspace_id: string
        }
        Update: {
          action_taken?: boolean
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          severity?: string
          title?: string
          type?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "insights_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          currency: string
          discount: number
          due_date: string | null
          id: string
          invoice_number: string
          is_recurring: boolean
          issue_date: string
          line_items: NonNullable<Json>
          notes: string | null
          paid_at: string | null
          recurring_frequency: string | null
          status: string
          subtotal: number
          tax: number
          total: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          discount?: number
          due_date?: string | null
          id?: string
          invoice_number: string
          is_recurring?: boolean
          issue_date?: string
          line_items?: NonNullable<Json>
          notes?: string | null
          paid_at?: string | null
          recurring_frequency?: string | null
          status?: string
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          discount?: number
          due_date?: string | null
          id?: string
          invoice_number?: string
          is_recurring?: boolean
          issue_date?: string
          line_items?: NonNullable<Json>
          notes?: string | null
          paid_at?: string | null
          recurring_frequency?: string | null
          status?: string
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      labels: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          icon: string
          id: string
          name: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          icon?: string
          id?: string
          name: string
          workspace_id: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          icon?: string
          id?: string
          name?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "labels_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_page_audits: {
        Row: {
          cls: number | null
          created_at: string
          created_by: string | null
          fcp_ms: number | null
          id: string
          lcp_ms: number | null
          performance_score: number | null
          report: NonNullable<Json>
          screenshot_url: string | null
          tbt_ms: number | null
          url: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          cls?: number | null
          created_at?: string
          created_by?: string | null
          fcp_ms?: number | null
          id?: string
          lcp_ms?: number | null
          performance_score?: number | null
          report: NonNullable<Json>
          screenshot_url?: string | null
          tbt_ms?: number | null
          url: string
          workspace_id: string
        }
        Update: {
          cls?: number | null
          created_at?: string
          created_by?: string | null
          fcp_ms?: number | null
          id?: string
          lcp_ms?: number | null
          performance_score?: number | null
          report?: NonNullable<Json>
          screenshot_url?: string | null
          tbt_ms?: number | null
          url?: string
          workspace_id?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          assigned_to: string | null
          created_at: string
          email: string | null
          id: string
          name: string | null
          notes: string | null
          phone: string | null
          source: string | null
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          approved_by: string | null
          created_at: string
          end_date: string
          id: string
          leave_type: string
          member_id: string
          reason: string | null
          start_date: string
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          created_at?: string
          end_date: string
          id?: string
          leave_type?: string
          member_id: string
          reason?: string | null
          start_date: string
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          end_date?: string
          id?: string
          leave_type?: string
          member_id?: string
          reason?: string | null
          start_date?: string
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      linkedin_leads: {
        Row: {
          avatar_url: string | null
          company: string | null
          created_at: string
          days_in_stage: number
          email: string | null
          follow_up_date: string | null
          full_name: string
          id: string
          linkedin_url: string | null
          location: string | null
          notes: string | null
          position: string | null
          status: string
          temperature: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          company?: string | null
          created_at?: string
          days_in_stage?: number
          email?: string | null
          follow_up_date?: string | null
          full_name: string
          id?: string
          linkedin_url?: string | null
          location?: string | null
          notes?: string | null
          position?: string | null
          status?: string
          temperature?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          avatar_url?: string | null
          company?: string | null
          created_at?: string
          days_in_stage?: number
          email?: string | null
          follow_up_date?: string | null
          full_name?: string
          id?: string
          linkedin_url?: string | null
          location?: string | null
          notes?: string | null
          position?: string | null
          status?: string
          temperature?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_leads_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_plans: {
        Row: {
          budget_allocation: Json | null
          business_data: Json | null
          channel_recommendations: Json | null
          client_id: string | null
          created_at: string
          expected_roas: number | null
          id: string
          name: string
          status: string
          total_budget: number | null
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          budget_allocation?: Json | null
          business_data?: Json | null
          channel_recommendations?: Json | null
          client_id?: string | null
          created_at?: string
          expected_roas?: number | null
          id?: string
          name?: string
          status?: string
          total_budget?: number | null
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          budget_allocation?: Json | null
          business_data?: Json | null
          channel_recommendations?: Json | null
          client_id?: string | null
          created_at?: string
          expected_roas?: number | null
          id?: string
          name?: string
          status?: string
          total_budget?: number | null
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_plans_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_plans_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_progress: {
        Row: {
          assigned_member: string | null
          checklist: NonNullable<Json>
          client_id: string
          completed_at: string | null
          created_at: string
          id: string
          stage: string
          stage_entered_at: string
          started_at: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_member?: string | null
          checklist?: NonNullable<Json>
          client_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          stage?: string
          stage_entered_at?: string
          started_at?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          assigned_member?: string | null
          checklist?: NonNullable<Json>
          client_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          stage?: string
          stage_entered_at?: string
          started_at?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_progress_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          ad_spend: number
          cost: number
          created_at: string
          date: string
          id: string
          margin_pct: number | null
          order_ref: string | null
          profit: number | null
          revenue: number
          source: string | null
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          ad_spend?: number
          cost?: number
          created_at?: string
          date: string
          id?: string
          margin_pct?: number | null
          order_ref?: string | null
          profit?: number | null
          revenue: number
          source?: string | null
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          ad_spend?: number
          cost?: number
          created_at?: string
          date?: string
          id?: string
          margin_pct?: number | null
          order_ref?: string | null
          profit?: number | null
          revenue?: number
          source?: string | null
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_metrics: {
        Row: {
          avg_response_minutes: number
          calculated_at: string
          client_rating: number
          hours_logged: number
          id: string
          member_id: string
          performance_score: number
          period_end: string
          period_start: string
          tasks_completed: number
          tasks_on_time: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          avg_response_minutes?: number
          calculated_at?: string
          client_rating?: number
          hours_logged?: number
          id?: string
          member_id: string
          performance_score?: number
          period_end: string
          period_start: string
          tasks_completed?: number
          tasks_on_time?: number
          workspace_id: string
        }
        Update: {
          avg_response_minutes?: number
          calculated_at?: string
          client_rating?: number
          hours_logged?: number
          id?: string
          member_id?: string
          performance_score?: number
          period_end?: string
          period_start?: string
          tasks_completed?: number
          tasks_on_time?: number
          workspace_id?: string
        }
        Relationships: []
      }
      personal_goals: {
        Row: {
          ai_plan: Json | null
          baseline: Json | null
          created_at: string
          current_tasks: Json | null
          current_value: number
          end_date: string
          free_hours_per_day: number | null
          goal_type: string
          id: string
          start_date: string
          status: string
          target_value: number
          timeframe: string
          title: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          ai_plan?: Json | null
          baseline?: Json | null
          created_at?: string
          current_tasks?: Json | null
          current_value?: number
          end_date: string
          free_hours_per_day?: number | null
          goal_type: string
          id?: string
          start_date?: string
          status?: string
          target_value: number
          timeframe: string
          title: string
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          ai_plan?: Json | null
          baseline?: Json | null
          created_at?: string
          current_tasks?: Json | null
          current_value?: number
          end_date?: string
          free_hours_per_day?: number | null
          goal_type?: string
          id?: string
          start_date?: string
          status?: string
          target_value?: number
          timeframe?: string
          title?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_goals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_tasks: {
        Row: {
          category: string
          completed_at: string | null
          created_at: string
          due_date: string | null
          id: string
          notes: string | null
          position: number
          priority: string
          recurrence: string
          status: string
          time_spent_minutes: number
          title: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          position?: number
          priority?: string
          recurrence?: string
          status?: string
          time_spent_minutes?: number
          title: string
          updated_at?: string
          user_id?: string
          workspace_id: string
        }
        Update: {
          category?: string
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          position?: number
          priority?: string
          recurrence?: string
          status?: string
          time_spent_minutes?: number
          title?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: []
      }
      pnl_preferences: {
        Row: {
          ad_cost_extra_pct: number
          created_at: string
          display_currency: string
          id: string
          monthly_rate_overrides: NonNullable<Json>
          product_cost_per_unit: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          ad_cost_extra_pct?: number
          created_at?: string
          display_currency?: string
          id?: string
          monthly_rate_overrides?: NonNullable<Json>
          product_cost_per_unit?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          ad_cost_extra_pct?: number
          created_at?: string
          display_currency?: string
          id?: string
          monthly_rate_overrides?: NonNullable<Json>
          product_cost_per_unit?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pnl_preferences_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      product_research_queries: {
        Row: {
          created_at: string
          filters: NonNullable<Json>
          id: string
          result_count: number | null
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filters: NonNullable<Json>
          id?: string
          result_count?: number | null
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          result_count?: number | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_research_queries_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      product_shortlist: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          snapshot: NonNullable<Json>
          status: string | null
          tags: string[] | null
          trending_product_id: string | null
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          snapshot: NonNullable<Json>
          status?: string | null
          tags?: string[] | null
          trending_product_id?: string | null
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          snapshot?: NonNullable<Json>
          status?: string | null
          tags?: string[] | null
          trending_product_id?: string | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_shortlist_trending_product_id_fkey"
            columns: ["trending_product_id"]
            isOneToOne: false
            referencedRelation: "trending_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_shortlist_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profit_settings: {
        Row: {
          cancel_rate: number
          created_at: string
          damage_cost: number
          damage_rate: number
          delivery_charge: number
          id: string
          product_price: number
          return_charge: number
          return_rate: number
          sale_price: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_rate?: number
          created_at?: string
          damage_cost?: number
          damage_rate?: number
          delivery_charge?: number
          id?: string
          product_price?: number
          return_charge?: number
          return_rate?: number
          sale_price?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          cancel_rate?: number
          created_at?: string
          damage_cost?: number
          damage_rate?: number
          delivery_charge?: number
          id?: string
          product_price?: number
          return_charge?: number
          return_rate?: number
          sale_price?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profit_settings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      proposals: {
        Row: {
          client_company: string | null
          client_email: string | null
          client_name: string
          content: NonNullable<Json>
          created_at: string
          created_by: string
          id: string
          language: string
          pricing: NonNullable<Json>
          scope: NonNullable<Json>
          sent_at: string | null
          service_type: string
          share_token: string
          signature_data_url: string | null
          signed_at: string | null
          signed_ip: string | null
          signed_name: string | null
          status: string
          updated_at: string
          viewed_at: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_company?: string | null
          client_email?: string | null
          client_name: string
          content?: NonNullable<Json>
          created_at?: string
          created_by: string
          id?: string
          language?: string
          pricing?: NonNullable<Json>
          scope?: NonNullable<Json>
          sent_at?: string | null
          service_type: string
          share_token?: string
          signature_data_url?: string | null
          signed_at?: string | null
          signed_ip?: string | null
          signed_name?: string | null
          status?: string
          updated_at?: string
          viewed_at?: string | null
          workspace_id: string
        }
        Update: {
          client_company?: string | null
          client_email?: string | null
          client_name?: string
          content?: NonNullable<Json>
          created_at?: string
          created_by?: string
          id?: string
          language?: string
          pricing?: NonNullable<Json>
          scope?: NonNullable<Json>
          sent_at?: string | null
          service_type?: string
          share_token?: string
          signature_data_url?: string | null
          signed_at?: string | null
          signed_ip?: string | null
          signed_name?: string | null
          status?: string
          updated_at?: string
          viewed_at?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      recordings: {
        Row: {
          created_at: string
          duration_sec: number | null
          id: string
          session_id: string | null
          storage_path: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_sec?: number | null
          id?: string
          session_id?: string | null
          storage_path?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          duration_sec?: number | null
          id?: string
          session_id?: string | null
          storage_path?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recordings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recordings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      routine_tasks: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          id: string
          position: number
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          position?: number
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          position?: number
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      saved_jobs: {
        Row: {
          company: string
          company_logo: string | null
          created_at: string
          description: string | null
          experience_level: string | null
          id: string
          is_remote: boolean
          job_title: string
          job_type: string | null
          job_url: string
          location: string | null
          notes: string | null
          posted_at: string | null
          salary: string | null
          saved_at: string
          skills: string[]
          source: string
          status: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          company: string
          company_logo?: string | null
          created_at?: string
          description?: string | null
          experience_level?: string | null
          id?: string
          is_remote?: boolean
          job_title: string
          job_type?: string | null
          job_url: string
          location?: string | null
          notes?: string | null
          posted_at?: string | null
          salary?: string | null
          saved_at?: string
          skills?: string[]
          source: string
          status?: string
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          company?: string
          company_logo?: string | null
          created_at?: string
          description?: string | null
          experience_level?: string | null
          id?: string
          is_remote?: boolean
          job_title?: string
          job_type?: string | null
          job_url?: string
          location?: string | null
          notes?: string | null
          posted_at?: string | null
          salary?: string | null
          saved_at?: string
          skills?: string[]
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_jobs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_posts: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          fb_post_id: string | null
          id: string
          ig_post_id: string | null
          li_post_id: string | null
          media_urls: string[]
          platforms: string[]
          posted_at: string | null
          scheduled_at: string | null
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          created_by?: string | null
          fb_post_id?: string | null
          id?: string
          ig_post_id?: string | null
          li_post_id?: string | null
          media_urls?: string[]
          platforms?: string[]
          posted_at?: string | null
          scheduled_at?: string | null
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          fb_post_id?: string | null
          id?: string
          ig_post_id?: string | null
          li_post_id?: string | null
          media_urls?: string[]
          platforms?: string[]
          posted_at?: string | null
          scheduled_at?: string | null
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          bounced: boolean | null
          country: string | null
          device: string | null
          duration_sec: number | null
          ended_at: string | null
          id: string
          page_url: string | null
          referrer: string | null
          session_token: string
          started_at: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          bounced?: boolean | null
          country?: string | null
          device?: string | null
          duration_sec?: number | null
          ended_at?: string | null
          id?: string
          page_url?: string | null
          referrer?: string | null
          session_token: string
          started_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          workspace_id: string
        }
        Update: {
          bounced?: boolean | null
          country?: string | null
          device?: string | null
          duration_sec?: number | null
          ended_at?: string | null
          id?: string
          page_url?: string | null
          referrer?: string | null
          session_token?: string
          started_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_rules: {
        Row: {
          badge_label: string
          campaign_type: string
          conditions: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          kind: string
          name: string
          priority: number
          rule_group: string | null
          signal_type: string
          tooltip_message: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          badge_label?: string
          campaign_type?: string
          conditions?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          name: string
          priority?: number
          rule_group?: string | null
          signal_type?: string
          tooltip_message?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          badge_label?: string
          campaign_type?: string
          conditions?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          name?: string
          priority?: number
          rule_group?: string | null
          signal_type?: string
          tooltip_message?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "signal_rules_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      social_accounts: {
        Row: {
          access_token: string | null
          account_id: string | null
          account_name: string | null
          connected_at: string
          created_at: string
          followers: number
          id: string
          is_connected: boolean
          platform: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          account_id?: string | null
          account_name?: string | null
          connected_at?: string
          created_at?: string
          followers?: number
          id?: string
          is_connected?: boolean
          platform: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          access_token?: string | null
          account_id?: string | null
          account_name?: string | null
          connected_at?: string
          created_at?: string
          followers?: number
          id?: string
          is_connected?: boolean
          platform?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      social_conversations: {
        Row: {
          created_at: string
          direction: string
          id: string
          is_read: boolean
          lead_id: string | null
          message: string
          page_id: string | null
          platform: string
          sender_id: string
          sender_name: string | null
          sender_profile_pic: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction?: string
          id?: string
          is_read?: boolean
          lead_id?: string | null
          message: string
          page_id?: string | null
          platform: string
          sender_id: string
          sender_name?: string | null
          sender_profile_pic?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          direction?: string
          id?: string
          is_read?: boolean
          lead_id?: string | null
          message?: string
          page_id?: string | null
          platform?: string
          sender_id?: string
          sender_name?: string | null
          sender_profile_pic?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_conversations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_conversations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      social_inbox: {
        Row: {
          created_at: string
          id: string
          is_important: boolean
          is_read: boolean
          message: string
          platform: string
          post_id: string | null
          sender_avatar: string | null
          sender_id: string | null
          sender_name: string | null
          type: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_important?: boolean
          is_read?: boolean
          message?: string
          platform: string
          post_id?: string | null
          sender_avatar?: string | null
          sender_id?: string | null
          sender_name?: string | null
          type?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_important?: boolean
          is_read?: boolean
          message?: string
          platform?: string
          post_id?: string | null
          sender_avatar?: string | null
          sender_id?: string | null
          sender_name?: string | null
          type?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      task_activity: {
        Row: {
          action: string
          actor_name: string | null
          created_at: string
          from_value: string | null
          id: string
          member_id: string | null
          task_id: string
          to_value: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_name?: string | null
          created_at?: string
          from_value?: string | null
          id?: string
          member_id?: string | null
          task_id: string
          to_value?: string | null
          workspace_id: string
        }
        Update: {
          action?: string
          actor_name?: string | null
          created_at?: string
          from_value?: string | null
          id?: string
          member_id?: string | null
          task_id?: string
          to_value?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_activity_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          author_name: string | null
          comment: string
          created_at: string
          id: string
          member_id: string | null
          task_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          comment: string
          created_at?: string
          id?: string
          member_id?: string | null
          task_id: string
          workspace_id: string
        }
        Update: {
          author_name?: string | null
          comment?: string
          created_at?: string
          id?: string
          member_id?: string | null
          task_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_subtasks: {
        Row: {
          created_at: string
          done: boolean
          id: string
          parent_id: string
          parent_type: string
          position: number
          title: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done?: boolean
          id?: string
          parent_id: string
          parent_type?: string
          position?: number
          title: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          done?: boolean
          id?: string
          parent_id?: string
          parent_type?: string
          position?: number
          title?: string
          workspace_id?: string
        }
        Relationships: []
      }
      task_templates: {
        Row: {
          created_at: string
          id: string
          items: NonNullable<Json>
          name: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          name: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          name?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assigned_to: string | null
          client_id: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          due_date: string | null
          id: string
          notes: string | null
          platform: string | null
          position: number
          priority: string
          recurrence: string
          status: string
          time_spent_minutes: number
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          client_id: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          platform?: string | null
          position?: number
          priority?: string
          recurrence?: string
          status?: string
          time_spent_minutes?: number
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          assigned_to?: string | null
          client_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          platform?: string | null
          position?: number
          priority?: string
          recurrence?: string
          status?: string
          time_spent_minutes?: number
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          assigned_clients: string[]
          avatar_url: string | null
          client_ad_accounts: NonNullable<Json>
          created_at: string
          department: string | null
          email: string
          full_name: string
          id: string
          invited_user_id: string | null
          is_active: boolean
          joined_at: string
          login_pending: boolean
          permissions: string[]
          role: string
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_clients?: string[]
          avatar_url?: string | null
          client_ad_accounts?: NonNullable<Json>
          created_at?: string
          department?: string | null
          email: string
          full_name: string
          id?: string
          invited_user_id?: string | null
          is_active?: boolean
          joined_at?: string
          login_pending?: boolean
          permissions?: string[]
          role?: string
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          assigned_clients?: string[]
          avatar_url?: string | null
          client_ad_accounts?: NonNullable<Json>
          created_at?: string
          department?: string | null
          email?: string
          full_name?: string
          id?: string
          invited_user_id?: string | null
          is_active?: boolean
          joined_at?: string
          login_pending?: boolean
          permissions?: string[]
          role?: string
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      team_tasks: {
        Row: {
          assignee_ids: string[]
          attachments: NonNullable<Json>
          checklist: NonNullable<Json>
          client_id: string | null
          client_rating: number | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          position: number
          priority: string
          status: string
          title: string
          type: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          assignee_ids?: string[]
          attachments?: NonNullable<Json>
          checklist?: NonNullable<Json>
          client_id?: string | null
          client_rating?: number | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          position?: number
          priority?: string
          status?: string
          title: string
          type?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          assignee_ids?: string[]
          attachments?: NonNullable<Json>
          checklist?: NonNullable<Json>
          client_id?: string | null
          client_rating?: number | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          position?: number
          priority?: string
          status?: string
          title?: string
          type?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      time_entries: {
        Row: {
          client_id: string | null
          created_at: string
          duration_minutes: number | null
          end_time: string | null
          id: string
          is_billable: boolean
          member_id: string | null
          notes: string | null
          start_time: string
          task_id: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          is_billable?: boolean
          member_id?: string | null
          notes?: string | null
          start_time?: string
          task_id?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          is_billable?: boolean
          member_id?: string | null
          notes?: string | null
          start_time?: string
          task_id?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      trending_products: {
        Row: {
          category: string | null
          country: string
          created_at: string
          currency: string | null
          estimated_sales: number | null
          fetched_at: string
          id: string
          image_url: string | null
          marketplace: string
          price: number | null
          product_native_id: string | null
          product_url: string
          rating: number | null
          raw: Json | null
          review_count: number | null
          title: string
          trend_data: Json | null
          trend_ratio: number | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          country: string
          created_at?: string
          currency?: string | null
          estimated_sales?: number | null
          fetched_at?: string
          id?: string
          image_url?: string | null
          marketplace: string
          price?: number | null
          product_native_id?: string | null
          product_url: string
          rating?: number | null
          raw?: Json | null
          review_count?: number | null
          title: string
          trend_data?: Json | null
          trend_ratio?: number | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          category?: string | null
          country?: string
          created_at?: string
          currency?: string | null
          estimated_sales?: number | null
          fetched_at?: string
          id?: string
          image_url?: string | null
          marketplace?: string
          price?: number | null
          product_native_id?: string | null
          product_url?: string
          rating?: number | null
          raw?: Json | null
          review_count?: number | null
          title?: string
          trend_data?: Json | null
          trend_ratio?: number | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trending_products_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workspace_members: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          clarity_api_token: string | null
          clarity_project_id: string | null
          created_at: string
          id: string
          name: string
          owner_id: string
          plan: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clarity_api_token?: string | null
          clarity_project_id?: string | null
          created_at?: string
          id?: string
          name: string
          owner_id: string
          plan?: string
          updated_at?: string
        }
        Update: {
          clarity_api_token?: string | null
          clarity_project_id?: string | null
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          plan?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_portal_access_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_proposal_by_token: {
        Args: { _token: string }
        Returns: {
          client_company: string | null
          client_email: string | null
          client_name: string
          content: NonNullable<Json>
          created_at: string
          created_by: string
          id: string
          language: string
          pricing: NonNullable<Json>
          scope: NonNullable<Json>
          sent_at: string | null
          service_type: string
          share_token: string
          signature_data_url: string | null
          signed_at: string | null
          signed_ip: string | null
          signed_name: string | null
          status: string
          updated_at: string
          viewed_at: string | null
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "proposals"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_portal_client: { Args: { _workspace_id: string }; Returns: boolean }
      is_workspace_member: { Args: { _workspace_id: string }; Returns: boolean }
      portal_can: {
        Args: { _level: string; _section: string; _workspace_id: string }
        Returns: boolean
      }
      portal_has_account: {
        Args: { _account_id: string; _workspace_id: string }
        Returns: boolean
      }
      portal_has_campaign: {
        Args: { _campaign_id: string; _workspace_id: string }
        Returns: boolean
      }
      purge_old_trashed_clients: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sign_proposal: {
        Args: { _ip: string; _name: string; _signature: string; _token: string }
        Returns: {
          client_company: string | null
          client_email: string | null
          client_name: string
          content: NonNullable<Json>
          created_at: string
          created_by: string
          id: string
          language: string
          pricing: NonNullable<Json>
          scope: NonNullable<Json>
          sent_at: string | null
          service_type: string
          share_token: string
          signature_data_url: string | null
          signed_at: string | null
          signed_ip: string | null
          signed_name: string | null
          status: string
          updated_at: string
          viewed_at: string | null
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "proposals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      team_member_can_view_assigned_ads: {
        Args: { _account_id: string; _workspace_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const

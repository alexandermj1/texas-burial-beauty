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
      agent_locations: {
        Row: {
          address: string | null
          city: string | null
          color: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          notes: string | null
          role: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          color?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          notes?: string | null
          role?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          color?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          notes?: string | null
          role?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      agent_sales: {
        Row: {
          agent_name: string
          cemetery: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_mortuary: boolean
          listing_source: string | null
          notes: string | null
          profit: number | null
          sale_amount: number | null
          sale_date: string
          sale_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_name: string
          cemetery?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_mortuary?: boolean
          listing_source?: string | null
          notes?: string | null
          profit?: number | null
          sale_amount?: number | null
          sale_date: string
          sale_number?: string | null
          updated_at?: string
        }
        Update: {
          agent_name?: string
          cemetery?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_mortuary?: boolean
          listing_source?: string | null
          notes?: string | null
          profit?: number | null
          sale_amount?: number | null
          sale_date?: string
          sale_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_agent_actions: {
        Row: {
          action_type: string
          confidence: number | null
          created_at: string
          decided_at: string | null
          decided_by_name: string | null
          decided_by_user_id: string | null
          decision_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          email_body: string | null
          email_subject: string | null
          email_to: string | null
          error: string | null
          executed_at: string | null
          gmail_thread_id: string | null
          id: string
          note_body: string | null
          original_email_body: string | null
          payload: Json | null
          reason: string | null
          run_id: string | null
          status: string
          submission_id: string
          was_edited: boolean
        }
        ComputedFields: never
        Insert: {
          action_type: string
          confidence?: number | null
          created_at?: string
          decided_at?: string | null
          decided_by_name?: string | null
          decided_by_user_id?: string | null
          decision_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email_body?: string | null
          email_subject?: string | null
          email_to?: string | null
          error?: string | null
          executed_at?: string | null
          gmail_thread_id?: string | null
          id?: string
          note_body?: string | null
          original_email_body?: string | null
          payload?: Json | null
          reason?: string | null
          run_id?: string | null
          status?: string
          submission_id: string
          was_edited?: boolean
        }
        Update: {
          action_type?: string
          confidence?: number | null
          created_at?: string
          decided_at?: string | null
          decided_by_name?: string | null
          decided_by_user_id?: string | null
          decision_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email_body?: string | null
          email_subject?: string | null
          email_to?: string | null
          error?: string | null
          executed_at?: string | null
          gmail_thread_id?: string | null
          id?: string
          note_body?: string | null
          original_email_body?: string | null
          payload?: Json | null
          reason?: string | null
          run_id?: string | null
          status?: string
          submission_id?: string
          was_edited?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_actions_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "ai_agent_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_agent_actions_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_compare: {
        Row: {
          batch_id: string
          created_at: string
          id: string
          new_input_chars: number | null
          new_result: Json | null
          old_input_chars: number | null
          old_result: Json | null
          same_actions: boolean | null
          seller_name: string | null
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          id?: string
          new_input_chars?: number | null
          new_result?: Json | null
          old_input_chars?: number | null
          old_result?: Json | null
          same_actions?: boolean | null
          seller_name?: string | null
          submission_id: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          id?: string
          new_input_chars?: number | null
          new_result?: Json | null
          old_input_chars?: number | null
          old_result?: Json | null
          same_actions?: boolean | null
          seller_name?: string | null
          submission_id?: string
        }
        Relationships: []
      }
      ai_agent_feedback: {
        Row: {
          action_id: string
          author_name: string
          author_user_id: string
          comment: string | null
          correct: boolean | null
          created_at: string
          id: string
          kind: string
          submission_id: string
          went_live: boolean | null
        }
        ComputedFields: never
        Insert: {
          action_id: string
          author_name: string
          author_user_id: string
          comment?: string | null
          correct?: boolean | null
          created_at?: string
          id?: string
          kind: string
          submission_id: string
          went_live?: boolean | null
        }
        Update: {
          action_id?: string
          author_name?: string
          author_user_id?: string
          comment?: string | null
          correct?: boolean | null
          created_at?: string
          id?: string
          kind?: string
          submission_id?: string
          went_live?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_feedback_action_id_fkey"
            columns: ["action_id"]
            isOneToOne: false
            referencedRelation: "ai_agent_actions"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_runs: {
        Row: {
          autopilot_processed_at: string | null
          confidence: number | null
          created_at: string
          decision_model: string | null
          deleted_at: string | null
          deleted_by: string | null
          error: string | null
          human_reason: string | null
          id: string
          needs_human: boolean
          next_step: string | null
          playbook_version: number | null
          reasoning: string | null
          review_checkpoint: Json | null
          scan_usage: Json | null
          stage_summary: string | null
          status: string
          submission_id: string
          trigger: string
        }
        ComputedFields: never
        Insert: {
          autopilot_processed_at?: string | null
          confidence?: number | null
          created_at?: string
          decision_model?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          error?: string | null
          human_reason?: string | null
          id?: string
          needs_human?: boolean
          next_step?: string | null
          playbook_version?: number | null
          reasoning?: string | null
          review_checkpoint?: Json | null
          scan_usage?: Json | null
          stage_summary?: string | null
          status?: string
          submission_id: string
          trigger: string
        }
        Update: {
          autopilot_processed_at?: string | null
          confidence?: number | null
          created_at?: string
          decision_model?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          error?: string | null
          human_reason?: string | null
          id?: string
          needs_human?: boolean
          next_step?: string | null
          playbook_version?: number | null
          reasoning?: string | null
          review_checkpoint?: Json | null
          scan_usage?: Json | null
          stage_summary?: string | null
          status?: string
          submission_id?: string
          trigger?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_runs_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by_name: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by_name?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by_name?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      ai_draft_edits: {
        Row: {
          actor_name: string | null
          actor_user_id: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          edit_distance: number | null
          final_sent_text: string | null
          id: string
          latest_ai_draft: string | null
          original_draft: string
          original_instructions: string | null
          recipient_email: string | null
          recipient_name: string | null
          reviewed: boolean
          revision_instructions: NonNullable<Json>
          subject: string | null
          submission_id: string | null
          template_id: string | null
          training_notes: string | null
          was_sent: boolean
        }
        ComputedFields: never
        Insert: {
          actor_name?: string | null
          actor_user_id?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          edit_distance?: number | null
          final_sent_text?: string | null
          id?: string
          latest_ai_draft?: string | null
          original_draft: string
          original_instructions?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          reviewed?: boolean
          revision_instructions?: NonNullable<Json>
          subject?: string | null
          submission_id?: string | null
          template_id?: string | null
          training_notes?: string | null
          was_sent?: boolean
        }
        Update: {
          actor_name?: string | null
          actor_user_id?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          edit_distance?: number | null
          final_sent_text?: string | null
          id?: string
          latest_ai_draft?: string | null
          original_draft?: string
          original_instructions?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          reviewed?: boolean
          revision_instructions?: NonNullable<Json>
          subject?: string | null
          submission_id?: string | null
          template_id?: string | null
          training_notes?: string | null
          was_sent?: boolean
        }
        Relationships: []
      }
      ai_file_read_cache: {
        Row: {
          cache_key: string
          created_at: string
          file_name: string | null
          result: NonNullable<Json>
          submission_id: string | null
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          file_name?: string | null
          result: NonNullable<Json>
          submission_id?: string | null
        }
        Update: {
          cache_key?: string
          created_at?: string
          file_name?: string | null
          result?: NonNullable<Json>
          submission_id?: string | null
        }
        Relationships: []
      }
      ai_outbox: {
        Row: {
          action_id: string
          created_at: string
          id: string
          send_at: string
          sent_at: string | null
          status: string
          status_reason: string | null
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          action_id: string
          created_at?: string
          id?: string
          send_at: string
          sent_at?: string | null
          status?: string
          status_reason?: string | null
          submission_id: string
        }
        Update: {
          action_id?: string
          created_at?: string
          id?: string
          send_at?: string
          sent_at?: string | null
          status?: string
          status_reason?: string | null
          submission_id?: string
        }
        Relationships: []
      }
      ai_playbook: {
        Row: {
          change_note: string | null
          content: string
          created_at: string
          created_by_name: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          change_note?: string | null
          content: string
          created_at?: string
          created_by_name?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          version: number
        }
        Update: {
          change_note?: string | null
          content?: string
          created_at?: string
          created_by_name?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          version?: number
        }
        Relationships: []
      }
      ai_record_memory: {
        Row: {
          due_at: string | null
          fingerprint: Json | null
          history: NonNullable<Json>
          last_full_review_at: string | null
          last_route: string | null
          last_run_id: string | null
          next_if_silent: string | null
          reminder_count: number
          submission_id: string
          summary: string
          suspect_problem: boolean
          updated_at: string
          waiting_for: string | null
        }
        ComputedFields: never
        Insert: {
          due_at?: string | null
          fingerprint?: Json | null
          history?: NonNullable<Json>
          last_full_review_at?: string | null
          last_route?: string | null
          last_run_id?: string | null
          next_if_silent?: string | null
          reminder_count?: number
          submission_id: string
          summary?: string
          suspect_problem?: boolean
          updated_at?: string
          waiting_for?: string | null
        }
        Update: {
          due_at?: string | null
          fingerprint?: Json | null
          history?: NonNullable<Json>
          last_full_review_at?: string | null
          last_route?: string | null
          last_run_id?: string | null
          next_if_silent?: string | null
          reminder_count?: number
          submission_id?: string
          summary?: string
          suspect_problem?: boolean
          updated_at?: string
          waiting_for?: string | null
        }
        Relationships: []
      }
      ai_research_cache: {
        Row: {
          created_at: string
          fingerprint: string
          research: NonNullable<Json>
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fingerprint: string
          research: NonNullable<Json>
          submission_id: string
        }
        Update: {
          created_at?: string
          fingerprint?: string
          research?: NonNullable<Json>
          submission_id?: string
        }
        Relationships: []
      }
      ai_review_queue: {
        Row: {
          requested_at: string
          submission_id: string
          trigger: string | null
        }
        ComputedFields: never
        Insert: {
          requested_at?: string
          submission_id: string
          trigger?: string | null
        }
        Update: {
          requested_at?: string
          submission_id?: string
          trigger?: string | null
        }
        Relationships: []
      }
      automation_job_state: {
        Row: {
          consecutive_rate_limits: number
          job_name: string
          last_completed_at: string | null
          last_started_at: string | null
          lease_until: string | null
          locked_by: string | null
          pause_reason: string | null
          status: string
          trigger_secret: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consecutive_rate_limits?: number
          job_name: string
          last_completed_at?: string | null
          last_started_at?: string | null
          lease_until?: string | null
          locked_by?: string | null
          pause_reason?: string | null
          status?: string
          trigger_secret?: string
          updated_at?: string
        }
        Update: {
          consecutive_rate_limits?: number
          job_name?: string
          last_completed_at?: string | null
          last_started_at?: string | null
          lease_until?: string | null
          locked_by?: string | null
          pause_reason?: string | null
          status?: string
          trigger_secret?: string
          updated_at?: string
        }
        Relationships: []
      }
      buyer_ai_drafts: {
        Row: {
          body: string | null
          context_key: string | null
          created_at: string
          decided_at: string | null
          decided_by_name: string | null
          decided_by_user_id: string | null
          decision_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          error: string | null
          excluded_listing_ids: string[]
          id: string
          inventory_snapshot: NonNullable<Json>
          owner_alerted_at: string | null
          reason: string | null
          status: string
          subject: string | null
          submission_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          context_key?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by_name?: string | null
          decided_by_user_id?: string | null
          decision_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          error?: string | null
          excluded_listing_ids?: string[]
          id?: string
          inventory_snapshot?: NonNullable<Json>
          owner_alerted_at?: string | null
          reason?: string | null
          status?: string
          subject?: string | null
          submission_id: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          context_key?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by_name?: string | null
          decided_by_user_id?: string | null
          decision_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          error?: string | null
          excluded_listing_ids?: string[]
          id?: string
          inventory_snapshot?: NonNullable<Json>
          owner_alerted_at?: string | null
          reason?: string | null
          status?: string
          subject?: string | null
          submission_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "buyer_ai_drafts_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: true
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      buyer_opening_events: {
        Row: {
          created_at: string
          milestone: string
          version: string
          visitor: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          milestone: string
          version: string
          visitor: string
        }
        Update: {
          created_at?: string
          milestone?: string
          version?: string
          visitor?: string
        }
        Relationships: []
      }
      buyer_recommendations: {
        Row: {
          asking_price: number | null
          buyer_response: string | null
          cemetery: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          listing_id: string
          notes: string | null
          plot_type: string | null
          responded_at: string | null
          sent_at: string
          sent_by_name: string | null
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          asking_price?: number | null
          buyer_response?: string | null
          cemetery?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          listing_id: string
          notes?: string | null
          plot_type?: string | null
          responded_at?: string | null
          sent_at?: string
          sent_by_name?: string | null
          submission_id: string
        }
        Update: {
          asking_price?: number | null
          buyer_response?: string | null
          cemetery?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          listing_id?: string
          notes?: string | null
          plot_type?: string | null
          responded_at?: string | null
          sent_at?: string
          sent_by_name?: string | null
          submission_id?: string
        }
        Relationships: []
      }
      buyer_want_alerts: {
        Row: {
          ai_verdict: string | null
          created_at: string
          deleted_at: string | null
          dismissed_at: string | null
          dismissed_by_name: string | null
          feedback: string | null
          feedback_verdict: string | null
          fit: string
          id: string
          investigated_at: string | null
          investigation: Json | null
          offer_summary: string | null
          reason: string
          seller_id: string
          submission_id: string
          want_id: string
        }
        ComputedFields: never
        Insert: {
          ai_verdict?: string | null
          created_at?: string
          deleted_at?: string | null
          dismissed_at?: string | null
          dismissed_by_name?: string | null
          feedback?: string | null
          feedback_verdict?: string | null
          fit?: string
          id?: string
          investigated_at?: string | null
          investigation?: Json | null
          offer_summary?: string | null
          reason: string
          seller_id: string
          submission_id: string
          want_id: string
        }
        Update: {
          ai_verdict?: string | null
          created_at?: string
          deleted_at?: string | null
          dismissed_at?: string | null
          dismissed_by_name?: string | null
          feedback?: string | null
          feedback_verdict?: string | null
          fit?: string
          id?: string
          investigated_at?: string | null
          investigation?: Json | null
          offer_summary?: string | null
          reason?: string
          seller_id?: string
          submission_id?: string
          want_id?: string
        }
        Relationships: []
      }
      buyer_wants: {
        Row: {
          buyer_words: string | null
          checked_until: string
          confidence: string | null
          created_at: string
          criteria: NonNullable<Json>
          deleted_at: string | null
          edited_by_name: string | null
          id: string
          source_at: string | null
          source_email_id: string | null
          staff_edited: boolean
          status: string
          submission_id: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_words?: string | null
          checked_until?: string
          confidence?: string | null
          created_at?: string
          criteria?: NonNullable<Json>
          deleted_at?: string | null
          edited_by_name?: string | null
          id?: string
          source_at?: string | null
          source_email_id?: string | null
          staff_edited?: boolean
          status?: string
          submission_id: string
          summary?: string
          updated_at?: string
        }
        Update: {
          buyer_words?: string | null
          checked_until?: string
          confidence?: string | null
          created_at?: string
          criteria?: NonNullable<Json>
          deleted_at?: string | null
          edited_by_name?: string | null
          id?: string
          source_at?: string | null
          source_email_id?: string | null
          staff_edited?: boolean
          status?: string
          submission_id?: string
          summary?: string
          updated_at?: string
        }
        Relationships: []
      }
      ca_inventory: {
        Row: {
          area: string | null
          cemetery: string
          cemetery_key: string | null
          control_number: string | null
          county: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          discount_pct_off_retail: number | null
          id: string
          lawn_key: string | null
          location_details: string | null
          net_pct_to_owner: number | null
          net_to_owner: number | null
          notes: string | null
          owner_name: string | null
          poa_date: string | null
          price_unit: string | null
          property_type: string | null
          property_type_code: number | null
          property_type_norm: string | null
          resale_pct_of_retail: number | null
          resale_price: number | null
          retail_price: number | null
          sku: string | null
          status: string
          transfer_fee: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          cemetery: string
          cemetery_key?: never
          control_number?: string | null
          county?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          discount_pct_off_retail?: number | null
          id?: string
          lawn_key?: never
          location_details?: string | null
          net_pct_to_owner?: number | null
          net_to_owner?: number | null
          notes?: string | null
          owner_name?: string | null
          poa_date?: string | null
          price_unit?: string | null
          property_type?: string | null
          property_type_code?: number | null
          property_type_norm?: never
          resale_pct_of_retail?: number | null
          resale_price?: number | null
          retail_price?: number | null
          sku?: string | null
          status?: string
          transfer_fee?: string | null
          updated_at?: string
        }
        Update: {
          area?: string | null
          cemetery?: string
          cemetery_key?: never
          control_number?: string | null
          county?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          discount_pct_off_retail?: number | null
          id?: string
          lawn_key?: never
          location_details?: string | null
          net_pct_to_owner?: number | null
          net_to_owner?: number | null
          notes?: string | null
          owner_name?: string | null
          poa_date?: string | null
          price_unit?: string | null
          property_type?: string | null
          property_type_code?: number | null
          property_type_norm?: never
          resale_pct_of_retail?: number | null
          resale_price?: number | null
          retail_price?: number | null
          sku?: string | null
          status?: string
          transfer_fee?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ca_sold_history: {
        Row: {
          area: string | null
          cemetery: string
          cemetery_key: string | null
          control_number: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          discount_pct_off_retail: number | null
          id: string
          lawn_key: string | null
          location_details: string | null
          net_pct_to_owner: number | null
          net_to_owner: number | null
          notes: string | null
          owner_name: string | null
          poa_date: string | null
          property_type: string | null
          property_type_code: number | null
          property_type_norm: string | null
          resale_pct_of_retail: number | null
          resale_price: number | null
          retail_price: number | null
          sku: string | null
          sold_marker: string | null
          transfer_fee: string | null
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          cemetery: string
          cemetery_key?: never
          control_number?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          discount_pct_off_retail?: number | null
          id?: string
          lawn_key?: never
          location_details?: string | null
          net_pct_to_owner?: number | null
          net_to_owner?: number | null
          notes?: string | null
          owner_name?: string | null
          poa_date?: string | null
          property_type?: string | null
          property_type_code?: number | null
          property_type_norm?: never
          resale_pct_of_retail?: number | null
          resale_price?: number | null
          retail_price?: number | null
          sku?: string | null
          sold_marker?: string | null
          transfer_fee?: string | null
        }
        Update: {
          area?: string | null
          cemetery?: string
          cemetery_key?: never
          control_number?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          discount_pct_off_retail?: number | null
          id?: string
          lawn_key?: never
          location_details?: string | null
          net_pct_to_owner?: number | null
          net_to_owner?: number | null
          notes?: string | null
          owner_name?: string | null
          poa_date?: string | null
          property_type?: string | null
          property_type_code?: number | null
          property_type_norm?: never
          resale_pct_of_retail?: number | null
          resale_price?: number | null
          retail_price?: number | null
          sku?: string | null
          sold_marker?: string | null
          transfer_fee?: string | null
        }
        Relationships: []
      }
      cemetery_files: {
        Row: {
          cemetery_id: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          label: string | null
          mime_type: string | null
          uploaded_by_name: string | null
          uploaded_by_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cemetery_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          label?: string | null
          mime_type?: string | null
          uploaded_by_name?: string | null
          uploaded_by_user_id?: string | null
        }
        Update: {
          cemetery_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          label?: string | null
          mime_type?: string | null
          uploaded_by_name?: string | null
          uploaded_by_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cemetery_files_cemetery_id_fkey"
            columns: ["cemetery_id"]
            isOneToOne: false
            referencedRelation: "texas_cemeteries"
            referencedColumns: ["id"]
          },
        ]
      }
      cemetery_people: {
        Row: {
          cemetery_id: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          role: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cemetery_id: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Update: {
          cemetery_id?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cemetery_people_cemetery_id_fkey"
            columns: ["cemetery_id"]
            isOneToOne: false
            referencedRelation: "texas_cemeteries"
            referencedColumns: ["id"]
          },
        ]
      }
      cemetery_photos: {
        Row: {
          alt_text: string | null
          caption: string | null
          cemetery_name: string | null
          cemetery_slug: string | null
          city: string | null
          created_at: string
          deleted_at: string | null
          file_name: string
          file_path: string
          file_size: number | null
          folder_name: string | null
          id: string
          latitude: number | null
          longitude: number | null
          match_distance_m: number | null
          match_method: string | null
          mime_type: string | null
          status: string
          taken_at: string | null
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          caption?: string | null
          cemetery_name?: string | null
          cemetery_slug?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          folder_name?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          match_distance_m?: number | null
          match_method?: string | null
          mime_type?: string | null
          status?: string
          taken_at?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          alt_text?: string | null
          caption?: string | null
          cemetery_name?: string | null
          cemetery_slug?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          folder_name?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          match_distance_m?: number | null
          match_method?: string | null
          mime_type?: string | null
          status?: string
          taken_at?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          acceptance_channel: string | null
          accepted_quote_amount: number | null
          admin_notes: string | null
          ai_autopilot: boolean
          ai_history_summary: string | null
          ai_history_summary_through: string | null
          ai_paused_at: string | null
          ai_summary: string | null
          ai_summary_at: string | null
          ai_summary_key: string | null
          archived_at: string | null
          archived_by: string | null
          authorization_confirmed: boolean | null
          authorization_notes: string | null
          bayer_entry_id: string | null
          bluenotary_session_url: string | null
          budget: string | null
          buyer_ai_auto_reply_disabled: boolean
          buyer_fees: NonNullable<Json>
          cemetery: string | null
          cemetery_city: string | null
          cemetery_merge_history: NonNullable<Json>
          cemetery_original: string | null
          cemetery_retail: number | null
          cemetery_verified_ownership: boolean | null
          closed_at: string | null
          closed_outcome: string | null
          contracts_completed_at: string | null
          created_at: string
          custom_tag: string | null
          customer_kind: string | null
          customer_profile_id: string | null
          death_cert_on_file: boolean | null
          deed_on_file: boolean | null
          deed_owner_names: string | null
          deed_owners_status: string | null
          deleted_at: string | null
          deleted_by: string | null
          details: string | null
          document_followup_pause_reason: string | null
          document_followup_paused_at: string | null
          documents_completed_at: string | null
          documents_requested_at: string | null
          docusign_envelope_url: string | null
          docusign_sent_at: string | null
          docusign_signed_at: string | null
          docusign_status: string
          email: string | null
          form_page: string | null
          form_seconds: number | null
          gdrive_url: string | null
          gov_id_on_file: boolean | null
          handled: boolean
          handled_at: string | null
          handled_by_name: string | null
          handled_by_user_id: string | null
          id: string
          inquiry_channel: string | null
          la_countersigned_at: string | null
          la_issued_at: string | null
          la_signature_expires_at: string | null
          la_signed_at: string | null
          lawn: string | null
          list_price: number | null
          listing_live_at: string | null
          listing_number: string | null
          listing_option: string | null
          listing_paid_at: string | null
          listing_tier: string | null
          listing_url: string | null
          manual_followup: boolean
          matched_seller_ids: NonNullable<Json>
          message: string | null
          morgued_at: string | null
          multi_owner_perm_required: boolean | null
          multi_owner_perm_signed_at: string | null
          name: string | null
          needs_quote: boolean
          other_cemeteries: string[]
          ownership_answers: NonNullable<Json>
          ownership_reviewed_at: string | null
          ownership_roster: NonNullable<Json>
          ownership_type: string | null
          payment_link_sent_at: string | null
          payment_received_at: string | null
          phone: string | null
          pipeline_region: string | null
          pipeline_stage_override: string | null
          plot_count: number | null
          plot_description: string | null
          poa_notarized_at: string | null
          poa_signed_at: string | null
          prepaid_endowment_info: string | null
          property_type: string | null
          purchase_info: string | null
          quote_amount: number | null
          quote_approved_by: string | null
          quote_expires_at: string | null
          quote_message: string | null
          quote_net_amount: number | null
          quote_responded_at: string | null
          quote_response: string | null
          quote_sent_at: string | null
          quote_template: string | null
          receipt_sent_at: string | null
          region: string | null
          relationship_to_owner: string | null
          reply_dismissed_at: string | null
          reserved_at: string | null
          reserved_by_email: string | null
          reserved_by_name: string | null
          reserved_by_submission_id: string | null
          reserved_until: string | null
          section: string | null
          seller_attachments: NonNullable<Json>
          seller_payout_paid_at: string | null
          seller_payout_status: string | null
          sold_at: string | null
          sold_price: number | null
          source: string
          source_email_id: string | null
          space_numbers: string | null
          spaces: string | null
          state: string | null
          texas_details_received_at: string | null
          texas_intake_sent_at: string | null
          texas_pipeline_stage: string | null
          timeline: string | null
          transfer_fee_amount: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acceptance_channel?: string | null
          accepted_quote_amount?: number | null
          admin_notes?: string | null
          ai_autopilot?: boolean
          ai_history_summary?: string | null
          ai_history_summary_through?: string | null
          ai_paused_at?: string | null
          ai_summary?: string | null
          ai_summary_at?: string | null
          ai_summary_key?: string | null
          archived_at?: string | null
          archived_by?: string | null
          authorization_confirmed?: boolean | null
          authorization_notes?: string | null
          bayer_entry_id?: string | null
          bluenotary_session_url?: string | null
          budget?: string | null
          buyer_ai_auto_reply_disabled?: boolean
          buyer_fees?: NonNullable<Json>
          cemetery?: string | null
          cemetery_city?: string | null
          cemetery_merge_history?: NonNullable<Json>
          cemetery_original?: string | null
          cemetery_retail?: number | null
          cemetery_verified_ownership?: boolean | null
          closed_at?: string | null
          closed_outcome?: string | null
          contracts_completed_at?: string | null
          created_at?: string
          custom_tag?: string | null
          customer_kind?: string | null
          customer_profile_id?: string | null
          death_cert_on_file?: boolean | null
          deed_on_file?: boolean | null
          deed_owner_names?: string | null
          deed_owners_status?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          details?: string | null
          document_followup_pause_reason?: string | null
          document_followup_paused_at?: string | null
          documents_completed_at?: string | null
          documents_requested_at?: string | null
          docusign_envelope_url?: string | null
          docusign_sent_at?: string | null
          docusign_signed_at?: string | null
          docusign_status?: string
          email?: string | null
          form_page?: string | null
          form_seconds?: number | null
          gdrive_url?: string | null
          gov_id_on_file?: boolean | null
          handled?: boolean
          handled_at?: string | null
          handled_by_name?: string | null
          handled_by_user_id?: string | null
          id?: string
          inquiry_channel?: string | null
          la_countersigned_at?: string | null
          la_issued_at?: string | null
          la_signature_expires_at?: string | null
          la_signed_at?: string | null
          lawn?: string | null
          list_price?: number | null
          listing_live_at?: string | null
          listing_number?: string | null
          listing_option?: string | null
          listing_paid_at?: string | null
          listing_tier?: string | null
          listing_url?: string | null
          manual_followup?: boolean
          matched_seller_ids?: NonNullable<Json>
          message?: string | null
          morgued_at?: string | null
          multi_owner_perm_required?: boolean | null
          multi_owner_perm_signed_at?: string | null
          name?: string | null
          needs_quote?: boolean
          other_cemeteries?: string[]
          ownership_answers?: NonNullable<Json>
          ownership_reviewed_at?: string | null
          ownership_roster?: NonNullable<Json>
          ownership_type?: string | null
          payment_link_sent_at?: string | null
          payment_received_at?: string | null
          phone?: string | null
          pipeline_region?: string | null
          pipeline_stage_override?: string | null
          plot_count?: number | null
          plot_description?: string | null
          poa_notarized_at?: string | null
          poa_signed_at?: string | null
          prepaid_endowment_info?: string | null
          property_type?: string | null
          purchase_info?: string | null
          quote_amount?: number | null
          quote_approved_by?: string | null
          quote_expires_at?: string | null
          quote_message?: string | null
          quote_net_amount?: number | null
          quote_responded_at?: string | null
          quote_response?: string | null
          quote_sent_at?: string | null
          quote_template?: string | null
          receipt_sent_at?: string | null
          region?: string | null
          relationship_to_owner?: string | null
          reply_dismissed_at?: string | null
          reserved_at?: string | null
          reserved_by_email?: string | null
          reserved_by_name?: string | null
          reserved_by_submission_id?: string | null
          reserved_until?: string | null
          section?: string | null
          seller_attachments?: NonNullable<Json>
          seller_payout_paid_at?: string | null
          seller_payout_status?: string | null
          sold_at?: string | null
          sold_price?: number | null
          source?: string
          source_email_id?: string | null
          space_numbers?: string | null
          spaces?: string | null
          state?: string | null
          texas_details_received_at?: string | null
          texas_intake_sent_at?: string | null
          texas_pipeline_stage?: string | null
          timeline?: string | null
          transfer_fee_amount?: number | null
          updated_at?: string
        }
        Update: {
          acceptance_channel?: string | null
          accepted_quote_amount?: number | null
          admin_notes?: string | null
          ai_autopilot?: boolean
          ai_history_summary?: string | null
          ai_history_summary_through?: string | null
          ai_paused_at?: string | null
          ai_summary?: string | null
          ai_summary_at?: string | null
          ai_summary_key?: string | null
          archived_at?: string | null
          archived_by?: string | null
          authorization_confirmed?: boolean | null
          authorization_notes?: string | null
          bayer_entry_id?: string | null
          bluenotary_session_url?: string | null
          budget?: string | null
          buyer_ai_auto_reply_disabled?: boolean
          buyer_fees?: NonNullable<Json>
          cemetery?: string | null
          cemetery_city?: string | null
          cemetery_merge_history?: NonNullable<Json>
          cemetery_original?: string | null
          cemetery_retail?: number | null
          cemetery_verified_ownership?: boolean | null
          closed_at?: string | null
          closed_outcome?: string | null
          contracts_completed_at?: string | null
          created_at?: string
          custom_tag?: string | null
          customer_kind?: string | null
          customer_profile_id?: string | null
          death_cert_on_file?: boolean | null
          deed_on_file?: boolean | null
          deed_owner_names?: string | null
          deed_owners_status?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          details?: string | null
          document_followup_pause_reason?: string | null
          document_followup_paused_at?: string | null
          documents_completed_at?: string | null
          documents_requested_at?: string | null
          docusign_envelope_url?: string | null
          docusign_sent_at?: string | null
          docusign_signed_at?: string | null
          docusign_status?: string
          email?: string | null
          form_page?: string | null
          form_seconds?: number | null
          gdrive_url?: string | null
          gov_id_on_file?: boolean | null
          handled?: boolean
          handled_at?: string | null
          handled_by_name?: string | null
          handled_by_user_id?: string | null
          id?: string
          inquiry_channel?: string | null
          la_countersigned_at?: string | null
          la_issued_at?: string | null
          la_signature_expires_at?: string | null
          la_signed_at?: string | null
          lawn?: string | null
          list_price?: number | null
          listing_live_at?: string | null
          listing_number?: string | null
          listing_option?: string | null
          listing_paid_at?: string | null
          listing_tier?: string | null
          listing_url?: string | null
          manual_followup?: boolean
          matched_seller_ids?: NonNullable<Json>
          message?: string | null
          morgued_at?: string | null
          multi_owner_perm_required?: boolean | null
          multi_owner_perm_signed_at?: string | null
          name?: string | null
          needs_quote?: boolean
          other_cemeteries?: string[]
          ownership_answers?: NonNullable<Json>
          ownership_reviewed_at?: string | null
          ownership_roster?: NonNullable<Json>
          ownership_type?: string | null
          payment_link_sent_at?: string | null
          payment_received_at?: string | null
          phone?: string | null
          pipeline_region?: string | null
          pipeline_stage_override?: string | null
          plot_count?: number | null
          plot_description?: string | null
          poa_notarized_at?: string | null
          poa_signed_at?: string | null
          prepaid_endowment_info?: string | null
          property_type?: string | null
          purchase_info?: string | null
          quote_amount?: number | null
          quote_approved_by?: string | null
          quote_expires_at?: string | null
          quote_message?: string | null
          quote_net_amount?: number | null
          quote_responded_at?: string | null
          quote_response?: string | null
          quote_sent_at?: string | null
          quote_template?: string | null
          receipt_sent_at?: string | null
          region?: string | null
          relationship_to_owner?: string | null
          reply_dismissed_at?: string | null
          reserved_at?: string | null
          reserved_by_email?: string | null
          reserved_by_name?: string | null
          reserved_by_submission_id?: string | null
          reserved_until?: string | null
          section?: string | null
          seller_attachments?: NonNullable<Json>
          seller_payout_paid_at?: string | null
          seller_payout_status?: string | null
          sold_at?: string | null
          sold_price?: number | null
          source?: string
          source_email_id?: string | null
          space_numbers?: string | null
          spaces?: string | null
          state?: string | null
          texas_details_received_at?: string | null
          texas_intake_sent_at?: string | null
          texas_pipeline_stage?: string | null
          timeline?: string | null
          transfer_fee_amount?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_submissions_customer_profile_id_fkey"
            columns: ["customer_profile_id"]
            isOneToOne: false
            referencedRelation: "customer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_submissions_source_email_id_fkey"
            columns: ["source_email_id"]
            isOneToOne: false
            referencedRelation: "email_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          bluenotary_sent_at: string | null
          bluenotary_session_url: string | null
          co_owner_signature_image: string | null
          co_owner_signature_name: string | null
          completed_at: string | null
          consent_accepted_at: string | null
          countersigned_at: string | null
          countersigned_by: string | null
          countersigned_pdf_path: string | null
          countersigner_name: string | null
          countersigner_signature: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          fill_data: NonNullable<Json>
          filled_pdf_path: string | null
          id: string
          kind: Database["public"]["Enums"]["contract_kind"]
          notarized_at: string | null
          notarized_pdf_path: string | null
          principal_key: string
          sent_at: string | null
          sign_token: string | null
          sign_token_expires_at: string | null
          signature_image: string | null
          signature_initials: string | null
          signature_name: string | null
          signed_at: string | null
          signed_copy_emailed_at: string | null
          signed_hash: string | null
          signed_pdf_path: string | null
          signer_ip: string | null
          signer_user_agent: string | null
          status: Database["public"]["Enums"]["contract_status"]
          submission_id: string
          template_hash: string | null
          updated_at: string
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          bluenotary_sent_at?: string | null
          bluenotary_session_url?: string | null
          co_owner_signature_image?: string | null
          co_owner_signature_name?: string | null
          completed_at?: string | null
          consent_accepted_at?: string | null
          countersigned_at?: string | null
          countersigned_by?: string | null
          countersigned_pdf_path?: string | null
          countersigner_name?: string | null
          countersigner_signature?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          fill_data?: NonNullable<Json>
          filled_pdf_path?: string | null
          id?: string
          kind: Database["public"]["Enums"]["contract_kind"]
          notarized_at?: string | null
          notarized_pdf_path?: string | null
          principal_key?: string
          sent_at?: string | null
          sign_token?: string | null
          sign_token_expires_at?: string | null
          signature_image?: string | null
          signature_initials?: string | null
          signature_name?: string | null
          signed_at?: string | null
          signed_copy_emailed_at?: string | null
          signed_hash?: string | null
          signed_pdf_path?: string | null
          signer_ip?: string | null
          signer_user_agent?: string | null
          status?: Database["public"]["Enums"]["contract_status"]
          submission_id: string
          template_hash?: string | null
          updated_at?: string
          viewed_at?: string | null
        }
        Update: {
          bluenotary_sent_at?: string | null
          bluenotary_session_url?: string | null
          co_owner_signature_image?: string | null
          co_owner_signature_name?: string | null
          completed_at?: string | null
          consent_accepted_at?: string | null
          countersigned_at?: string | null
          countersigned_by?: string | null
          countersigned_pdf_path?: string | null
          countersigner_name?: string | null
          countersigner_signature?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          fill_data?: NonNullable<Json>
          filled_pdf_path?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["contract_kind"]
          notarized_at?: string | null
          notarized_pdf_path?: string | null
          principal_key?: string
          sent_at?: string | null
          sign_token?: string | null
          sign_token_expires_at?: string | null
          signature_image?: string | null
          signature_initials?: string | null
          signature_name?: string | null
          signed_at?: string | null
          signed_copy_emailed_at?: string | null
          signed_hash?: string | null
          signed_pdf_path?: string | null
          signer_ip?: string | null
          signer_user_agent?: string | null
          status?: Database["public"]["Enums"]["contract_status"]
          submission_id?: string
          template_hash?: string | null
          updated_at?: string
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contracts_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_activity_log: {
        Row: {
          action_summary: string
          action_type: string
          actor_name: string | null
          actor_user_id: string | null
          created_at: string
          customer_profile_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          details: Json | null
          id: string
          submission_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_summary: string
          action_type: string
          actor_name?: string | null
          actor_user_id?: string | null
          created_at?: string
          customer_profile_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          details?: Json | null
          id?: string
          submission_id?: string | null
        }
        Update: {
          action_summary?: string
          action_type?: string
          actor_name?: string | null
          actor_user_id?: string | null
          created_at?: string
          customer_profile_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          details?: Json | null
          id?: string
          submission_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_activity_log_customer_profile_id_fkey"
            columns: ["customer_profile_id"]
            isOneToOne: false
            referencedRelation: "customer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_files: {
        Row: {
          created_at: string
          customer_profile_id: string
          deleted_at: string | null
          deleted_by: string | null
          document_type: string | null
          extracted_at: string | null
          extracted_data: Json | null
          extracted_summary: string | null
          extraction_error: string | null
          extraction_status: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          mime_type: string | null
          notes: string | null
          uploaded_by_name: string | null
          uploaded_by_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_profile_id: string
          deleted_at?: string | null
          deleted_by?: string | null
          document_type?: string | null
          extracted_at?: string | null
          extracted_data?: Json | null
          extracted_summary?: string | null
          extraction_error?: string | null
          extraction_status?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          notes?: string | null
          uploaded_by_name?: string | null
          uploaded_by_user_id?: string | null
        }
        Update: {
          created_at?: string
          customer_profile_id?: string
          deleted_at?: string | null
          deleted_by?: string | null
          document_type?: string | null
          extracted_at?: string | null
          extracted_data?: Json | null
          extracted_summary?: string | null
          extraction_error?: string | null
          extraction_status?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          notes?: string | null
          uploaded_by_name?: string | null
          uploaded_by_user_id?: string | null
        }
        Relationships: []
      }
      customer_notes: {
        Row: {
          author_name: string | null
          author_user_id: string | null
          body: string
          created_at: string
          customer_profile_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          parent_note_id: string | null
          submission_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          author_user_id?: string | null
          body: string
          created_at?: string
          customer_profile_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          parent_note_id?: string | null
          submission_id?: string | null
          updated_at?: string
        }
        Update: {
          author_name?: string | null
          author_user_id?: string | null
          body?: string
          created_at?: string
          customer_profile_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          parent_note_id?: string | null
          submission_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_notes_parent_note_id_fkey"
            columns: ["parent_note_id"]
            isOneToOne: false
            referencedRelation: "customer_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_profiles: {
        Row: {
          alt_emails: string[] | null
          alt_phones: string[] | null
          created_at: string
          customer_kind: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          last_interaction_at: string | null
          lifetime_value: number | null
          pinned_notes: string | null
          primary_email: string | null
          primary_name: string | null
          primary_phone: string | null
          state_focus: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alt_emails?: string[] | null
          alt_phones?: string[] | null
          created_at?: string
          customer_kind?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          last_interaction_at?: string | null
          lifetime_value?: number | null
          pinned_notes?: string | null
          primary_email?: string | null
          primary_name?: string | null
          primary_phone?: string | null
          state_focus?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          alt_emails?: string[] | null
          alt_phones?: string[] | null
          created_at?: string
          customer_kind?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          last_interaction_at?: string | null
          lifetime_value?: number | null
          pinned_notes?: string | null
          primary_email?: string | null
          primary_name?: string | null
          primary_phone?: string | null
          state_focus?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_briefings: {
        Row: {
          briefing_date: string
          created_at: string
          html: string | null
          id: string
          is_practice: boolean
          recipients: string[]
          stats: Json | null
          summary_text: string | null
        }
        ComputedFields: never
        Insert: {
          briefing_date: string
          created_at?: string
          html?: string | null
          id?: string
          is_practice?: boolean
          recipients?: string[]
          stats?: Json | null
          summary_text?: string | null
        }
        Update: {
          briefing_date?: string
          created_at?: string
          html?: string | null
          id?: string
          is_practice?: boolean
          recipients?: string[]
          stats?: Json | null
          summary_text?: string | null
        }
        Relationships: []
      }
      email_messages: {
        Row: {
          ai_analyzed_at: string | null
          ai_draft_reply: string | null
          ai_intent: string | null
          ai_summary: string | null
          body_html: string | null
          body_text: string | null
          buyer_forwarded_at: string | null
          created_at: string
          customer_profile_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          fetched_at: string
          from_email: string
          from_name: string | null
          gmail_message_id: string
          gmail_thread_id: string | null
          id: string
          is_read: boolean
          match_confidence: string | null
          matched_submission_id: string | null
          received_at: string
          snippet: string | null
          subject: string | null
          to_email: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_analyzed_at?: string | null
          ai_draft_reply?: string | null
          ai_intent?: string | null
          ai_summary?: string | null
          body_html?: string | null
          body_text?: string | null
          buyer_forwarded_at?: string | null
          created_at?: string
          customer_profile_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          fetched_at?: string
          from_email: string
          from_name?: string | null
          gmail_message_id: string
          gmail_thread_id?: string | null
          id?: string
          is_read?: boolean
          match_confidence?: string | null
          matched_submission_id?: string | null
          received_at: string
          snippet?: string | null
          subject?: string | null
          to_email?: string | null
          updated_at?: string
        }
        Update: {
          ai_analyzed_at?: string | null
          ai_draft_reply?: string | null
          ai_intent?: string | null
          ai_summary?: string | null
          body_html?: string | null
          body_text?: string | null
          buyer_forwarded_at?: string | null
          created_at?: string
          customer_profile_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          fetched_at?: string
          from_email?: string
          from_name?: string | null
          gmail_message_id?: string
          gmail_thread_id?: string | null
          id?: string
          is_read?: boolean
          match_confidence?: string | null
          matched_submission_id?: string | null
          received_at?: string
          snippet?: string | null
          subject?: string | null
          to_email?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_messages_customer_profile_id_fkey"
            columns: ["customer_profile_id"]
            isOneToOne: false
            referencedRelation: "customer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_messages_matched_submission_id_fkey"
            columns: ["matched_submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_answers: {
        Row: {
          author_name: string
          body: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_staff: boolean
          parent_id: string | null
          question_id: string
          staff_title: string | null
          staff_user_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          body: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_staff?: boolean
          parent_id?: string | null
          question_id: string
          staff_title?: string | null
          staff_user_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_staff?: boolean
          parent_id?: string | null
          question_id?: string
          staff_title?: string | null
          staff_user_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_answers_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "forum_answers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forum_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "forum_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_post_log: {
        Row: {
          created_at: string
          id: string
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ip_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          ip_hash?: string
        }
        Relationships: []
      }
      forum_questions: {
        Row: {
          answer_count: number
          author_name: string
          body: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_staff: boolean
          last_activity_at: string
          slug: string
          staff_answered: boolean
          staff_title: string | null
          staff_user_id: string | null
          status: string
          title: string
          topic: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer_count?: number
          author_name?: string
          body?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_staff?: boolean
          last_activity_at?: string
          slug: string
          staff_answered?: boolean
          staff_title?: string | null
          staff_user_id?: string | null
          status?: string
          title: string
          topic?: string
          updated_at?: string
        }
        Update: {
          answer_count?: number
          author_name?: string
          body?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_staff?: boolean
          last_activity_at?: string
          slug?: string
          staff_answered?: boolean
          staff_title?: string | null
          staff_user_id?: string | null
          status?: string
          title?: string
          topic?: string
          updated_at?: string
        }
        Relationships: []
      }
      glendale_documents: {
        Row: {
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          name: string
          pages: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          name?: string
          pages?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          name?: string
          pages?: NonNullable<Json>
        }
        Relationships: []
      }
      glendale_scan_links: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: []
      }
      glendale_scan_uploads: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          link_id: string
          name: string
          pages: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id: string
          link_id: string
          name: string
          pages: NonNullable<Json>
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          link_id?: string
          name?: string
          pages?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "glendale_scan_uploads_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "glendale_scan_links"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_requests: {
        Row: {
          admin_response: string | null
          agent_id: string
          agent_name: string | null
          buyer_context: string | null
          cemetery: string
          created_at: string
          id: string
          notes: string | null
          priority: string
          property_type: string | null
          resolved_at: string | null
          resolved_by_user_id: string | null
          section: string | null
          spaces: number | null
          status: string
          target_price: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_response?: string | null
          agent_id: string
          agent_name?: string | null
          buyer_context?: string | null
          cemetery: string
          created_at?: string
          id?: string
          notes?: string | null
          priority?: string
          property_type?: string | null
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          section?: string | null
          spaces?: number | null
          status?: string
          target_price?: number | null
          updated_at?: string
        }
        Update: {
          admin_response?: string | null
          agent_id?: string
          agent_name?: string | null
          buyer_context?: string | null
          cemetery?: string
          created_at?: string
          id?: string
          notes?: string | null
          priority?: string
          property_type?: string | null
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          section?: string | null
          spaces?: number | null
          status?: string
          target_price?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      listings: {
        Row: {
          asking_price: number | null
          cemetery: string
          city: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          cost_price: number | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          id: string
          photos: string[] | null
          plot_type: string
          profit: number | null
          section: string
          spaces: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          asking_price?: number | null
          cemetery: string
          city: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cost_price?: number | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          id?: string
          photos?: string[] | null
          plot_type: string
          profit?: number | null
          section: string
          spaces?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          asking_price?: number | null
          cemetery?: string
          city?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cost_price?: number | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          id?: string
          photos?: string[] | null
          plot_type?: string
          profit?: number | null
          section?: string
          spaces?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      marketing_campaigns: {
        Row: {
          body_overrides: NonNullable<Json>
          brand: Database["public"]["Enums"]["marketing_brand"]
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          from_email: string
          from_name: string
          id: string
          name: string
          preheader: string | null
          reply_to: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["marketing_campaign_status"]
          subject: string
          template_key: string
          total_bounced: number
          total_clicked: number
          total_failed: number
          total_opened: number
          total_recipients: number
          total_sent: number
          total_unsubscribed: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_overrides?: NonNullable<Json>
          brand: Database["public"]["Enums"]["marketing_brand"]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          from_email: string
          from_name: string
          id?: string
          name: string
          preheader?: string | null
          reply_to?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["marketing_campaign_status"]
          subject: string
          template_key: string
          total_bounced?: number
          total_clicked?: number
          total_failed?: number
          total_opened?: number
          total_recipients?: number
          total_sent?: number
          total_unsubscribed?: number
          updated_at?: string
        }
        Update: {
          body_overrides?: NonNullable<Json>
          brand?: Database["public"]["Enums"]["marketing_brand"]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          from_email?: string
          from_name?: string
          id?: string
          name?: string
          preheader?: string | null
          reply_to?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["marketing_campaign_status"]
          subject?: string
          template_key?: string
          total_bounced?: number
          total_clicked?: number
          total_failed?: number
          total_opened?: number
          total_recipients?: number
          total_sent?: number
          total_unsubscribed?: number
          updated_at?: string
        }
        Relationships: []
      }
      marketing_contacts: {
        Row: {
          bounced_at: string | null
          brand: Database["public"]["Enums"]["marketing_brand"]
          city: string | null
          company: string | null
          complained_at: string | null
          created_at: string
          csv_batch_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string
          extra: NonNullable<Json>
          first_name: string | null
          id: string
          last_name: string | null
          last_sent_at: string | null
          phone: string | null
          source: string
          state: string | null
          unsubscribed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bounced_at?: string | null
          brand: Database["public"]["Enums"]["marketing_brand"]
          city?: string | null
          company?: string | null
          complained_at?: string | null
          created_at?: string
          csv_batch_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email: string
          extra?: NonNullable<Json>
          first_name?: string | null
          id?: string
          last_name?: string | null
          last_sent_at?: string | null
          phone?: string | null
          source?: string
          state?: string | null
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Update: {
          bounced_at?: string | null
          brand?: Database["public"]["Enums"]["marketing_brand"]
          city?: string | null
          company?: string | null
          complained_at?: string | null
          created_at?: string
          csv_batch_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string
          extra?: NonNullable<Json>
          first_name?: string | null
          id?: string
          last_name?: string | null
          last_sent_at?: string | null
          phone?: string | null
          source?: string
          state?: string | null
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      marketing_sends: {
        Row: {
          bounced_at: string | null
          brand: Database["public"]["Enums"]["marketing_brand"]
          campaign_id: string
          clicked_at: string | null
          complained_at: string | null
          contact_id: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          email: string
          error: string | null
          id: string
          opened_at: string | null
          resend_email_id: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["marketing_send_status"]
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          bounced_at?: string | null
          brand: Database["public"]["Enums"]["marketing_brand"]
          campaign_id: string
          clicked_at?: string | null
          complained_at?: string | null
          contact_id?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          email: string
          error?: string | null
          id?: string
          opened_at?: string | null
          resend_email_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["marketing_send_status"]
          unsubscribed_at?: string | null
        }
        Update: {
          bounced_at?: string | null
          brand?: Database["public"]["Enums"]["marketing_brand"]
          campaign_id?: string
          clicked_at?: string | null
          complained_at?: string | null
          contact_id?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string
          error?: string | null
          id?: string
          opened_at?: string | null
          resend_email_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["marketing_send_status"]
          unsubscribed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_sends_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_sends_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "marketing_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_unsubscribe_tokens: {
        Row: {
          brand: Database["public"]["Enums"]["marketing_brand"]
          campaign_id: string | null
          contact_id: string | null
          created_at: string
          email: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          brand: Database["public"]["Enums"]["marketing_brand"]
          campaign_id?: string | null
          contact_id?: string | null
          created_at?: string
          email: string
          token: string
          used_at?: string | null
        }
        Update: {
          brand?: Database["public"]["Enums"]["marketing_brand"]
          campaign_id?: string | null
          contact_id?: string | null
          created_at?: string
          email?: string
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_unsubscribe_tokens_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_unsubscribe_tokens_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "marketing_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      mortuaries: {
        Row: {
          address: string | null
          also_known_as: string | null
          brand: string
          city: string | null
          contact_note: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          email_status: string | null
          email2: string | null
          fax: string | null
          flags: string | null
          group_name: string | null
          id: string
          latitude: number | null
          location_precision: string | null
          longitude: number | null
          metro: string | null
          name: string
          named_staff: string | null
          notes: string | null
          owner_contact: string | null
          phone: string | null
          region: string | null
          research_notes: string | null
          source: string | null
          standing: string
          updated_at: string
          website: string | null
          zip: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          also_known_as?: string | null
          brand?: string
          city?: string | null
          contact_note?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          email_status?: string | null
          email2?: string | null
          fax?: string | null
          flags?: string | null
          group_name?: string | null
          id?: string
          latitude?: number | null
          location_precision?: string | null
          longitude?: number | null
          metro?: string | null
          name: string
          named_staff?: string | null
          notes?: string | null
          owner_contact?: string | null
          phone?: string | null
          region?: string | null
          research_notes?: string | null
          source?: string | null
          standing?: string
          updated_at?: string
          website?: string | null
          zip?: string | null
        }
        Update: {
          address?: string | null
          also_known_as?: string | null
          brand?: string
          city?: string | null
          contact_note?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          email_status?: string | null
          email2?: string | null
          fax?: string | null
          flags?: string | null
          group_name?: string | null
          id?: string
          latitude?: number | null
          location_precision?: string | null
          longitude?: number | null
          metro?: string | null
          name?: string
          named_staff?: string | null
          notes?: string | null
          owner_contact?: string | null
          phone?: string | null
          region?: string | null
          research_notes?: string | null
          source?: string | null
          standing?: string
          updated_at?: string
          website?: string | null
          zip?: string | null
        }
        Relationships: []
      }
      mortuary_contacts: {
        Row: {
          card_path: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          id: string
          mortuary_id: string
          name: string
          notes: string | null
          phone: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_path?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string
          mortuary_id: string
          name: string
          notes?: string | null
          phone?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          card_path?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string
          mortuary_id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mortuary_contacts_mortuary_id_fkey"
            columns: ["mortuary_id"]
            isOneToOne: false
            referencedRelation: "mortuaries"
            referencedColumns: ["id"]
          },
        ]
      }
      mortuary_photos: {
        Row: {
          caption: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          mortuary_id: string
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          mortuary_id: string
          storage_path: string
          updated_at?: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          mortuary_id?: string
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mortuary_photos_mortuary_id_fkey"
            columns: ["mortuary_id"]
            isOneToOne: false
            referencedRelation: "mortuaries"
            referencedColumns: ["id"]
          },
        ]
      }
      mortuary_scan_links: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          mortuary_id: string
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          mortuary_id: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          mortuary_id?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "mortuary_scan_links_mortuary_id_fkey"
            columns: ["mortuary_id"]
            isOneToOne: false
            referencedRelation: "mortuaries"
            referencedColumns: ["id"]
          },
        ]
      }
      mortuary_visits: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          met_by: string
          mortuary_id: string
          next_step: string | null
          people_met: string | null
          summary: string
          updated_at: string
          visited_on: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          met_by: string
          mortuary_id: string
          next_step?: string | null
          people_met?: string | null
          summary: string
          updated_at?: string
          visited_on: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          met_by?: string
          mortuary_id?: string
          next_step?: string | null
          people_met?: string | null
          summary?: string
          updated_at?: string
          visited_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "mortuary_visits_mortuary_id_fkey"
            columns: ["mortuary_id"]
            isOneToOne: false
            referencedRelation: "mortuaries"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount_cents: number
          checkout_url: string | null
          created_at: string
          created_by_name: string | null
          created_by_user_id: string | null
          currency: string
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          dispute_status: string | null
          environment: string
          id: string
          kind: string
          metadata: Json | null
          paid_at: string | null
          recipient_email: string | null
          recipient_name: string | null
          refund_amount_cents: number | null
          refunded_at: string | null
          status: string
          stripe_charge_id: string | null
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          submission_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          checkout_url?: string | null
          created_at?: string
          created_by_name?: string | null
          created_by_user_id?: string | null
          currency?: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          dispute_status?: string | null
          environment?: string
          id?: string
          kind: string
          metadata?: Json | null
          paid_at?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          refund_amount_cents?: number | null
          refunded_at?: string | null
          status?: string
          stripe_charge_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          submission_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          checkout_url?: string | null
          created_at?: string
          created_by_name?: string | null
          created_by_user_id?: string | null
          currency?: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          dispute_status?: string | null
          environment?: string
          id?: string
          kind?: string
          metadata?: Json | null
          paid_at?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          refund_amount_cents?: number | null
          refunded_at?: string | null
          status?: string
          stripe_charge_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          submission_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      plot_reservations: {
        Row: {
          agent_id: string
          commission_amount: number | null
          commission_status: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          expires_at: string
          id: string
          listing_id: string
          notes: string | null
          reserved_at: string
          showing_date: string
          showing_time: string
          sold_price: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          commission_amount?: number | null
          commission_status?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          expires_at?: string
          id?: string
          listing_id: string
          notes?: string | null
          reserved_at?: string
          showing_date: string
          showing_time: string
          sold_price?: number | null
          status?: string
        }
        Update: {
          agent_id?: string
          commission_amount?: number | null
          commission_status?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          expires_at?: string
          id?: string
          listing_id?: string
          notes?: string | null
          reserved_at?: string
          showing_date?: string
          showing_time?: string
          sold_price?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "plot_reservations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plot_reservations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_internal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plot_reservations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "public_listing_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      poa_records: {
        Row: {
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          delivery_method: string | null
          id: string
          issued_at: string | null
          mailed_at: string | null
          notarized_at: string | null
          notes: string | null
          owner_name: string
          poa_type: string
          relation: string | null
          returned_at: string | null
          status: string
          submission_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          delivery_method?: string | null
          id?: string
          issued_at?: string | null
          mailed_at?: string | null
          notarized_at?: string | null
          notes?: string | null
          owner_name: string
          poa_type?: string
          relation?: string | null
          returned_at?: string | null
          status?: string
          submission_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          delivery_method?: string | null
          id?: string
          issued_at?: string | null
          mailed_at?: string | null
          notarized_at?: string | null
          notes?: string | null
          owner_name?: string
          poa_type?: string
          relation?: string | null
          returned_at?: string | null
          status?: string
          submission_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      price_sheet_links: {
        Row: {
          created_at: string
          id: string
          label: string
          revoked_at: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          revoked_at?: string | null
          token?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          revoked_at?: string | null
          token?: string
        }
        Relationships: []
      }
      price_sheet_refs: {
        Row: {
          created_at: string
          created_by: string | null
          ref: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ref: string
          submission_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ref?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_sheet_refs_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: true
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          forum_name: string | null
          forum_title: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          forum_name?: string | null
          forum_title?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          forum_name?: string | null
          forum_title?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      purchase_agreements: {
        Row: {
          buyer_signature: Json | null
          buyer_signed_at: string | null
          buyer_submission_id: string
          countersignature: Json | null
          countersigned_at: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          document_hash: string | null
          events: NonNullable<Json>
          fields: NonNullable<Json>
          id: string
          paid_at: string | null
          payment_transaction_id: string | null
          payment_url: string | null
          seller_submission_id: string
          sent_at: string | null
          sign_token: string | null
          signed_pdf_path: string | null
          status: string
          terms_version: string
          updated_at: string
          viewed_at: string | null
          void_reason: string | null
          voided_at: string | null
        }
        ComputedFields: never
        Insert: {
          buyer_signature?: Json | null
          buyer_signed_at?: string | null
          buyer_submission_id: string
          countersignature?: Json | null
          countersigned_at?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          document_hash?: string | null
          events?: NonNullable<Json>
          fields?: NonNullable<Json>
          id?: string
          paid_at?: string | null
          payment_transaction_id?: string | null
          payment_url?: string | null
          seller_submission_id: string
          sent_at?: string | null
          sign_token?: string | null
          signed_pdf_path?: string | null
          status?: string
          terms_version?: string
          updated_at?: string
          viewed_at?: string | null
          void_reason?: string | null
          voided_at?: string | null
        }
        Update: {
          buyer_signature?: Json | null
          buyer_signed_at?: string | null
          buyer_submission_id?: string
          countersignature?: Json | null
          countersigned_at?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          document_hash?: string | null
          events?: NonNullable<Json>
          fields?: NonNullable<Json>
          id?: string
          paid_at?: string | null
          payment_transaction_id?: string | null
          payment_url?: string | null
          seller_submission_id?: string
          sent_at?: string | null
          sign_token?: string | null
          signed_pdf_path?: string | null
          status?: string
          terms_version?: string
          updated_at?: string
          viewed_at?: string | null
          void_reason?: string | null
          voided_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_agreements_buyer_submission_id_fkey"
            columns: ["buyer_submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_agreements_seller_submission_id_fkey"
            columns: ["seller_submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_estimates: {
        Row: {
          ai_cost_estimate_usd: number | null
          ai_explanation: string | null
          ai_model_used: string | null
          cemetery: string
          cemetery_key: string | null
          closest_comp: Json | null
          comp_count: number | null
          confidence_label: string | null
          confidence_score: number | null
          created_at: string
          customer_profile_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          estimated_high: number | null
          estimated_low: number | null
          estimated_mid: number | null
          generated_by_name: string | null
          generated_by_user_id: string | null
          id: string
          lawn: string | null
          lawn_key: string | null
          outcome: string | null
          outcome_amount: number | null
          outcome_at: string | null
          property_type: string | null
          property_type_norm: string | null
          request_details: string | null
          spaces: number | null
          state: string | null
          submission_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_cost_estimate_usd?: number | null
          ai_explanation?: string | null
          ai_model_used?: string | null
          cemetery: string
          cemetery_key?: never
          closest_comp?: Json | null
          comp_count?: number | null
          confidence_label?: string | null
          confidence_score?: number | null
          created_at?: string
          customer_profile_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          estimated_high?: number | null
          estimated_low?: number | null
          estimated_mid?: number | null
          generated_by_name?: string | null
          generated_by_user_id?: string | null
          id?: string
          lawn?: string | null
          lawn_key?: never
          outcome?: string | null
          outcome_amount?: number | null
          outcome_at?: string | null
          property_type?: string | null
          property_type_norm?: never
          request_details?: string | null
          spaces?: number | null
          state?: string | null
          submission_id?: string | null
          updated_at?: string
        }
        Update: {
          ai_cost_estimate_usd?: number | null
          ai_explanation?: string | null
          ai_model_used?: string | null
          cemetery?: string
          cemetery_key?: never
          closest_comp?: Json | null
          comp_count?: number | null
          confidence_label?: string | null
          confidence_score?: number | null
          created_at?: string
          customer_profile_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          estimated_high?: number | null
          estimated_low?: number | null
          estimated_mid?: number | null
          generated_by_name?: string | null
          generated_by_user_id?: string | null
          id?: string
          lawn?: string | null
          lawn_key?: never
          outcome?: string | null
          outcome_amount?: number | null
          outcome_at?: string | null
          property_type?: string | null
          property_type_norm?: never
          request_details?: string | null
          spaces?: number | null
          state?: string | null
          submission_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_estimates_customer_profile_id_fkey"
            columns: ["customer_profile_id"]
            isOneToOne: false
            referencedRelation: "customer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_revisions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by_name: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          new_amount: number
          prior_amount: number | null
          reason: string | null
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by_name?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          new_amount: number
          prior_amount?: number | null
          reason?: string | null
          submission_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by_name?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          new_amount?: number
          prior_amount?: number | null
          reason?: string | null
          submission_id?: string
        }
        Relationships: []
      }
      record_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          new_data: Json | null
          old_data: Json | null
          op: string
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          op: string
          record_id?: string | null
          table_name: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          op?: string
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      reminder_log: {
        Row: {
          attempted_at: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          error_code: string | null
          error_message: string | null
          id: string
          idempotency_key: string | null
          missing_items: NonNullable<Json>
          notes: string | null
          provider_message_id: string | null
          reminder_type: string
          sent_at: string
          sent_via: string
          status: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          error_code?: string | null
          error_message?: string | null
          id?: string
          idempotency_key?: string | null
          missing_items?: NonNullable<Json>
          notes?: string | null
          provider_message_id?: string | null
          reminder_type: string
          sent_at?: string
          sent_via?: string
          status?: string
          submission_id: string
        }
        Update: {
          attempted_at?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          error_code?: string | null
          error_message?: string | null
          id?: string
          idempotency_key?: string | null
          missing_items?: NonNullable<Json>
          notes?: string | null
          provider_message_id?: string | null
          reminder_type?: string
          sent_at?: string
          sent_via?: string
          status?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_log_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          agent_id: string
          commission_amount: number | null
          commission_status: string
          cost_price: number | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          listing_id: string
          profit: number | null
          reservation_id: string | null
          sold_at: string
          sold_price: number
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          commission_amount?: number | null
          commission_status?: string
          cost_price?: number | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          listing_id: string
          profit?: number | null
          reservation_id?: string | null
          sold_at?: string
          sold_price: number
        }
        Update: {
          agent_id?: string
          commission_amount?: number | null
          commission_status?: string
          cost_price?: number | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          listing_id?: string
          profit?: number | null
          reservation_id?: string | null
          sold_at?: string
          sold_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_internal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "public_listing_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "plot_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      scam_experience_reports: {
        Row: {
          company: string | null
          consent_publish: boolean
          created_at: string
          deleted_at: string | null
          email: string | null
          id: string
          role: string
          story: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          consent_publish?: boolean
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          role: string
          story: string
        }
        Update: {
          company?: string | null
          consent_publish?: boolean
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          role?: string
          story?: string
        }
        Relationships: []
      }
      submission_documents: {
        Row: {
          copy_verified_at: string | null
          copy_verified_by: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          doc_code: string | null
          document_type: string
          file_url: string | null
          file_urls: string[]
          id: string
          issued_by_us: boolean
          label: string
          manual_override: string | null
          needs_notary: boolean
          notes: string | null
          person_name: string | null
          person_role: string | null
          received_at: string | null
          requested_at: string | null
          required_state: string
          sort_order: number
          status: string
          statute_ref: string | null
          submission_id: string
          updated_at: string
          why: string | null
        }
        ComputedFields: never
        Insert: {
          copy_verified_at?: string | null
          copy_verified_by?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          doc_code?: string | null
          document_type: string
          file_url?: string | null
          file_urls?: string[]
          id?: string
          issued_by_us?: boolean
          label: string
          manual_override?: string | null
          needs_notary?: boolean
          notes?: string | null
          person_name?: string | null
          person_role?: string | null
          received_at?: string | null
          requested_at?: string | null
          required_state?: string
          sort_order?: number
          status?: string
          statute_ref?: string | null
          submission_id: string
          updated_at?: string
          why?: string | null
        }
        Update: {
          copy_verified_at?: string | null
          copy_verified_by?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          doc_code?: string | null
          document_type?: string
          file_url?: string | null
          file_urls?: string[]
          id?: string
          issued_by_us?: boolean
          label?: string
          manual_override?: string | null
          needs_notary?: boolean
          notes?: string | null
          person_name?: string | null
          person_role?: string | null
          received_at?: string | null
          requested_at?: string | null
          required_state?: string
          sort_order?: number
          status?: string
          statute_ref?: string | null
          submission_id?: string
          updated_at?: string
          why?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "submission_documents_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      submission_views: {
        Row: {
          deleted_at: string | null
          deleted_by: string | null
          id: string
          submission_id: string
          user_id: string
          user_name: string | null
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          submission_id: string
          user_id: string
          user_name?: string | null
          viewed_at?: string
        }
        Update: {
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          submission_id?: string
          user_id?: string
          user_name?: string | null
          viewed_at?: string
        }
        Relationships: []
      }
      team_tasks: {
        Row: {
          assigned_name: string | null
          assigned_to: string | null
          created_at: string
          created_by: string | null
          created_by_name: string | null
          deleted_at: string | null
          deleted_by: string | null
          detail: string | null
          done: boolean
          done_at: string | null
          done_by_name: string | null
          due_date: string | null
          id: string
          priority: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_name?: string | null
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          detail?: string | null
          done?: boolean
          done_at?: string | null
          done_by_name?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          assigned_name?: string | null
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          detail?: string | null
          done?: boolean
          done_at?: string | null
          done_by_name?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      texas_cemeteries: {
        Row: {
          address: string | null
          auto_created: boolean
          canonical_name: string | null
          city: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          county: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          doc_rules: NonNullable<Json>
          endowment_notes: string | null
          geocoded_at: string | null
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          notes: string | null
          process_info: string | null
          region: string | null
          sections: NonNullable<Json>
          transfer_fee: number | null
          typical_prices: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          auto_created?: boolean
          canonical_name?: never
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          county?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          doc_rules?: NonNullable<Json>
          endowment_notes?: string | null
          geocoded_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          notes?: string | null
          process_info?: string | null
          region?: string | null
          sections?: NonNullable<Json>
          transfer_fee?: number | null
          typical_prices?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          auto_created?: boolean
          canonical_name?: never
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          county?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          doc_rules?: NonNullable<Json>
          endowment_notes?: string | null
          geocoded_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          notes?: string | null
          process_info?: string | null
          region?: string | null
          sections?: NonNullable<Json>
          transfer_fee?: number | null
          typical_prices?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link_url: string | null
          read_at: string | null
          sender_id: string | null
          source_id: string | null
          source_type: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link_url?: string | null
          read_at?: string | null
          sender_id?: string | null
          source_id?: string | null
          source_type?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link_url?: string | null
          read_at?: string | null
          sender_id?: string | null
          source_id?: string | null
          source_type?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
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
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      buyer_opening_results: {
        Row: {
          answered: number | null
          completed: number | null
          completion_percent: number | null
          version: string | null
          visitors: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      listings_internal: {
        Row: {
          asking_price: number | null
          cemetery: string | null
          city: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          cost_price: number | null
          created_at: string | null
          description: string | null
          id: string | null
          photos: string[] | null
          plot_type: string | null
          profit: number | null
          section: string | null
          spaces: number | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          asking_price?: number | null
          cemetery?: string | null
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          photos?: string[] | null
          plot_type?: string | null
          profit?: number | null
          section?: string | null
          spaces?: number | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          asking_price?: number | null
          cemetery?: string | null
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          photos?: string[] | null
          plot_type?: string | null
          profit?: number | null
          section?: string | null
          spaces?: number | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      public_listing_cards: {
        Row: {
          cemetery: string | null
          city: string | null
          created_at: string | null
          id: string | null
          plot_type: string | null
          section: string | null
          spaces: number | null
        }
        ComputedFields: never
        Insert: {
          cemetery?: string | null
          city?: string | null
          created_at?: string | null
          id?: string | null
          plot_type?: string | null
          section?: string | null
          spaces?: number | null
        }
        Update: {
          cemetery?: string | null
          city?: string | null
          created_at?: string | null
          id?: string | null
          plot_type?: string | null
          section?: string | null
          spaces?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      canonical_cemetery: { Args: { name: string }; Returns: string }
      canonical_property_type: { Args: { pt: string }; Returns: string }
      cemetery_demand_bands: {
        Args: Record<PropertyKey, never>
        Returns: {
          band: number
          cemetery_key: string
        }[]
      }
      cemetery_match_key: {
        Args: { _city: string; _name: string }
        Returns: string
      }
      claim_automation_job: {
        Args: { _job_name: string; _lease_seconds?: number; _run_id: string }
        Returns: boolean
      }
      featured_plot_rows_internal: {
        Args: Record<PropertyKey, never>
        Returns: {
          cemetery: string
          city: string
          created_at: string
          id: string
          plot_type: string
          section: string
          spaces: number
        }[]
      }
      get_listings_with_internal: {
        Args: Record<PropertyKey, never>
        Returns: {
          asking_price: number | null
          cemetery: string
          city: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          cost_price: number | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          id: string
          photos: string[] | null
          plot_type: string
          profit: number | null
          section: string
          spaces: number
          status: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "listings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_buy_price_guide: {
        Args: Record<PropertyKey, never>
        Returns: {
          below_cemetery_percent: number
          cemetery: string
          city: string
          listings: number
          spaces: number
          typical_high: number
          typical_low: number
        }[]
      }
      get_public_featured_plot_ranges: {
        Args: Record<PropertyKey, never>
        Returns: {
          cemetery: string
          city: string
          created_at: string
          id: string
          plot_type: string
          resale_high: number
          resale_low: number
          retail_high: number
          retail_low: number
          section: string
          spaces: number
        }[]
      }
      get_public_featured_plots: {
        Args: Record<PropertyKey, never>
        Returns: {
          cemetery: string
          city: string
          created_at: string
          id: string
          plot_type: string
          section: string
          spaces: number
        }[]
      }
      get_public_shopfront_plots: {
        Args: Record<PropertyKey, never>
        Returns: {
          cemetery: string
          city: string
          id: string
          is_featured: boolean
          savings_percent: number
          section: string
          spaces: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      notification_group: { Args: { _source_type: string }; Returns: string }
      notify_staff: {
        Args: {
          _body: string
          _source_type: string
          _submission_id: string
          _title: string
        }
        Returns: undefined
      }
      opaque_listing_ref: { Args: { _id: string }; Returns: string }
      record_buyer_opening: {
        Args: { p_milestone: string; p_version: string; p_visitor: string }
        Returns: undefined
      }
      release_automation_job: {
        Args: { _completed?: boolean; _job_name: string; _run_id: string }
        Returns: undefined
      }
      shopfront_lawn_label: { Args: { value: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user" | "agent" | "staff"
      contract_kind:
        | "listing_agreement"
        | "poa"
        | "affidavit_heirship"
        | "spousal_consent"
      contract_status:
        | "draft"
        | "sent"
        | "viewed"
        | "signed"
        | "notarized"
        | "completed"
        | "void"
      marketing_brand: "texas" | "bayer"
      marketing_campaign_status: "draft" | "sending" | "sent" | "failed"
      marketing_send_status:
        | "pending"
        | "sent"
        | "failed"
        | "bounced"
        | "complained"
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
      app_role: ["admin", "user", "agent", "staff"],
      contract_kind: [
        "listing_agreement",
        "poa",
        "affidavit_heirship",
        "spousal_consent",
      ],
      contract_status: [
        "draft",
        "sent",
        "viewed",
        "signed",
        "notarized",
        "completed",
        "void",
      ],
      marketing_brand: ["texas", "bayer"],
      marketing_campaign_status: ["draft", "sending", "sent", "failed"],
      marketing_send_status: [
        "pending",
        "sent",
        "failed",
        "bounced",
        "complained",
      ],
    },
  },
} as const

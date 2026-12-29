// Auto-generated from Supabase project wphmeryxmfdxovvnichm.
// To regenerate after schema changes, use the Supabase MCP tool
// generate_typescript_types (or `supabase gen types typescript`) and replace this
// file WHOLESALE — do not hand-edit, it breaks the typed client (tables infer to `never`).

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
      assignments: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_required: boolean
          lesson_id: string
          requires_approval: boolean
          rubric_json: Json | null
          title: string
          type: Database["public"]["Enums"]["assignment_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_required?: boolean
          lesson_id: string
          requires_approval?: boolean
          rubric_json?: Json | null
          title: string
          type: Database["public"]["Enums"]["assignment_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_required?: boolean
          lesson_id?: string
          requires_approval?: boolean
          rubric_json?: Json | null
          title?: string
          type?: Database["public"]["Enums"]["assignment_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: true
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      benchmarks: {
        Row: {
          category: string
          created_at: string
          higher_is_better: boolean
          id: string
          name: string
          position: number
          slug: string
          station_id: string | null
          unit: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          higher_is_better?: boolean
          id?: string
          name: string
          position?: number
          slug: string
          station_id?: string | null
          unit: string
        }
        Update: {
          category?: string
          created_at?: string
          higher_is_better?: boolean
          id?: string
          name?: string
          position?: number
          slug?: string
          station_id?: string | null
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "benchmarks_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          certificate_number: string
          course_id: string
          id: string
          issued_at: string
          pdf_url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          certificate_number: string
          course_id: string
          id?: string
          issued_at?: string
          pdf_url?: string | null
          user_id: string
        }
        Update: {
          certificate_number?: string
          course_id?: string
          id?: string
          issued_at?: string
          pdf_url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_kudos: {
        Row: {
          coach_id: string
          created_at: string
          id: string
          member_id: string
          message: string
        }
        ComputedFields: never
        Insert: {
          coach_id?: string
          created_at?: string
          id?: string
          member_id: string
          message: string
        }
        Update: {
          coach_id?: string
          created_at?: string
          id?: string
          member_id?: string
          message?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          author_id: string
          body_markdown: string
          created_at: string
          id: string
          post_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body_markdown: string
          created_at?: string
          id?: string
          post_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body_markdown?: string
          created_at?: string
          id?: string
          post_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      course_registrations: {
        Row: {
          course_id: string
          created_at: string
          email: string
          enrolled_at: string | null
          full_name: string
          id: string
          kennitala: string
          phone: string | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          email: string
          enrolled_at?: string | null
          full_name: string
          id?: string
          kennitala: string
          phone?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string
          email?: string
          enrolled_at?: string | null
          full_name?: string
          id?: string
          kennitala?: string
          phone?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_registrations_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          cover_image_url: string | null
          created_at: string
          currency: string
          description: string | null
          description_is: string | null
          estimated_hours: number | null
          hero_video_url: string | null
          id: string
          is_archived: boolean
          is_published: boolean
          price_cents: number
          slug: string
          subtitle: string | null
          subtitle_is: string | null
          title: string
          title_is: string | null
          track: Database["public"]["Enums"]["course_track"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          description_is?: string | null
          estimated_hours?: number | null
          hero_video_url?: string | null
          id?: string
          is_archived?: boolean
          is_published?: boolean
          price_cents?: number
          slug: string
          subtitle?: string | null
          subtitle_is?: string | null
          title: string
          title_is?: string | null
          track: Database["public"]["Enums"]["course_track"]
          updated_at?: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          description_is?: string | null
          estimated_hours?: number | null
          hero_video_url?: string | null
          id?: string
          is_archived?: boolean
          is_published?: boolean
          price_cents?: number
          slug?: string
          subtitle?: string | null
          subtitle_is?: string | null
          title?: string
          title_is?: string | null
          track?: Database["public"]["Enums"]["course_track"]
          updated_at?: string
        }
        Relationships: []
      }
      custom_foods: {
        Row: {
          basis: string
          brand: string | null
          carbs_g: number | null
          created_at: string
          fat_g: number | null
          id: string
          kcal: number | null
          name: string
          protein_g: number | null
          serving_g: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          basis?: string
          brand?: string | null
          carbs_g?: number | null
          created_at?: string
          fat_g?: number | null
          id?: string
          kcal?: number | null
          name: string
          protein_g?: number | null
          serving_g?: number | null
          user_id: string
        }
        Update: {
          basis?: string
          brand?: string | null
          carbs_g?: number | null
          created_at?: string
          fat_g?: number | null
          id?: string
          kcal?: number | null
          name?: string
          protein_g?: number | null
          serving_g?: number | null
          user_id?: string
        }
        Relationships: []
      }
      email_signups: {
        Row: {
          created_at: string
          email: string
          id: string
          interest: string | null
          metadata: Json | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          interest?: string | null
          metadata?: Json | null
          source?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          interest?: string | null
          metadata?: Json | null
          source?: string | null
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          amount_paid_cents: number | null
          completed_at: string | null
          course_id: string
          currency: string | null
          enrolled_at: string
          id: string
          source: string | null
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid_cents?: number | null
          completed_at?: string | null
          course_id: string
          currency?: string | null
          enrolled_at?: string
          id?: string
          source?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount_paid_cents?: number | null
          completed_at?: string | null
          course_id?: string
          currency?: string | null
          enrolled_at?: string
          id?: string
          source?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      equipment_scans: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipment_scans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_bests: {
        Row: {
          achieved_on: string
          best_value: number
          exercise: string
          id: string
          log_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achieved_on: string
          best_value: number
          exercise: string
          id?: string
          log_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          achieved_on?: string
          best_value?: number
          exercise?: string
          id?: string
          log_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_bests_log_id_fkey"
            columns: ["log_id"]
            isOneToOne: false
            referencedRelation: "workout_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_bests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_videos: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          duration: number | null
          embed_url: string | null
          id: string
          link: string | null
          name: string
          thumbnail_url: string | null
          updated_at: string
          vimeo_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          duration?: number | null
          embed_url?: string | null
          id?: string
          link?: string | null
          name: string
          thumbnail_url?: string | null
          updated_at?: string
          vimeo_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          duration?: number | null
          embed_url?: string | null
          id?: string
          link?: string | null
          name?: string
          thumbnail_url?: string | null
          updated_at?: string
          vimeo_id?: string
        }
        Relationships: []
      }
      exercises: {
        Row: {
          category: string | null
          created_at: string
          cues: string | null
          default_unit: Database["public"]["Enums"]["measurement_unit"]
          description: string | null
          equipment: string[] | null
          id: string
          name_en: string | null
          name_is: string
          pattern: Database["public"]["Enums"]["movement_pattern"]
          thumbnail_url: string | null
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          cues?: string | null
          default_unit?: Database["public"]["Enums"]["measurement_unit"]
          description?: string | null
          equipment?: string[] | null
          id?: string
          name_en?: string | null
          name_is: string
          pattern: Database["public"]["Enums"]["movement_pattern"]
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          cues?: string | null
          default_unit?: Database["public"]["Enums"]["measurement_unit"]
          description?: string | null
          equipment?: string[] | null
          id?: string
          name_en?: string | null
          name_is?: string
          pattern?: Database["public"]["Enums"]["movement_pattern"]
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      foods_is: {
        Row: {
          carbs_g: number | null
          category: string | null
          created_at: string
          fat_g: number | null
          id: number
          kcal: number | null
          name: string
          protein_g: number | null
        }
        ComputedFields: never
        Insert: {
          carbs_g?: number | null
          category?: string | null
          created_at?: string
          fat_g?: number | null
          id?: number
          kcal?: number | null
          name: string
          protein_g?: number | null
        }
        Update: {
          carbs_g?: number | null
          category?: string | null
          created_at?: string
          fat_g?: number | null
          id?: number
          kcal?: number | null
          name?: string
          protein_g?: number | null
        }
        Relationships: []
      }
      garmin_connections: {
        Row: {
          access_token: string | null
          connected_at: string
          garmin_user_id: string | null
          refresh_token: string | null
          scope: string | null
          token_expires_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          connected_at?: string
          garmin_user_id?: string | null
          refresh_token?: string | null
          scope?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string | null
          connected_at?: string
          garmin_user_id?: string | null
          refresh_token?: string | null
          scope?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      home_exercises: {
        Row: {
          approved: boolean
          created_at: string
          cue: string | null
          equipment_options: NonNullable<Json>
          id: string
          levels: Database["public"]["Enums"]["mb_level"][]
          name: string
          needs_load: boolean
          noisy: boolean
          per_side: boolean
          role: string
          updated_at: string
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          created_at?: string
          cue?: string | null
          equipment_options: NonNullable<Json>
          id?: string
          levels: Database["public"]["Enums"]["mb_level"][]
          name: string
          needs_load?: boolean
          noisy?: boolean
          per_side?: boolean
          role: string
          updated_at?: string
          video_id?: string | null
        }
        Update: {
          approved?: boolean
          created_at?: string
          cue?: string | null
          equipment_options?: NonNullable<Json>
          id?: string
          levels?: Database["public"]["Enums"]["mb_level"][]
          name?: string
          needs_load?: boolean
          noisy?: boolean
          per_side?: boolean
          role?: string
          updated_at?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "home_exercises_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "exercise_videos"
            referencedColumns: ["id"]
          },
        ]
      }
      home_locations: {
        Row: {
          equipment: NonNullable<Json>
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          equipment: NonNullable<Json>
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          equipment?: NonNullable<Json>
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_locations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      home_workouts: {
        Row: {
          created_at: string
          equipment: NonNullable<Json>
          format: string
          id: string
          level: Database["public"]["Enums"]["mb_level"]
          log_id: string | null
          place: string
          user_id: string
          workout: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          equipment: NonNullable<Json>
          format: string
          id?: string
          level: Database["public"]["Enums"]["mb_level"]
          log_id?: string | null
          place?: string
          user_id: string
          workout: NonNullable<Json>
        }
        Update: {
          created_at?: string
          equipment?: NonNullable<Json>
          format?: string
          id?: string
          level?: Database["public"]["Enums"]["mb_level"]
          log_id?: string | null
          place?: string
          user_id?: string
          workout?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "home_workouts_log_id_fkey"
            columns: ["log_id"]
            isOneToOne: true
            referencedRelation: "workout_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "home_workouts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed_at: string | null
          last_watched_at: string
          lesson_id: string
          user_id: string
          watched_seconds: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          last_watched_at?: string
          lesson_id: string
          user_id: string
          watched_seconds?: number
        }
        Update: {
          completed_at?: string | null
          last_watched_at?: string
          lesson_id?: string
          user_id?: string
          watched_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          body_is_machine: boolean
          body_markdown: string | null
          body_markdown_is: string | null
          created_at: string
          id: string
          image_urls: string[]
          is_free_preview: boolean
          module_id: string
          position: number
          title: string
          title_is: string | null
          updated_at: string
          video_duration_seconds: number | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          body_is_machine?: boolean
          body_markdown?: string | null
          body_markdown_is?: string | null
          created_at?: string
          id?: string
          image_urls?: string[]
          is_free_preview?: boolean
          module_id: string
          position: number
          title: string
          title_is?: string | null
          updated_at?: string
          video_duration_seconds?: number | null
          video_url?: string | null
        }
        Update: {
          body_is_machine?: boolean
          body_markdown?: string | null
          body_markdown_is?: string | null
          created_at?: string
          id?: string
          image_urls?: string[]
          is_free_preview?: boolean
          module_id?: string
          position?: number
          title?: string
          title_is?: string | null
          updated_at?: string
          video_duration_seconds?: number | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_signups: {
        Row: {
          created_at: string
          kennitala: string
          plan_price: string | null
          plan_title: string
          station_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kennitala: string
          plan_price?: string | null
          plan_title: string
          station_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          kennitala?: string
          plan_price?: string | null
          plan_title?: string
          station_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_signups_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          description_is: string | null
          id: string
          position: number
          title: string
          title_is: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          description_is?: string | null
          id?: string
          position: number
          title: string
          title_is?: string | null
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          description_is?: string | null
          id?: string
          position?: number
          title?: string
          title_is?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_entries: {
        Row: {
          brand: string | null
          carbs_g: number | null
          created_at: string
          fat_g: number | null
          id: string
          kcal: number | null
          logged_on: string
          meal: string | null
          name: string
          off_code: string | null
          protein_g: number | null
          quantity_g: number | null
          source: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          carbs_g?: number | null
          created_at?: string
          fat_g?: number | null
          id?: string
          kcal?: number | null
          logged_on?: string
          meal?: string | null
          name: string
          off_code?: string | null
          protein_g?: number | null
          quantity_g?: number | null
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          brand?: string | null
          carbs_g?: number | null
          created_at?: string
          fat_g?: number | null
          id?: string
          kcal?: number | null
          logged_on?: string
          meal?: string | null
          name?: string
          off_code?: string | null
          protein_g?: number | null
          quantity_g?: number | null
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      nutrition_profile: {
        Row: {
          base_activity: string
          birth_year: number | null
          goal: string
          height_cm: number | null
          sex: string | null
          updated_at: string
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          base_activity?: string
          birth_year?: number | null
          goal?: string
          height_cm?: number | null
          sex?: string | null
          updated_at?: string
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          base_activity?: string
          birth_year?: number | null
          goal?: string
          height_cm?: number | null
          sex?: string | null
          updated_at?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      nutrition_targets: {
        Row: {
          carbs_g: number | null
          fat_g: number | null
          kcal: number | null
          protein_g: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carbs_g?: number | null
          fat_g?: number | null
          kcal?: number | null
          protein_g?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          carbs_g?: number | null
          fat_g?: number | null
          kcal?: number | null
          protein_g?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      personal_bests: {
        Row: {
          achieved_on: string
          benchmark_id: string
          created_at: string
          id: string
          notes: string | null
          unit: string
          updated_at: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          achieved_on?: string
          benchmark_id: string
          created_at?: string
          id?: string
          notes?: string | null
          unit: string
          updated_at?: string
          user_id: string
          value: number
        }
        Update: {
          achieved_on?: string
          benchmark_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          unit?: string
          updated_at?: string
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "personal_bests_benchmark_id_fkey"
            columns: ["benchmark_id"]
            isOneToOne: false
            referencedRelation: "benchmarks"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          body_markdown: string
          course_id: string | null
          created_at: string
          id: string
          is_pinned: boolean
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body_markdown: string
          course_id?: string | null
          created_at?: string
          id?: string
          is_pinned?: boolean
          title?: string | null
          updated_at?: string
        }
        Update: {
          author_id?: string
          body_markdown?: string
          course_id?: string | null
          created_at?: string
          id?: string
          is_pinned?: boolean
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          can_build_programs: boolean
          can_use_travel: boolean
          coach_station_ids: string[]
          created_at: string
          full_name: string | null
          id: string
          leaderboard_opt_out: boolean
          nutrition_coaching: boolean
          role: Database["public"]["Enums"]["user_role"]
          share_pbs: boolean
          station_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          can_build_programs?: boolean
          can_use_travel?: boolean
          coach_station_ids?: string[]
          created_at?: string
          full_name?: string | null
          id: string
          leaderboard_opt_out?: boolean
          nutrition_coaching?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          share_pbs?: boolean
          station_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          can_build_programs?: boolean
          can_use_travel?: boolean
          coach_station_ids?: string[]
          created_at?: string
          full_name?: string | null
          id?: string
          leaderboard_opt_out?: boolean
          nutrition_coaching?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          share_pbs?: boolean
          station_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          category: Database["public"]["Enums"]["program_category"]
          cloned_from_id: string | null
          created_at: string
          id: string
          is_public: boolean
          is_template: boolean
          level: Database["public"]["Enums"]["mb_level"]
          notes: string | null
          owner_id: string
          title: string
          updated_at: string
          weeks_json: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["program_category"]
          cloned_from_id?: string | null
          created_at?: string
          id?: string
          is_public?: boolean
          is_template?: boolean
          level: Database["public"]["Enums"]["mb_level"]
          notes?: string | null
          owner_id: string
          title: string
          updated_at?: string
          weeks_json?: NonNullable<Json>
        }
        Update: {
          category?: Database["public"]["Enums"]["program_category"]
          cloned_from_id?: string | null
          created_at?: string
          id?: string
          is_public?: boolean
          is_template?: boolean
          level?: Database["public"]["Enums"]["mb_level"]
          notes?: string | null
          owner_id?: string
          title?: string
          updated_at?: string
          weeks_json?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "programs_cloned_from_id_fkey"
            columns: ["cloned_from_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      station_classes: {
        Row: {
          created_at: string
          id: string
          level: string | null
          note: string | null
          start_time: string
          station_id: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          level?: string | null
          note?: string | null
          start_time: string
          station_id: string
          weekday: number
        }
        Update: {
          created_at?: string
          id?: string
          level?: string | null
          note?: string | null
          start_time?: string
          station_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "station_classes_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      stations: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          id: string
          intro: string | null
          maps_url: string | null
          name: string
          online_signup: boolean
          pricing: Json | null
          slug: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          id?: string
          intro?: string | null
          maps_url?: string | null
          name: string
          online_signup?: boolean
          pricing?: Json | null
          slug: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          id?: string
          intro?: string | null
          maps_url?: string | null
          name?: string
          online_signup?: boolean
          pricing?: Json | null
          slug?: string
        }
        Relationships: []
      }
      structures: {
        Row: {
          category: Database["public"]["Enums"]["program_category"]
          created_at: string
          group_key: string | null
          id: string
          levels: NonNullable<Json>
          name: string
          preview: string
          source_id: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["program_category"]
          created_at?: string
          group_key?: string | null
          id?: string
          levels?: NonNullable<Json>
          name: string
          preview: string
          source_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["program_category"]
          created_at?: string
          group_key?: string | null
          id?: string
          levels?: NonNullable<Json>
          name?: string
          preview?: string
          source_id?: string
        }
        Relationships: []
      }
      submissions: {
        Row: {
          assignment_id: string
          attachments_json: Json | null
          created_at: string
          feedback: string | null
          id: string
          program_id: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          status: Database["public"]["Enums"]["submission_status"]
          submitted_at: string
          text_response: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          attachments_json?: Json | null
          created_at?: string
          feedback?: string | null
          id?: string
          program_id?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          submitted_at?: string
          text_response?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          assignment_id?: string
          attachments_json?: Json | null
          created_at?: string
          feedback?: string | null
          id?: string
          program_id?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          submitted_at?: string
          text_response?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      terra_connections: {
        Row: {
          connected_at: string
          id: string
          provider: string | null
          reference_id: string | null
          terra_user_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connected_at?: string
          id?: string
          provider?: string | null
          reference_id?: string | null
          terra_user_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          connected_at?: string
          id?: string
          provider?: string | null
          reference_id?: string | null
          terra_user_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weekly_plans: {
        Row: {
          created_at: string
          cycle_week: string | null
          generated_pdf_url: string | null
          id: string
          level: Database["public"]["Enums"]["mb_level"]
          optisigns_pushed_at: string | null
          owner_id: string
          programs_json: NonNullable<Json>
          station_id: string | null
          title: string | null
          updated_at: string
          week_starting: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cycle_week?: string | null
          generated_pdf_url?: string | null
          id?: string
          level: Database["public"]["Enums"]["mb_level"]
          optisigns_pushed_at?: string | null
          owner_id: string
          programs_json?: NonNullable<Json>
          station_id?: string | null
          title?: string | null
          updated_at?: string
          week_starting: string
        }
        Update: {
          created_at?: string
          cycle_week?: string | null
          generated_pdf_url?: string | null
          id?: string
          level?: Database["public"]["Enums"]["mb_level"]
          optisigns_pushed_at?: string | null
          owner_id?: string
          programs_json?: NonNullable<Json>
          station_id?: string | null
          title?: string | null
          updated_at?: string
          week_starting?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_plans_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_recaps: {
        Row: {
          content: string
          created_at: string
          id: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          user_id: string
          week_start: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      workout_logs: {
        Row: {
          activity: string | null
          calories: number | null
          created_at: string
          duration_min: number | null
          est_calories: number | null
          external_id: string | null
          id: string
          level: string | null
          logged_on: string
          machine: string | null
          machine_distance_json: Json | null
          machines_json: Json | null
          notes: string | null
          rpe: number | null
          scheduled_category: string | null
          scheduled_day: string | null
          source: string | null
          structure_source_id: string | null
          total_volume: number | null
          updated_at: string
          user_id: string
          volume_json: Json | null
          weights: string | null
          weights_json: Json | null
          workout_name: string | null
          workout_text: string | null
        }
        ComputedFields: never
        Insert: {
          activity?: string | null
          calories?: number | null
          created_at?: string
          duration_min?: number | null
          est_calories?: number | null
          external_id?: string | null
          id?: string
          level?: string | null
          logged_on?: string
          machine?: string | null
          machine_distance_json?: Json | null
          machines_json?: Json | null
          notes?: string | null
          rpe?: number | null
          scheduled_category?: string | null
          scheduled_day?: string | null
          source?: string | null
          structure_source_id?: string | null
          total_volume?: number | null
          updated_at?: string
          user_id: string
          volume_json?: Json | null
          weights?: string | null
          weights_json?: Json | null
          workout_name?: string | null
          workout_text?: string | null
        }
        Update: {
          activity?: string | null
          calories?: number | null
          created_at?: string
          duration_min?: number | null
          est_calories?: number | null
          external_id?: string | null
          id?: string
          level?: string | null
          logged_on?: string
          machine?: string | null
          machine_distance_json?: Json | null
          machines_json?: Json | null
          notes?: string | null
          rpe?: number | null
          scheduled_category?: string | null
          scheduled_day?: string | null
          source?: string | null
          structure_source_id?: string | null
          total_volume?: number | null
          updated_at?: string
          user_id?: string
          volume_json?: Json | null
          weights?: string | null
          weights_json?: Json | null
          workout_name?: string | null
          workout_text?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["user_role"]
      }
      current_week_plans_by_level: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: string
          cycle_week: string
          day: string
          level: string
          name: string
          preview: string
          slot: number
          structure_source_id: string
        }[]
      }
      current_week_workouts: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: string
          day: string
          name: string
          slot: number
          structure_source_id: string
        }[]
      }
      delete_member: { Args: { member: string }; Returns: undefined }
      has_nutrition_coaching: { Args: { member: string }; Returns: boolean }
      is_active_member: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_coach_or_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_enrolled_in: { Args: { target_course_id: string }; Returns: boolean }
      issue_certificate: {
        Args: { p_course: string }
        Returns: {
          certificate_number: string
          course_title: string
          full_name: string
          issued_at: string
        }[]
      }
      kcal_leaderboard: {
        Args: { p_machine?: string; p_since?: string; p_station?: string }
        Returns: {
          entries: number
          full_name: string
          station_id: string
          station_name: string
          total_kcal: number
          user_id: string
        }[]
      }
      my_station_id: { Args: Record<PropertyKey, never>; Returns: string }
      my_station_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      pb_leaderboard: {
        Args: { p_benchmark: string; p_station?: string }
        Returns: {
          full_name: string
          user_id: string
          value: number
        }[]
      }
      plans_by_level_for_date: {
        Args: { target: string }
        Returns: {
          category: string
          day: string
          level: string
          name: string
          preview: string
          slot: number
          structure_source_id: string
        }[]
      }
      scheduled_structure_for: {
        Args: { d: string }
        Returns: {
          category: string
          scheduled_day: string
          source_id: string
        }[]
      }
      set_member_status: {
        Args: { member: string; new_status: string }
        Returns: undefined
      }
      set_nutrition_coaching: {
        Args: { enabled: boolean; member: string }
        Returns: undefined
      }
      set_program_builder: {
        Args: { allowed: boolean; member: string }
        Returns: undefined
      }
      set_travel_access: {
        Args: { enabled: boolean; member: string }
        Returns: undefined
      }
      shares_my_station: { Args: { target: string }; Returns: boolean }
      workout_snapshot: {
        Args: {
          p_day: string
          p_level: string
          p_source: string
          p_user: string
        }
        Returns: {
          name: string
          text: string
        }[]
      }
    }
    Enums: {
      assignment_type: "program_submission" | "text" | "quiz"
      course_track: "metabolic_coach" | "foundations"
      mb_level: "MB1" | "MB2" | "MB3"
      measurement_unit: "reps" | "seconds" | "meters" | "calories"
      movement_pattern:
        | "squat"
        | "hinge"
        | "push"
        | "pull"
        | "carry"
        | "core"
        | "locomotion"
        | "other"
      program_category:
        | "strength"
        | "power"
        | "power_strength"
        | "burn"
        | "endurance"
      submission_status: "submitted" | "approved" | "needs_revision"
      user_role: "student" | "coach" | "admin"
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
      assignment_type: ["program_submission", "text", "quiz"],
      course_track: ["metabolic_coach", "foundations"],
      mb_level: ["MB1", "MB2", "MB3"],
      measurement_unit: ["reps", "seconds", "meters", "calories"],
      movement_pattern: [
        "squat",
        "hinge",
        "push",
        "pull",
        "carry",
        "core",
        "locomotion",
        "other",
      ],
      program_category: [
        "strength",
        "power",
        "power_strength",
        "burn",
        "endurance",
      ],
      submission_status: ["submitted", "approved", "needs_revision"],
      user_role: ["student", "coach", "admin"],
    },
  },
} as const

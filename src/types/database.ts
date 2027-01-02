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
      app_config: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          monetisation_enabled: boolean
          prices: NonNullable<Json>
          pro_features: NonNullable<Json>
          trial_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          monetisation_enabled?: boolean
          prices?: NonNullable<Json>
          pro_features?: NonNullable<Json>
          trial_days?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          monetisation_enabled?: boolean
          prices?: NonNullable<Json>
          pro_features?: NonNullable<Json>
          trial_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      body_measurements: {
        Row: {
          created_at: string
          date: string
          deleted_at: string | null
          id: string
          kind: string
          updated_at: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          deleted_at?: string | null
          id?: string
          kind: string
          updated_at?: string
          user_id: string
          value: number
        }
        Update: {
          created_at?: string
          date?: string
          deleted_at?: string | null
          id?: string
          kind?: string
          updated_at?: string
          user_id?: string
          value?: number
        }
        Relationships: []
      }
      daily_metrics: {
        Row: {
          active_users: number
          created_at: string
          date: string
          deleted_at: string | null
          food_logs_count: number
          id: string
          props: NonNullable<Json>
          updated_at: string
          workouts_count: number
        }
        ComputedFields: never
        Insert: {
          active_users?: number
          created_at?: string
          date: string
          deleted_at?: string | null
          food_logs_count?: number
          id?: string
          props?: NonNullable<Json>
          updated_at?: string
          workouts_count?: number
        }
        Update: {
          active_users?: number
          created_at?: string
          date?: string
          deleted_at?: string | null
          food_logs_count?: number
          id?: string
          props?: NonNullable<Json>
          updated_at?: string
          workouts_count?: number
        }
        Relationships: []
      }
      daily_steps: {
        Row: {
          created_at: string
          date: string
          deleted_at: string | null
          id: string
          source: string | null
          steps: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          deleted_at?: string | null
          id?: string
          source?: string | null
          steps: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          deleted_at?: string | null
          id?: string
          source?: string | null
          steps?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      entitlements: {
        Row: {
          active: boolean
          created_at: string
          deleted_at: string | null
          feature: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          deleted_at?: string | null
          feature: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          deleted_at?: string | null
          feature?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          name: string
          props: NonNullable<Json>
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name: string
          props?: NonNullable<Json>
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          props?: NonNullable<Json>
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      exercises: {
        Row: {
          created_at: string
          deleted_at: string | null
          equipment: string | null
          id: string
          muscle_group: string | null
          name: string
          owner_id: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          equipment?: string | null
          id?: string
          muscle_group?: string | null
          name: string
          owner_id?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          equipment?: string | null
          id?: string
          muscle_group?: string | null
          name?: string
          owner_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      favourites: {
        Row: {
          created_at: string
          deleted_at: string | null
          food_id: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          food_id: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          food_id?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourites_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      food_combo_items: {
        Row: {
          combo_id: string
          created_at: string
          deleted_at: string | null
          food_id: string
          grams: number
          id: string
          portion_label: string | null
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          combo_id: string
          created_at?: string
          deleted_at?: string | null
          food_id: string
          grams: number
          id?: string
          portion_label?: string | null
          position?: number
          updated_at?: string
        }
        Update: {
          combo_id?: string
          created_at?: string
          deleted_at?: string | null
          food_id?: string
          grams?: number
          id?: string
          portion_label?: string | null
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_combo_items_combo_id_fkey"
            columns: ["combo_id"]
            isOneToOne: false
            referencedRelation: "food_combos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_combo_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      food_combos: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      food_logs: {
        Row: {
          carbs: number
          created_at: string
          date: string
          deleted_at: string | null
          fat: number
          food_id: string | null
          grams: number
          id: string
          kcal: number
          meal: string
          portion_label: string | null
          protein: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carbs?: number
          created_at?: string
          date: string
          deleted_at?: string | null
          fat?: number
          food_id?: string | null
          grams: number
          id?: string
          kcal?: number
          meal: string
          portion_label?: string | null
          protein?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          carbs?: number
          created_at?: string
          date?: string
          deleted_at?: string | null
          fat?: number
          food_id?: string | null
          grams?: number
          id?: string
          kcal?: number
          meal?: string
          portion_label?: string | null
          protein?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_logs_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      food_portions: {
        Row: {
          calibrated: boolean
          created_at: string
          deleted_at: string | null
          food_id: string
          grams: number
          id: string
          owner_id: string | null
          unit_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calibrated?: boolean
          created_at?: string
          deleted_at?: string | null
          food_id: string
          grams: number
          id?: string
          owner_id?: string | null
          unit_name: string
          updated_at?: string
        }
        Update: {
          calibrated?: boolean
          created_at?: string
          deleted_at?: string | null
          food_id?: string
          grams?: number
          id?: string
          owner_id?: string | null
          unit_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_portions_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      foods: {
        Row: {
          aliases: string[]
          barcode: string | null
          brand: string | null
          carbs_per_100g: number
          confidence: string
          cooked_yield_g: number | null
          created_at: string
          deleted_at: string | null
          fat_per_100g: number
          fibre_per_100g: number
          id: string
          is_recipe: boolean
          kcal_per_100g: number
          name: string
          owner_id: string | null
          protein_per_100g: number
          region: string
          source: string
          source_ref: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          barcode?: string | null
          brand?: string | null
          carbs_per_100g?: number
          confidence?: string
          cooked_yield_g?: number | null
          created_at?: string
          deleted_at?: string | null
          fat_per_100g?: number
          fibre_per_100g?: number
          id?: string
          is_recipe?: boolean
          kcal_per_100g?: number
          name: string
          owner_id?: string | null
          protein_per_100g?: number
          region?: string
          source: string
          source_ref?: string | null
          updated_at?: string
        }
        Update: {
          aliases?: string[]
          barcode?: string | null
          brand?: string | null
          carbs_per_100g?: number
          confidence?: string
          cooked_yield_g?: number | null
          created_at?: string
          deleted_at?: string | null
          fat_per_100g?: number
          fibre_per_100g?: number
          id?: string
          is_recipe?: boolean
          kcal_per_100g?: number
          name?: string
          owner_id?: string | null
          protein_per_100g?: number
          region?: string
          source?: string
          source_ref?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          created_at: string
          deleted_at: string | null
          friend_id: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          friend_id: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          friend_id?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          expires_at: string | null
          id: string
          updated_at: string
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expires_at?: string | null
          id?: string
          updated_at?: string
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expires_at?: string | null
          id?: string
          updated_at?: string
          used_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          activity_level: string | null
          birth_date: string | null
          carbs_g: number | null
          country: string | null
          created_at: string
          deleted_at: string | null
          display_name: string | null
          eat_back_pct: number
          experience: string | null
          fat_g: number | null
          goal: string | null
          goal_weight_kg: number | null
          height_cm: number | null
          id: string
          is_admin: boolean
          kcal_target: number | null
          pace_kg_week: number | null
          protein_g: number | null
          region: string | null
          sex: string | null
          target_mode: string
          training_days: number | null
          units: string
          updated_at: string
          use_for: string | null
          welcome_email_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          activity_level?: string | null
          birth_date?: string | null
          carbs_g?: number | null
          country?: string | null
          created_at?: string
          deleted_at?: string | null
          display_name?: string | null
          eat_back_pct?: number
          experience?: string | null
          fat_g?: number | null
          goal?: string | null
          goal_weight_kg?: number | null
          height_cm?: number | null
          id: string
          is_admin?: boolean
          kcal_target?: number | null
          pace_kg_week?: number | null
          protein_g?: number | null
          region?: string | null
          sex?: string | null
          target_mode?: string
          training_days?: number | null
          units?: string
          updated_at?: string
          use_for?: string | null
          welcome_email_sent_at?: string | null
        }
        Update: {
          activity_level?: string | null
          birth_date?: string | null
          carbs_g?: number | null
          country?: string | null
          created_at?: string
          deleted_at?: string | null
          display_name?: string | null
          eat_back_pct?: number
          experience?: string | null
          fat_g?: number | null
          goal?: string | null
          goal_weight_kg?: number | null
          height_cm?: number | null
          id?: string
          is_admin?: boolean
          kcal_target?: number | null
          pace_kg_week?: number | null
          protein_g?: number | null
          region?: string | null
          sex?: string | null
          target_mode?: string
          training_days?: number | null
          units?: string
          updated_at?: string
          use_for?: string | null
          welcome_email_sent_at?: string | null
        }
        Relationships: []
      }
      recipe_ingredients: {
        Row: {
          created_at: string
          deleted_at: string | null
          grams: number
          id: string
          ingredient_food_id: string
          recipe_food_id: string
          role: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          grams: number
          id?: string
          ingredient_food_id: string
          recipe_food_id: string
          role?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          grams?: number
          id?: string
          ingredient_food_id?: string
          recipe_food_id?: string
          role?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_ingredient_food_id_fkey"
            columns: ["ingredient_food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_ingredients_recipe_food_id_fkey"
            columns: ["recipe_food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      routine_exercises: {
        Row: {
          created_at: string
          deleted_at: string | null
          exercise_id: string
          id: string
          position: number
          rest_s: number | null
          routine_id: string
          target_reps: number | null
          target_sets: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          exercise_id: string
          id?: string
          position?: number
          rest_s?: number | null
          routine_id: string
          target_reps?: number | null
          target_sets?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          exercise_id?: string
          id?: string
          position?: number
          rest_s?: number | null
          routine_id?: string
          target_reps?: number | null
          target_sets?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "routine_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routine_exercises_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "routines"
            referencedColumns: ["id"]
          },
        ]
      }
      routines: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          deleted_at: string | null
          id: string
          provider: string | null
          provider_ref: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_period_end?: string | null
          deleted_at?: string | null
          id?: string
          provider?: string | null
          provider_ref?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          deleted_at?: string | null
          id?: string
          provider?: string | null
          provider_ref?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_sets: {
        Row: {
          completed_at: string | null
          created_at: string
          deleted_at: string | null
          exercise_id: string
          id: string
          is_warmup: boolean
          reps: number | null
          rpe: number | null
          set_index: number
          updated_at: string
          weight_kg: number | null
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          exercise_id: string
          id?: string
          is_warmup?: boolean
          reps?: number | null
          rpe?: number | null
          set_index?: number
          updated_at?: string
          weight_kg?: number | null
          workout_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          exercise_id?: string
          id?: string
          is_warmup?: boolean
          reps?: number | null
          rpe?: number | null
          set_index?: number
          updated_at?: string
          weight_kg?: number | null
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sets_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sets_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          created_at: string
          deleted_at: string | null
          ended_at: string | null
          est_kcal: number | null
          id: string
          notes: string | null
          routine_id: string | null
          started_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          ended_at?: string | null
          est_kcal?: number | null
          id?: string
          notes?: string | null
          routine_id?: string | null
          started_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          ended_at?: string | null
          est_kcal?: number | null
          id?: string
          notes?: string | null
          routine_id?: string | null
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workouts_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "routines"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_daily_metrics_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          day_count: number
          total_active_users: number
          total_food_logs: number
          total_workouts: number
        }[]
      }
      admin_live_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_users_7d: number
          active_users_today: number
          food_logs_today: number
          signups_today: number
          total_food_logs: number
          total_signups: number
          total_workouts: number
          workouts_today: number
        }[]
      }
      admin_places: {
        Args: Record<PropertyKey, never>
        Returns: { country: string | null; region: string | null; people: number }[]
      }
      foods_aliases_text: { Args: { aliases: string[] }; Returns: string }
      search_foods: {
        Args: { lim?: number; q: string }
        Returns: {
          aliases: string[]
          barcode: string | null
          brand: string | null
          carbs_per_100g: number
          confidence: string
          cooked_yield_g: number | null
          created_at: string
          deleted_at: string | null
          fat_per_100g: number
          fibre_per_100g: number
          id: string
          is_recipe: boolean
          kcal_per_100g: number
          name: string
          owner_id: string | null
          protein_per_100g: number
          region: string
          source: string
          source_ref: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "foods"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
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

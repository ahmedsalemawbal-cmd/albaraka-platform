// ملف مولّد تلقائيًا بواسطة scripts/dev/gen-types.ts — لا تعدّله يدويًا.
// لإعادة التوليد: pnpm db:types:local (من الترحيلات) أو pnpm db:types (من مشروع Supabase مرتبط).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      archive_documents: {
        Row: {
          id: string
          title: string
          category: string
          reference_no: string | null
          doc_date: string | null
          description: string | null
          tags: string[]
          confidentiality: string
          retention_until: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          title: string
          category?: string
          reference_no?: string | null
          doc_date?: string | null
          description?: string | null
          tags?: string[]
          confidentiality?: string
          retention_until?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          title?: string
          category?: string
          reference_no?: string | null
          doc_date?: string | null
          description?: string | null
          tags?: string[]
          confidentiality?: string
          retention_until?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "archive_documents_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archive_documents_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      attachments: {
        Row: {
          id: string
          entity_type: string
          entity_id: string
          module: Database["public"]["Enums"]["app_module"]
          bucket: string
          storage_path: string
          file_name: string
          mime_type: string | null
          size_bytes: number | null
          description: string | null
          uploaded_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          entity_type: string
          entity_id: string
          module: Database["public"]["Enums"]["app_module"]
          bucket?: string
          storage_path: string
          file_name: string
          mime_type?: string | null
          size_bytes?: number | null
          description?: string | null
          uploaded_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          entity_type?: string
          entity_id?: string
          module?: Database["public"]["Enums"]["app_module"]
          bucket?: string
          storage_path?: string
          file_name?: string
          mime_type?: string | null
          size_bytes?: number | null
          description?: string | null
          uploaded_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      audit_log: {
        Row: {
          id: number
          occurred_at: string
          actor_id: string | null
          table_name: string
          record_id: string | null
          action: string
          old_data: Json | null
          new_data: Json | null
          changed_fields: string[] | null
        }
        Insert: {
          id?: never
          occurred_at?: string
          actor_id?: string | null
          table_name: string
          record_id?: string | null
          action: string
          old_data?: Json | null
          new_data?: Json | null
          changed_fields?: string[] | null
        }
        Update: {
          id?: never
          occurred_at?: string
          actor_id?: string | null
          table_name?: string
          record_id?: string | null
          action?: string
          old_data?: Json | null
          new_data?: Json | null
          changed_fields?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      beneficiaries: {
        Row: {
          id: string
          file_no: string | null
          kind: string
          full_name: string
          national_id: string | null
          gender: string | null
          birth_date: string | null
          phone: string | null
          alt_phone: string | null
          city: string
          district: string | null
          address: string | null
          members_count: number
          category: string
          status: string
          housing: string | null
          monthly_income: number | null
          registered_at: string
          is_verified: boolean
          verified_at: string | null
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          file_no?: string | null
          kind?: string
          full_name: string
          national_id?: string | null
          gender?: string | null
          birth_date?: string | null
          phone?: string | null
          alt_phone?: string | null
          city?: string
          district?: string | null
          address?: string | null
          members_count?: number
          category?: string
          status?: string
          housing?: string | null
          monthly_income?: number | null
          registered_at?: string
          is_verified?: boolean
          verified_at?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          file_no?: string | null
          kind?: string
          full_name?: string
          national_id?: string | null
          gender?: string | null
          birth_date?: string | null
          phone?: string | null
          alt_phone?: string | null
          city?: string
          district?: string | null
          address?: string | null
          members_count?: number
          category?: string
          status?: string
          housing?: string | null
          monthly_income?: number | null
          registered_at?: string
          is_verified?: boolean
          verified_at?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "beneficiaries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficiaries_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      beneficiary_members: {
        Row: {
          id: string
          beneficiary_id: string
          full_name: string
          relation: string
          gender: string | null
          birth_date: string | null
          national_id: string | null
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          beneficiary_id: string
          full_name: string
          relation?: string
          gender?: string | null
          birth_date?: string | null
          national_id?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          beneficiary_id?: string
          full_name?: string
          relation?: string
          gender?: string | null
          birth_date?: string | null
          national_id?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "beneficiary_members_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficiary_members_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficiary_members_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      benefit_records: {
        Row: {
          id: string
          beneficiary_id: string
          benefit_date: string
          benefit_type: string
          quantity: number
          unit: string
          description: string | null
          initiative_id: string | null
          distribution_id: string | null
          delivered_by: string | null
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          beneficiary_id: string
          benefit_date?: string
          benefit_type?: string
          quantity?: number
          unit?: string
          description?: string | null
          initiative_id?: string | null
          distribution_id?: string | null
          delivered_by?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          beneficiary_id?: string
          benefit_date?: string
          benefit_type?: string
          quantity?: number
          unit?: string
          description?: string | null
          initiative_id?: string | null
          distribution_id?: string | null
          delivered_by?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "benefit_records_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "benefit_records_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "benefit_records_distribution_id_fkey"
            columns: ["distribution_id"]
            isOneToOne: false
            referencedRelation: "food_distributions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "benefit_records_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "benefit_records_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      budget_lines: {
        Row: {
          id: string
          budget_id: string
          category_id: string
          planned_amount: number
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          budget_id: string
          category_id: string
          planned_amount?: number
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          budget_id?: string
          category_id?: string
          planned_amount?: number
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_lines_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_lines_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "finance_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_lines_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_lines_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      budgets: {
        Row: {
          id: string
          name: string
          fiscal_year: number
          start_date: string
          end_date: string
          status: string
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          name: string
          fiscal_year: number
          start_date: string
          end_date: string
          status?: string
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          fiscal_year?: number
          start_date?: string
          end_date?: string
          status?: string
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budgets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budgets_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      compliance_deadlines: {
        Row: {
          id: string
          title: string
          authority: string | null
          description: string | null
          due_date: string
          recurrence: string
          status: string
          submitted_at: string | null
          responsible_id: string | null
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          title: string
          authority?: string | null
          description?: string | null
          due_date: string
          recurrence?: string
          status?: string
          submitted_at?: string | null
          responsible_id?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          title?: string
          authority?: string | null
          description?: string | null
          due_date?: string
          recurrence?: string
          status?: string
          submitted_at?: string | null
          responsible_id?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compliance_deadlines_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_deadlines_responsible_id_fkey"
            columns: ["responsible_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_deadlines_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      contact_messages: {
        Row: {
          id: string
          name: string
          phone: string | null
          email: string | null
          subject: string | null
          message: string
          status: string
          handled_by: string | null
          handled_at: string | null
          internal_notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          name: string
          phone?: string | null
          email?: string | null
          subject?: string | null
          message: string
          status?: string
          handled_by?: string | null
          handled_at?: string | null
          internal_notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          phone?: string | null
          email?: string | null
          subject?: string | null
          message?: string
          status?: string
          handled_by?: string | null
          handled_at?: string | null
          internal_notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_messages_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_messages_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_messages_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      expenses: {
        Row: {
          id: string
          voucher_no: string | null
          expense_date: string
          category_id: string
          amount: number
          payee: string | null
          payment_method: string
          reference_no: string | null
          initiative_id: string | null
          budget_id: string | null
          description: string | null
          approval_status: string
          approved_by: string | null
          approved_at: string | null
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          voucher_no?: string | null
          expense_date?: string
          category_id: string
          amount: number
          payee?: string | null
          payment_method?: string
          reference_no?: string | null
          initiative_id?: string | null
          budget_id?: string | null
          description?: string | null
          approval_status?: string
          approved_by?: string | null
          approved_at?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          voucher_no?: string | null
          expense_date?: string
          category_id?: string
          amount?: number
          payee?: string | null
          payment_method?: string
          reference_no?: string | null
          initiative_id?: string | null
          budget_id?: string | null
          description?: string | null
          approval_status?: string
          approved_by?: string | null
          approved_at?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "finance_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      finance_categories: {
        Row: {
          id: string
          name: string
          kind: string
          code: string | null
          parent_id: string | null
          is_active: boolean
          sort_order: number
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          name: string
          kind: string
          code?: string | null
          parent_id?: string | null
          is_active?: boolean
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          kind?: string
          code?: string | null
          parent_id?: string | null
          is_active?: boolean
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "finance_categories_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "finance_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_categories_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      food_distributions: {
        Row: {
          id: string
          distribution_no: string | null
          distributed_at: string
          receipt_id: string | null
          initiative_id: string | null
          location: string | null
          district: string | null
          beneficiaries_count: number
          families_count: number
          meals_count: number
          quantity: number | null
          unit: string | null
          distributed_by: string | null
          status: string
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          distribution_no?: string | null
          distributed_at?: string
          receipt_id?: string | null
          initiative_id?: string | null
          location?: string | null
          district?: string | null
          beneficiaries_count?: number
          families_count?: number
          meals_count?: number
          quantity?: number | null
          unit?: string | null
          distributed_by?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          distribution_no?: string | null
          distributed_at?: string
          receipt_id?: string | null
          initiative_id?: string | null
          location?: string | null
          district?: string | null
          beneficiaries_count?: number
          families_count?: number
          meals_count?: number
          quantity?: number | null
          unit?: string | null
          distributed_by?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "food_distributions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_distributions_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_distributions_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "food_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_distributions_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      food_receipts: {
        Row: {
          id: string
          receipt_no: string | null
          source_id: string | null
          source_name: string | null
          received_at: string
          food_type: string
          description: string | null
          quantity: number
          unit: string
          estimated_meals: number
          condition: string
          storage_location: string | null
          expiry_at: string | null
          initiative_id: string | null
          received_by: string | null
          status: string
          disposed_quantity: number
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          receipt_no?: string | null
          source_id?: string | null
          source_name?: string | null
          received_at?: string
          food_type?: string
          description?: string | null
          quantity: number
          unit?: string
          estimated_meals?: number
          condition?: string
          storage_location?: string | null
          expiry_at?: string | null
          initiative_id?: string | null
          received_by?: string | null
          status?: string
          disposed_quantity?: number
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          receipt_no?: string | null
          source_id?: string | null
          source_name?: string | null
          received_at?: string
          food_type?: string
          description?: string | null
          quantity?: number
          unit?: string
          estimated_meals?: number
          condition?: string
          storage_location?: string | null
          expiry_at?: string | null
          initiative_id?: string | null
          received_by?: string | null
          status?: string
          disposed_quantity?: number
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "food_receipts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_receipts_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_receipts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "food_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_receipts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      food_sources: {
        Row: {
          id: string
          name: string
          source_type: string
          partner_id: string | null
          contact_name: string | null
          phone: string | null
          district: string | null
          address: string | null
          is_active: boolean
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          name: string
          source_type?: string
          partner_id?: string | null
          contact_name?: string | null
          phone?: string | null
          district?: string | null
          address?: string | null
          is_active?: boolean
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          source_type?: string
          partner_id?: string | null
          contact_name?: string | null
          phone?: string | null
          district?: string | null
          address?: string | null
          is_active?: boolean
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "food_sources_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_sources_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_sources_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      governance_indicators: {
        Row: {
          id: string
          code: string | null
          title: string
          standard: string
          period_year: number
          description: string | null
          status: string
          owner_id: string | null
          due_date: string | null
          evidence_notes: string | null
          score: number | null
          max_score: number | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          code?: string | null
          title: string
          standard?: string
          period_year?: number
          description?: string | null
          status?: string
          owner_id?: string | null
          due_date?: string | null
          evidence_notes?: string | null
          score?: number | null
          max_score?: number | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          code?: string | null
          title?: string
          standard?: string
          period_year?: number
          description?: string | null
          status?: string
          owner_id?: string | null
          due_date?: string | null
          evidence_notes?: string | null
          score?: number | null
          max_score?: number | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "governance_indicators_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "governance_indicators_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "governance_indicators_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      initiatives: {
        Row: {
          id: string
          title: string
          slug: string
          summary: string | null
          description: string | null
          cover_path: string | null
          category: string
          status: string
          start_date: string | null
          end_date: string | null
          location: string | null
          target_meals: number | null
          target_beneficiaries: number | null
          budget_amount: number | null
          manager_id: string | null
          is_public: boolean
          is_featured: boolean
          sort_order: number
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          title: string
          slug: string
          summary?: string | null
          description?: string | null
          cover_path?: string | null
          category?: string
          status?: string
          start_date?: string | null
          end_date?: string | null
          location?: string | null
          target_meals?: number | null
          target_beneficiaries?: number | null
          budget_amount?: number | null
          manager_id?: string | null
          is_public?: boolean
          is_featured?: boolean
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          title?: string
          slug?: string
          summary?: string | null
          description?: string | null
          cover_path?: string | null
          category?: string
          status?: string
          start_date?: string | null
          end_date?: string | null
          location?: string | null
          target_meals?: number | null
          target_beneficiaries?: number | null
          budget_amount?: number | null
          manager_id?: string | null
          is_public?: boolean
          is_featured?: boolean
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "initiatives_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "initiatives_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "initiatives_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      letters: {
        Row: {
          id: string
          letter_no: string | null
          direction: string
          reference_no: string | null
          letter_date: string
          subject: string
          sender: string | null
          recipient: string | null
          summary: string | null
          priority: string
          status: string
          partner_id: string | null
          assigned_to: string | null
          due_date: string | null
          archive_ref: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          letter_no?: string | null
          direction?: string
          reference_no?: string | null
          letter_date?: string
          subject: string
          sender?: string | null
          recipient?: string | null
          summary?: string | null
          priority?: string
          status?: string
          partner_id?: string | null
          assigned_to?: string | null
          due_date?: string | null
          archive_ref?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          letter_no?: string | null
          direction?: string
          reference_no?: string | null
          letter_date?: string
          subject?: string
          sender?: string | null
          recipient?: string | null
          summary?: string | null
          priority?: string
          status?: string
          partner_id?: string | null
          assigned_to?: string | null
          due_date?: string | null
          archive_ref?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "letters_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letters_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letters_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letters_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      media_albums: {
        Row: {
          id: string
          title: string
          slug: string
          description: string | null
          cover_path: string | null
          category_id: string | null
          initiative_id: string | null
          event_date: string | null
          is_public: boolean
          sort_order: number
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          title: string
          slug: string
          description?: string | null
          cover_path?: string | null
          category_id?: string | null
          initiative_id?: string | null
          event_date?: string | null
          is_public?: boolean
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          title?: string
          slug?: string
          description?: string | null
          cover_path?: string | null
          category_id?: string | null
          initiative_id?: string | null
          event_date?: string | null
          is_public?: boolean
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_albums_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "media_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_albums_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_albums_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_albums_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      media_categories: {
        Row: {
          id: string
          name: string
          slug: string
          sort_order: number
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          name: string
          slug: string
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_categories_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_categories_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      media_items: {
        Row: {
          id: string
          album_id: string | null
          category_id: string | null
          title: string | null
          caption: string | null
          media_type: string
          storage_path: string | null
          video_url: string | null
          thumbnail_path: string | null
          width: number | null
          height: number | null
          size_bytes: number | null
          tags: string[]
          is_public: boolean
          taken_at: string | null
          sort_order: number
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          album_id?: string | null
          category_id?: string | null
          title?: string | null
          caption?: string | null
          media_type?: string
          storage_path?: string | null
          video_url?: string | null
          thumbnail_path?: string | null
          width?: number | null
          height?: number | null
          size_bytes?: number | null
          tags?: string[]
          is_public?: boolean
          taken_at?: string | null
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          album_id?: string | null
          category_id?: string | null
          title?: string | null
          caption?: string | null
          media_type?: string
          storage_path?: string | null
          video_url?: string | null
          thumbnail_path?: string | null
          width?: number | null
          height?: number | null
          size_bytes?: number | null
          tags?: string[]
          is_public?: boolean
          taken_at?: string | null
          sort_order?: number
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_items_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "media_albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "media_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_items_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      meeting_decisions: {
        Row: {
          id: string
          meeting_id: string
          decision_no: string | null
          decision: string
          responsible: string | null
          due_date: string | null
          status: string
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          meeting_id: string
          decision_no?: string | null
          decision: string
          responsible?: string | null
          due_date?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          meeting_id?: string
          decision_no?: string | null
          decision?: string
          responsible?: string | null
          due_date?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_decisions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_decisions_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_decisions_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      meetings: {
        Row: {
          id: string
          meeting_type: string
          meeting_no: string | null
          title: string
          meeting_date: string
          location: string | null
          mode: string
          attendees: string | null
          absentees: string | null
          quorum_met: boolean | null
          agenda: string | null
          minutes: string | null
          status: string
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          meeting_type?: string
          meeting_no?: string | null
          title: string
          meeting_date: string
          location?: string | null
          mode?: string
          attendees?: string | null
          absentees?: string | null
          quorum_met?: boolean | null
          agenda?: string | null
          minutes?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          meeting_type?: string
          meeting_no?: string | null
          title?: string
          meeting_date?: string
          location?: string | null
          mode?: string
          attendees?: string | null
          absentees?: string | null
          quorum_met?: boolean | null
          agenda?: string | null
          minutes?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meetings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meetings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      news: {
        Row: {
          id: string
          title: string
          slug: string
          excerpt: string | null
          body: string
          cover_path: string | null
          category: string
          status: string
          published_at: string | null
          is_featured: boolean
          initiative_id: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          title: string
          slug: string
          excerpt?: string | null
          body?: string
          cover_path?: string | null
          category?: string
          status?: string
          published_at?: string | null
          is_featured?: boolean
          initiative_id?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          title?: string
          slug?: string
          excerpt?: string | null
          body?: string
          cover_path?: string | null
          category?: string
          status?: string
          published_at?: string | null
          is_featured?: boolean
          initiative_id?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "news_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      pages: {
        Row: {
          id: string
          slug: string
          title: string
          summary: string | null
          body: string
          sort_order: number
          is_published: boolean
          show_in_menu: boolean
          seo_description: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          slug: string
          title: string
          summary?: string | null
          body?: string
          sort_order?: number
          is_published?: boolean
          show_in_menu?: boolean
          seo_description?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          slug?: string
          title?: string
          summary?: string | null
          body?: string
          sort_order?: number
          is_published?: boolean
          show_in_menu?: boolean
          seo_description?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pages_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      partner_agreements: {
        Row: {
          id: string
          partner_id: string
          agreement_no: string | null
          title: string
          agreement_type: string
          start_date: string | null
          end_date: string | null
          status: string
          value: number | null
          terms: string | null
          signed_by: string | null
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          partner_id: string
          agreement_no?: string | null
          title: string
          agreement_type?: string
          start_date?: string | null
          end_date?: string | null
          status?: string
          value?: number | null
          terms?: string | null
          signed_by?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          partner_id?: string
          agreement_no?: string | null
          title?: string
          agreement_type?: string
          start_date?: string | null
          end_date?: string | null
          status?: string
          value?: number | null
          terms?: string | null
          signed_by?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_agreements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_agreements_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_agreements_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      partner_correspondence: {
        Row: {
          id: string
          partner_id: string
          direction: string
          channel: string
          subject: string
          body: string | null
          corr_date: string
          reference_no: string | null
          follow_up_date: string | null
          status: string
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          partner_id: string
          direction?: string
          channel?: string
          subject: string
          body?: string | null
          corr_date?: string
          reference_no?: string | null
          follow_up_date?: string | null
          status?: string
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          partner_id?: string
          direction?: string
          channel?: string
          subject?: string
          body?: string | null
          corr_date?: string
          reference_no?: string | null
          follow_up_date?: string | null
          status?: string
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_correspondence_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_correspondence_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_correspondence_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      partners: {
        Row: {
          id: string
          name: string
          partner_type: string
          sector: string | null
          logo_path: string | null
          website: string | null
          contact_name: string | null
          contact_title: string | null
          phone: string | null
          email: string | null
          city: string | null
          address: string | null
          status: string
          is_public: boolean
          sort_order: number
          since_date: string | null
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          name: string
          partner_type?: string
          sector?: string | null
          logo_path?: string | null
          website?: string | null
          contact_name?: string | null
          contact_title?: string | null
          phone?: string | null
          email?: string | null
          city?: string | null
          address?: string | null
          status?: string
          is_public?: boolean
          sort_order?: number
          since_date?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          partner_type?: string
          sector?: string | null
          logo_path?: string | null
          website?: string | null
          contact_name?: string | null
          contact_title?: string | null
          phone?: string | null
          email?: string | null
          city?: string | null
          address?: string | null
          status?: string
          is_public?: boolean
          sort_order?: number
          since_date?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partners_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partners_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      partnership_requests: {
        Row: {
          id: string
          org_name: string
          contact_name: string
          phone: string
          email: string | null
          partner_type: string
          message: string | null
          status: string
          partner_id: string | null
          internal_notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          org_name: string
          contact_name: string
          phone: string
          email?: string | null
          partner_type?: string
          message?: string | null
          status?: string
          partner_id?: string | null
          internal_notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          org_name?: string
          contact_name?: string
          phone?: string
          email?: string | null
          partner_type?: string
          message?: string | null
          status?: string
          partner_id?: string | null
          internal_notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partnership_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partnership_requests_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partnership_requests_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      policies: {
        Row: {
          id: string
          title: string
          policy_type: string
          version: string
          status: string
          approved_at: string | null
          approved_meeting_id: string | null
          review_due: string | null
          owner: string | null
          description: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          title: string
          policy_type?: string
          version?: string
          status?: string
          approved_at?: string | null
          approved_meeting_id?: string | null
          review_due?: string | null
          owner?: string | null
          description?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          title?: string
          policy_type?: string
          version?: string
          status?: string
          approved_at?: string | null
          approved_meeting_id?: string | null
          review_due?: string | null
          owner?: string | null
          description?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policies_approved_meeting_id_fkey"
            columns: ["approved_meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policies_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policies_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      profiles: {
        Row: {
          id: string
          full_name: string
          email: string | null
          phone: string | null
          job_title: string | null
          avatar_path: string | null
          is_active: boolean
          last_seen_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string
          email?: string | null
          phone?: string | null
          job_title?: string | null
          avatar_path?: string | null
          is_active?: boolean
          last_seen_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          email?: string | null
          phone?: string | null
          job_title?: string | null
          avatar_path?: string | null
          is_active?: boolean
          last_seen_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      publications: {
        Row: {
          id: string
          title: string
          pub_type: string
          year: number | null
          summary: string | null
          file_path: string | null
          cover_path: string | null
          is_published: boolean
          published_at: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          title: string
          pub_type?: string
          year?: number | null
          summary?: string | null
          file_path?: string | null
          cover_path?: string | null
          is_published?: boolean
          published_at?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          title?: string
          pub_type?: string
          year?: number | null
          summary?: string | null
          file_path?: string | null
          cover_path?: string | null
          is_published?: boolean
          published_at?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publications_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publications_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      revenues: {
        Row: {
          id: string
          voucher_no: string | null
          revenue_date: string
          category_id: string
          amount: number
          donor_name: string | null
          donor_type: string
          payment_method: string
          reference_no: string | null
          restriction: string
          initiative_id: string | null
          budget_id: string | null
          description: string | null
          receipt_issued: boolean
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          voucher_no?: string | null
          revenue_date?: string
          category_id: string
          amount: number
          donor_name?: string | null
          donor_type?: string
          payment_method?: string
          reference_no?: string | null
          restriction?: string
          initiative_id?: string | null
          budget_id?: string | null
          description?: string | null
          receipt_issued?: boolean
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          voucher_no?: string | null
          revenue_date?: string
          category_id?: string
          amount?: number
          donor_name?: string | null
          donor_type?: string
          payment_method?: string
          reference_no?: string | null
          restriction?: string
          initiative_id?: string | null
          budget_id?: string | null
          description?: string | null
          receipt_issued?: boolean
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "revenues_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenues_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "finance_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenues_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenues_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenues_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      role_permissions: {
        Row: {
          role: Database["public"]["Enums"]["app_role"]
          module: Database["public"]["Enums"]["app_module"]
          can_read: boolean
          can_create: boolean
          can_update: boolean
          can_delete: boolean
        }
        Insert: {
          role: Database["public"]["Enums"]["app_role"]
          module: Database["public"]["Enums"]["app_module"]
          can_read?: boolean
          can_create?: boolean
          can_update?: boolean
          can_delete?: boolean
        }
        Update: {
          role?: Database["public"]["Enums"]["app_role"]
          module?: Database["public"]["Enums"]["app_module"]
          can_read?: boolean
          can_create?: boolean
          can_update?: boolean
          can_delete?: boolean
        }
        Relationships: []
      }
      settings: {
        Row: {
          key: string
          value: Json
          is_public: boolean
          description: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          key: string
          value?: Json
          is_public?: boolean
          description?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          key?: string
          value?: Json
          is_public?: boolean
          description?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      tasks: {
        Row: {
          id: string
          title: string
          description: string | null
          priority: string
          status: string
          assignee_id: string | null
          due_date: string | null
          completed_at: string | null
          related_module: Database["public"]["Enums"]["app_module"] | null
          related_id: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          priority?: string
          status?: string
          assignee_id?: string | null
          due_date?: string | null
          completed_at?: string | null
          related_module?: Database["public"]["Enums"]["app_module"] | null
          related_id?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          priority?: string
          status?: string
          assignee_id?: string | null
          due_date?: string | null
          completed_at?: string | null
          related_module?: Database["public"]["Enums"]["app_module"] | null
          related_id?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      user_roles: {
        Row: {
          user_id: string
          role: Database["public"]["Enums"]["app_role"]
          granted_at: string
          granted_by: string | null
        }
        Insert: {
          user_id: string
          role: Database["public"]["Enums"]["app_role"]
          granted_at?: string
          granted_by?: string | null
        }
        Update: {
          user_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          granted_at?: string
          granted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      volunteer_participations: {
        Row: {
          id: string
          volunteer_id: string
          initiative_id: string | null
          activity_date: string
          hours: number
          role: string | null
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          volunteer_id: string
          initiative_id?: string | null
          activity_date?: string
          hours: number
          role?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          volunteer_id?: string
          initiative_id?: string | null
          activity_date?: string
          hours?: number
          role?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "volunteer_participations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "volunteer_participations_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "volunteer_participations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "volunteer_participations_volunteer_id_fkey"
            columns: ["volunteer_id"]
            isOneToOne: false
            referencedRelation: "volunteers"
            referencedColumns: ["id"]
          }
        ]
      }
      volunteers: {
        Row: {
          id: string
          file_no: string | null
          full_name: string
          gender: string | null
          birth_date: string | null
          national_id: string | null
          phone: string
          email: string | null
          city: string
          district: string | null
          education: string | null
          occupation: string | null
          skills: string[]
          interests: string[]
          availability: string
          status: string
          source: string
          joined_at: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          notes: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          file_no?: string | null
          full_name: string
          gender?: string | null
          birth_date?: string | null
          national_id?: string | null
          phone: string
          email?: string | null
          city?: string
          district?: string | null
          education?: string | null
          occupation?: string | null
          skills?: string[]
          interests?: string[]
          availability?: string
          status?: string
          source?: string
          joined_at?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          file_no?: string | null
          full_name?: string
          gender?: string | null
          birth_date?: string | null
          national_id?: string | null
          phone?: string
          email?: string | null
          city?: string
          district?: string | null
          education?: string | null
          occupation?: string | null
          skills?: string[]
          interests?: string[]
          availability?: string
          status?: string
          source?: string
          joined_at?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          notes?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "volunteers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "volunteers_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      v_archive_documents: {
        Row: {
          id: string | null
          title: string | null
          category: string | null
          reference_no: string | null
          doc_date: string | null
          description: string | null
          tags: string[] | null
          confidentiality: string | null
          retention_until: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          attachments_count: number | null
        }
        Relationships: []
      }
      v_beneficiaries: {
        Row: {
          id: string | null
          file_no: string | null
          kind: string | null
          full_name: string | null
          national_id: string | null
          gender: string | null
          birth_date: string | null
          phone: string | null
          alt_phone: string | null
          city: string | null
          district: string | null
          address: string | null
          members_count: number | null
          category: string | null
          status: string | null
          housing: string | null
          monthly_income: number | null
          registered_at: string | null
          is_verified: boolean | null
          verified_at: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          benefits_count: number | null
          last_benefit_date: string | null
          meals_total: number | null
          members_registered: number | null
        }
        Relationships: []
      }
      v_benefit_records: {
        Row: {
          id: string | null
          beneficiary_id: string | null
          benefit_date: string | null
          benefit_type: string | null
          quantity: number | null
          unit: string | null
          description: string | null
          initiative_id: string | null
          distribution_id: string | null
          delivered_by: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          beneficiary_name: string | null
          beneficiary_file_no: string | null
          beneficiary_kind: string | null
          initiative_title: string | null
          distribution_no: string | null
        }
        Relationships: []
      }
      v_budget_lines: {
        Row: {
          id: string | null
          budget_id: string | null
          category_id: string | null
          planned_amount: number | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          category_name: string | null
          category_kind: string | null
          actual_amount: number | null
          pending_amount: number | null
          variance: number | null
          usage_pct: number | null
        }
        Relationships: []
      }
      v_budgets: {
        Row: {
          id: string | null
          name: string | null
          fiscal_year: number | null
          start_date: string | null
          end_date: string | null
          status: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          planned_revenue: number | null
          planned_expense: number | null
          actual_revenue: number | null
          actual_expense: number | null
        }
        Relationships: []
      }
      v_compliance_deadlines: {
        Row: {
          id: string | null
          title: string | null
          authority: string | null
          description: string | null
          due_date: string | null
          recurrence: string | null
          status: string | null
          submitted_at: string | null
          responsible_id: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          responsible_name: string | null
          effective_status: string | null
          days_left: number | null
        }
        Relationships: []
      }
      v_contact_messages: {
        Row: {
          id: string | null
          name: string | null
          phone: string | null
          email: string | null
          subject: string | null
          message: string | null
          status: string | null
          handled_by: string | null
          handled_at: string | null
          internal_notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          handled_by_name: string | null
        }
        Relationships: []
      }
      v_expenses: {
        Row: {
          id: string | null
          voucher_no: string | null
          expense_date: string | null
          category_id: string | null
          amount: number | null
          payee: string | null
          payment_method: string | null
          reference_no: string | null
          initiative_id: string | null
          budget_id: string | null
          description: string | null
          approval_status: string | null
          approved_by: string | null
          approved_at: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          category_name: string | null
          initiative_title: string | null
          budget_name: string | null
          approver_name: string | null
        }
        Relationships: []
      }
      v_finance_categories: {
        Row: {
          id: string | null
          name: string | null
          kind: string | null
          code: string | null
          parent_id: string | null
          is_active: boolean | null
          sort_order: number | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          parent_name: string | null
        }
        Relationships: []
      }
      v_food_distributions: {
        Row: {
          id: string | null
          distribution_no: string | null
          distributed_at: string | null
          receipt_id: string | null
          initiative_id: string | null
          location: string | null
          district: string | null
          beneficiaries_count: number | null
          families_count: number | null
          meals_count: number | null
          quantity: number | null
          unit: string | null
          distributed_by: string | null
          status: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          receipt_no: string | null
          source_display: string | null
          initiative_title: string | null
        }
        Relationships: []
      }
      v_food_receipts: {
        Row: {
          id: string | null
          receipt_no: string | null
          source_id: string | null
          source_name: string | null
          received_at: string | null
          food_type: string | null
          description: string | null
          quantity: number | null
          unit: string | null
          estimated_meals: number | null
          condition: string | null
          storage_location: string | null
          expiry_at: string | null
          initiative_id: string | null
          received_by: string | null
          status: string | null
          disposed_quantity: number | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          source_display: string | null
          source_type: string | null
          initiative_title: string | null
          net_quantity: number | null
          distributions_count: number | null
        }
        Relationships: []
      }
      v_food_sources: {
        Row: {
          id: string | null
          name: string | null
          source_type: string | null
          partner_id: string | null
          contact_name: string | null
          phone: string | null
          district: string | null
          address: string | null
          is_active: boolean | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          partner_name: string | null
          receipts_count: number | null
          meals_total: number | null
          last_receipt_at: string | null
        }
        Relationships: []
      }
      v_governance_indicators: {
        Row: {
          id: string | null
          code: string | null
          title: string | null
          standard: string | null
          period_year: number | null
          description: string | null
          status: string | null
          owner_id: string | null
          due_date: string | null
          evidence_notes: string | null
          score: number | null
          max_score: number | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          owner_name: string | null
          evidence_count: number | null
        }
        Relationships: []
      }
      v_initiatives: {
        Row: {
          id: string | null
          title: string | null
          slug: string | null
          summary: string | null
          description: string | null
          cover_path: string | null
          category: string | null
          status: string | null
          start_date: string | null
          end_date: string | null
          location: string | null
          target_meals: number | null
          target_beneficiaries: number | null
          budget_amount: number | null
          manager_id: string | null
          is_public: boolean | null
          is_featured: boolean | null
          sort_order: number | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          manager_name: string | null
          meals_saved: number | null
          meals_distributed: number | null
          volunteer_hours: number | null
          beneficiaries_served: number | null
        }
        Relationships: []
      }
      v_letters: {
        Row: {
          id: string | null
          letter_no: string | null
          direction: string | null
          reference_no: string | null
          letter_date: string | null
          subject: string | null
          sender: string | null
          recipient: string | null
          summary: string | null
          priority: string | null
          status: string | null
          partner_id: string | null
          assigned_to: string | null
          due_date: string | null
          archive_ref: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          partner_name: string | null
          assigned_name: string | null
          is_overdue: boolean | null
        }
        Relationships: []
      }
      v_media_albums: {
        Row: {
          id: string | null
          title: string | null
          slug: string | null
          description: string | null
          cover_path: string | null
          category_id: string | null
          initiative_id: string | null
          event_date: string | null
          is_public: boolean | null
          sort_order: number | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          category_name: string | null
          initiative_title: string | null
          items_count: number | null
        }
        Relationships: []
      }
      v_media_items: {
        Row: {
          id: string | null
          album_id: string | null
          category_id: string | null
          title: string | null
          caption: string | null
          media_type: string | null
          storage_path: string | null
          video_url: string | null
          thumbnail_path: string | null
          width: number | null
          height: number | null
          size_bytes: number | null
          tags: string[] | null
          is_public: boolean | null
          taken_at: string | null
          sort_order: number | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          album_title: string | null
          category_name: string | null
        }
        Relationships: []
      }
      v_meeting_decisions: {
        Row: {
          id: string | null
          meeting_id: string | null
          decision_no: string | null
          decision: string | null
          responsible: string | null
          due_date: string | null
          status: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          meeting_title: string | null
          meeting_date: string | null
          meeting_type: string | null
          is_overdue: boolean | null
        }
        Relationships: []
      }
      v_meetings: {
        Row: {
          id: string | null
          meeting_type: string | null
          meeting_no: string | null
          title: string | null
          meeting_date: string | null
          location: string | null
          mode: string | null
          attendees: string | null
          absentees: string | null
          quorum_met: boolean | null
          agenda: string | null
          minutes: string | null
          status: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          decisions_count: number | null
          open_decisions: number | null
        }
        Relationships: []
      }
      v_news: {
        Row: {
          id: string | null
          title: string | null
          slug: string | null
          excerpt: string | null
          body: string | null
          cover_path: string | null
          category: string | null
          status: string | null
          published_at: string | null
          is_featured: boolean | null
          initiative_id: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          initiative_title: string | null
        }
        Relationships: []
      }
      v_partner_agreements: {
        Row: {
          id: string | null
          partner_id: string | null
          agreement_no: string | null
          title: string | null
          agreement_type: string | null
          start_date: string | null
          end_date: string | null
          status: string | null
          value: number | null
          terms: string | null
          signed_by: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          partner_name: string | null
          days_to_expiry: number | null
          effective_status: string | null
        }
        Relationships: []
      }
      v_partner_correspondence: {
        Row: {
          id: string | null
          partner_id: string | null
          direction: string | null
          channel: string | null
          subject: string | null
          body: string | null
          corr_date: string | null
          reference_no: string | null
          follow_up_date: string | null
          status: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          partner_name: string | null
        }
        Relationships: []
      }
      v_partners: {
        Row: {
          id: string | null
          name: string | null
          partner_type: string | null
          sector: string | null
          logo_path: string | null
          website: string | null
          contact_name: string | null
          contact_title: string | null
          phone: string | null
          email: string | null
          city: string | null
          address: string | null
          status: string | null
          is_public: boolean | null
          sort_order: number | null
          since_date: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          active_agreements: number | null
          last_correspondence_date: string | null
          open_correspondence: number | null
        }
        Relationships: []
      }
      v_partnership_requests: {
        Row: {
          id: string | null
          org_name: string | null
          contact_name: string | null
          phone: string | null
          email: string | null
          partner_type: string | null
          message: string | null
          status: string | null
          partner_id: string | null
          internal_notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          partner_name: string | null
        }
        Relationships: []
      }
      v_policies: {
        Row: {
          id: string | null
          title: string | null
          policy_type: string | null
          version: string | null
          status: string | null
          approved_at: string | null
          approved_meeting_id: string | null
          review_due: string | null
          owner: string | null
          description: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          approved_meeting_title: string | null
          review_overdue: boolean | null
        }
        Relationships: []
      }
      v_revenues: {
        Row: {
          id: string | null
          voucher_no: string | null
          revenue_date: string | null
          category_id: string | null
          amount: number | null
          donor_name: string | null
          donor_type: string | null
          payment_method: string | null
          reference_no: string | null
          restriction: string | null
          initiative_id: string | null
          budget_id: string | null
          description: string | null
          receipt_issued: boolean | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          category_name: string | null
          initiative_title: string | null
          budget_name: string | null
        }
        Relationships: []
      }
      v_tasks: {
        Row: {
          id: string | null
          title: string | null
          description: string | null
          priority: string | null
          status: string | null
          assignee_id: string | null
          due_date: string | null
          completed_at: string | null
          related_module: Database["public"]["Enums"]["app_module"] | null
          related_id: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          assignee_name: string | null
          creator_name: string | null
          is_overdue: boolean | null
        }
        Relationships: []
      }
      v_users: {
        Row: {
          id: string | null
          full_name: string | null
          email: string | null
          phone: string | null
          job_title: string | null
          avatar_path: string | null
          is_active: boolean | null
          last_seen_at: string | null
          created_at: string | null
          updated_at: string | null
          roles: string[] | null
        }
        Relationships: []
      }
      v_volunteer_participations: {
        Row: {
          id: string | null
          volunteer_id: string | null
          initiative_id: string | null
          activity_date: string | null
          hours: number | null
          role: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          volunteer_name: string | null
          volunteer_file_no: string | null
          initiative_title: string | null
        }
        Relationships: []
      }
      v_volunteers: {
        Row: {
          id: string | null
          file_no: string | null
          full_name: string | null
          gender: string | null
          birth_date: string | null
          national_id: string | null
          phone: string | null
          email: string | null
          city: string | null
          district: string | null
          education: string | null
          occupation: string | null
          skills: string[] | null
          interests: string[] | null
          availability: string | null
          status: string | null
          source: string | null
          joined_at: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          notes: string | null
          created_at: string | null
          created_by: string | null
          updated_at: string | null
          updated_by: string | null
          total_hours: number | null
          participations_count: number | null
          last_activity_date: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      dashboard_series: {
        Args: { p_months?: number }
        Returns: Json
      }
      dashboard_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      global_search: {
        Args: { p_query: string; p_limit?: number }
        Returns: Json
      }
      has_permission: {
        Args: { p_module: Database["public"]["Enums"]["app_module"]; p_action?: string }
        Returns: boolean
      }
      has_role: {
        Args: { p_role: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      is_staff: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      my_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_album: {
        Args: { p_slug: string }
        Returns: Json
      }
      public_albums: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_home: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_initiative: {
        Args: { p_slug: string }
        Returns: Json
      }
      public_initiatives: {
        Args: { p_status?: string }
        Returns: Json
      }
      public_news_item: {
        Args: { p_slug: string }
        Returns: Json
      }
      public_news_list: {
        Args: { p_category?: string; p_page?: number; p_page_size?: number }
        Returns: Json
      }
      public_page: {
        Args: { p_slug: string }
        Returns: Json
      }
      public_partners: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_publications: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_site: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      report_period: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      submit_contact_message: {
        Args: { p_payload: Json }
        Returns: Json
      }
      submit_partnership_request: {
        Args: { p_payload: Json }
        Returns: Json
      }
      submit_volunteer_application: {
        Args: { p_payload: Json }
        Returns: Json
      }
    }
    Enums: {
      app_module: "dashboard" | "content" | "media" | "initiatives" | "volunteers" | "beneficiaries" | "food" | "partners" | "admin_affairs" | "finance" | "governance" | "reports" | "users" | "settings" | "audit"
      app_role: "admin" | "manager" | "finance" | "operations" | "volunteers" | "media" | "governance" | "viewer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type TableName = keyof PublicSchema["Tables"]
export type ViewName = keyof PublicSchema["Views"]
export type RelationName = TableName | ViewName
export type Tables<T extends TableName> = PublicSchema["Tables"][T]["Row"]
export type TablesInsert<T extends TableName> = PublicSchema["Tables"][T]["Insert"]
export type TablesUpdate<T extends TableName> = PublicSchema["Tables"][T]["Update"]
export type Views<T extends ViewName> = PublicSchema["Views"][T]["Row"]
export type Row<T extends RelationName> = T extends TableName ? Tables<T> : T extends ViewName ? Views<T> : never
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]

export const Constants = {
  public: {
    Enums: {
      app_module: ["dashboard", "content", "media", "initiatives", "volunteers", "beneficiaries", "food", "partners", "admin_affairs", "finance", "governance", "reports", "users", "settings", "audit"],
      app_role: ["admin", "manager", "finance", "operations", "volunteers", "media", "governance", "viewer"],
    },
  },
} as const

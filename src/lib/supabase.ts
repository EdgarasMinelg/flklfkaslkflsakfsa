import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = 'admin' | 'manager' | 'operative';

export interface SystemUser {
  id: string;
  role: UserRole;
  display_name: string;
  cert_expiry: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      system_users: {
        Row: SystemUser;
      };
      customers: {
        Row: {
          id: string;
          name: string;
          billing_email: string | null;
          phone: string | null;
          address: string | null;
          xero_contact_id: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
      };
      sites: {
        Row: {
          id: string;
          customer_id: string;
          name: string;
          address: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      plots: {
        Row: {
          id: string;
          site_id: string;
          plot_code: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      jobs: {
        Row: {
          id: string;
          job_date: string;
          customer_id: string;
          site_id: string;
          plot_id: string | null;
          clean_type_id: string;
          status: string;
          van_id: string | null;
          operative_user_id: string | null;
          is_additional_clean: boolean;
          pricing_version_id: string | null;
          calculated_price: number;
          price_notes: string | null;
          not_ready_issue: string | null;
          xero_invoice_id: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      clean_types: {
        Row: {
          id: string;
          code: string;
          label: string;
          description: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
      };
      vans: {
        Row: {
          id: string;
          label: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
      };
    };
  };
}

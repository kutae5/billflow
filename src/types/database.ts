export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "cancelled";
export type RecurringFrequency = "weekly" | "monthly" | "quarterly" | "yearly";

// Supabase CLI로 생성되는 타입과 호환되는 구조
// 실제 배포 시 `npx supabase gen types typescript` 로 재생성 권장
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          business_name: string;
          owner_name: string;
          email: string;
          phone: string;
          business_number: string;
          address: string;
          bank_name: string;
          bank_account: string;
          bank_holder: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          business_name?: string;
          owner_name?: string;
          phone?: string;
          business_number?: string;
          address?: string;
          bank_name?: string;
          bank_account?: string;
          bank_holder?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          business_name?: string;
          owner_name?: string;
          phone?: string;
          business_number?: string;
          address?: string;
          bank_name?: string;
          bank_account?: string;
          bank_holder?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      clients: {
        Row: {
          id: string;
          user_id: string;
          company_name: string;
          contact_name: string;
          email: string;
          phone: string;
          business_number: string;
          address: string;
          memo: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          company_name: string;
          contact_name?: string;
          email: string;
          phone?: string;
          business_number?: string;
          address?: string;
          memo?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          company_name?: string;
          contact_name?: string;
          email?: string;
          phone?: string;
          business_number?: string;
          address?: string;
          memo?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          user_id: string;
          client_id: string;
          invoice_number: string;
          status: InvoiceStatus;
          issue_date: string;
          due_date: string;
          subtotal: number;
          tax_amount: number;
          total_amount: number;
          notes: string;
          sent_at: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          client_id: string;
          invoice_number: string;
          status?: InvoiceStatus;
          issue_date: string;
          due_date: string;
          subtotal?: number;
          tax_amount?: number;
          total_amount?: number;
          notes?: string;
          sent_at?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          client_id?: string;
          invoice_number?: string;
          status?: InvoiceStatus;
          issue_date?: string;
          due_date?: string;
          subtotal?: number;
          tax_amount?: number;
          total_amount?: number;
          notes?: string;
          sent_at?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      invoice_items: {
        Row: {
          id: string;
          invoice_id: string;
          description: string;
          quantity: number;
          unit_price: number;
          amount: number;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_id: string;
          description: string;
          quantity?: number;
          unit_price?: number;
          amount?: number;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          invoice_id?: string;
          description?: string;
          quantity?: number;
          unit_price?: number;
          amount?: number;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      recurring_invoices: {
        Row: {
          id: string;
          user_id: string;
          client_id: string;
          frequency: RecurringFrequency;
          next_issue_date: string;
          is_active: boolean;
          template_data: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          client_id: string;
          frequency?: RecurringFrequency;
          next_issue_date: string;
          is_active?: boolean;
          template_data?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          client_id?: string;
          frequency?: RecurringFrequency;
          next_issue_date?: string;
          is_active?: boolean;
          template_data?: Json;
          created_at?: string;
          updated_at?: string;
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
}

// 편의 타입
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Client = Database["public"]["Tables"]["clients"]["Row"];
export type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
export type InvoiceItem = Database["public"]["Tables"]["invoice_items"]["Row"];
export type RecurringInvoice = Database["public"]["Tables"]["recurring_invoices"]["Row"];

export type InvoiceWithClient = Invoice & {
  clients: Client;
};

export type InvoiceWithItems = Invoice & {
  invoice_items: InvoiceItem[];
};

export type InvoiceDetail = Invoice & {
  clients: Client;
  invoice_items: InvoiceItem[];
};

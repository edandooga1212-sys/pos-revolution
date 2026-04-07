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
      businesses: {
        Row: {
          id: string;
          name: string;
          type: string;
          timezone: string;
          currency: string;
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          name: string;
          type: string;
          timezone: string;
          currency: string;
          settings: Json;
        };
        Update: {
          name?: string;
          type?: string;
          timezone?: string;
          currency?: string;
          settings?: Json;
        };
        Relationships: [];
      };
      locations: {
        Row: {
          id: string;
          business_id: string;
          name: string;
          address: string | null;
          phone: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          business_id: string;
          name: string;
          address?: string | null;
          phone?: string | null;
          is_active?: boolean;
        };
        Update: {
          business_id?: string;
          name?: string;
          address?: string | null;
          phone?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          business_id: string;
          name: string;
          color: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          business_id: string;
          name: string;
          color?: string | null;
          sort_order?: number;
        };
        Update: {
          business_id?: string;
          name?: string;
          color?: string | null;
          sort_order?: number;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          business_id: string;
          category_id: string | null;
          name: string;
          description: string | null;
          image_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          business_id: string;
          category_id?: string | null;
          name: string;
          description?: string | null;
          image_url?: string | null;
          is_active?: boolean;
        };
        Update: {
          business_id?: string;
          category_id?: string | null;
          name?: string;
          description?: string | null;
          image_url?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          name: string;
          sku: string | null;
          price: number;
          cost: number | null;
          created_at: string;
        };
        Insert: {
          product_id: string;
          name: string;
          sku?: string | null;
          price: number;
          cost?: number | null;
        };
        Update: {
          product_id?: string;
          name?: string;
          sku?: string | null;
          price?: number;
          cost?: number | null;
        };
        Relationships: [];
      };
      product_barcodes: {
        Row: {
          id: string;
          product_variant_id: string;
          barcode: string;
          type: string;
        };
        Insert: {
          product_variant_id: string;
          barcode: string;
          type: string;
        };
        Update: {
          product_variant_id?: string;
          barcode?: string;
          type?: string;
        };
        Relationships: [];
      };
      modifier_groups: {
        Row: {
          id: string;
          product_id: string;
          name: string;
          required: boolean;
          min_selections: number;
          max_selections: number;
          created_at: string;
        };
        Insert: {
          product_id: string;
          name: string;
          required?: boolean;
          min_selections?: number;
          max_selections?: number;
        };
        Update: {
          product_id?: string;
          name?: string;
          required?: boolean;
          min_selections?: number;
          max_selections?: number;
        };
        Relationships: [];
      };
      modifier_options: {
        Row: {
          id: string;
          group_id: string;
          name: string;
          price_adjustment: number;
          sort_order: number;
        };
        Insert: {
          group_id: string;
          name: string;
          price_adjustment?: number;
          sort_order?: number;
        };
        Update: {
          group_id?: string;
          name?: string;
          price_adjustment?: number;
          sort_order?: number;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          location_id: string;
          staff_id: string | null;
          total: number;
          tax: number;
          discount: number;
          payment_method: string;
          status: "completed" | "refunded" | "voided";
          created_at: string;
        };
        Insert: {
          location_id: string;
          staff_id?: string | null;
          total: number;
          tax: number;
          discount: number;
          payment_method: string;
          status: "completed" | "refunded" | "voided";
        };
        Update: {
          location_id?: string;
          staff_id?: string | null;
          total?: number;
          tax?: number;
          discount?: number;
          payment_method?: string;
          status?: "completed" | "refunded" | "voided";
        };
        Relationships: [];
      };
      transaction_line_items: {
        Row: {
          id: string;
          transaction_id: string;
          product_variant_id: string;
          quantity: number;
          unit_price: number;
          modifiers_snapshot: Json;
          subtotal: number;
        };
        Insert: {
          transaction_id: string;
          product_variant_id: string;
          quantity: number;
          unit_price: number;
          modifiers_snapshot: Json;
          subtotal: number;
        };
        Update: {
          transaction_id?: string;
          product_variant_id?: string;
          quantity?: number;
          unit_price?: number;
          modifiers_snapshot?: Json;
          subtotal?: number;
        };
        Relationships: [];
      };
      roles: {
        Row: {
          id: string;
          business_id: string;
          name: string;
          permissions: Json;
          created_at: string;
        };
        Insert: {
          business_id: string;
          name: string;
          permissions: Json;
        };
        Update: {
          business_id?: string;
          name?: string;
          permissions?: Json;
        };
        Relationships: [];
      };
      staff: {
        Row: {
          id: string;
          business_id: string;
          name: string;
          pin: string;
          role_id: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          business_id: string;
          name: string;
          pin: string;
          role_id?: string | null;
          is_active?: boolean;
        };
        Update: {
          business_id?: string;
          name?: string;
          pin?: string;
          role_id?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      user_business_access: {
        Row: {
          id: string;
          user_id: string;
          business_id: string;
          role: "owner" | "manager" | "viewer";
          created_at: string;
        };
        Insert: {
          user_id: string;
          business_id: string;
          role: "owner" | "manager" | "viewer";
        };
        Update: {
          user_id?: string;
          business_id?: string;
          role?: "owner" | "manager" | "viewer";
        };
        Relationships: [];
      };
      suppliers: {
        Row: {
          id: string;
          business_id: string;
          name: string;
          contact_name: string | null;
          email: string | null;
          phone: string | null;
          created_at: string;
        };
        Insert: {
          business_id: string;
          name: string;
          contact_name?: string | null;
          email?: string | null;
          phone?: string | null;
        };
        Update: {
          business_id?: string;
          name?: string;
          contact_name?: string | null;
          email?: string | null;
          phone?: string | null;
        };
        Relationships: [];
      };
      inventory_items: {
        Row: {
          id: string;
          business_id: string;
          name: string;
          unit: string;
          current_stock: number;
          reorder_point: number;
          supplier_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          business_id: string;
          name: string;
          unit: string;
          current_stock?: number;
          reorder_point?: number;
          supplier_id?: string | null;
        };
        Update: {
          business_id?: string;
          name?: string;
          unit?: string;
          current_stock?: number;
          reorder_point?: number;
          supplier_id?: string | null;
        };
        Relationships: [];
      };
      product_recipes: {
        Row: {
          product_variant_id: string;
          inventory_item_id: string;
          quantity_used: number;
        };
        Insert: {
          product_variant_id: string;
          inventory_item_id: string;
          quantity_used: number;
        };
        Update: {
          product_variant_id?: string;
          inventory_item_id?: string;
          quantity_used?: number;
        };
        Relationships: [];
      };
      reorder_rules: {
        Row: {
          id: string;
          inventory_item_id: string;
          min_stock: number;
          reorder_qty: number;
          auto_order: boolean;
        };
        Insert: {
          inventory_item_id: string;
          min_stock: number;
          reorder_qty: number;
          auto_order?: boolean;
        };
        Update: {
          inventory_item_id?: string;
          min_stock?: number;
          reorder_qty?: number;
          auto_order?: boolean;
        };
        Relationships: [];
      };
      purchase_orders: {
        Row: {
          id: string;
          supplier_id: string;
          status: "draft" | "sent" | "received";
          total: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          supplier_id: string;
          status?: "draft" | "sent" | "received";
          total: number;
        };
        Update: {
          supplier_id?: string;
          status?: "draft" | "sent" | "received";
          total?: number;
        };
        Relationships: [];
      };
      purchase_order_items: {
        Row: {
          id: string;
          purchase_order_id: string;
          inventory_item_id: string;
          quantity: number;
          unit_cost: number;
        };
        Insert: {
          purchase_order_id: string;
          inventory_item_id: string;
          quantity: number;
          unit_cost: number;
        };
        Update: {
          purchase_order_id?: string;
          inventory_item_id?: string;
          quantity?: number;
          unit_cost?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

// Convenience type aliases
export type Business = Database["public"]["Tables"]["businesses"]["Row"];
export type Location = Database["public"]["Tables"]["locations"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type ProductVariant = Database["public"]["Tables"]["product_variants"]["Row"];
export type ModifierGroup = Database["public"]["Tables"]["modifier_groups"]["Row"];
export type ModifierOption = Database["public"]["Tables"]["modifier_options"]["Row"];
export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
export type TransactionLineItem = Database["public"]["Tables"]["transaction_line_items"]["Row"];
export type Staff = Database["public"]["Tables"]["staff"]["Row"];
export type Role = Database["public"]["Tables"]["roles"]["Row"];
export type Supplier = Database["public"]["Tables"]["suppliers"]["Row"];
export type InventoryItem = Database["public"]["Tables"]["inventory_items"]["Row"];

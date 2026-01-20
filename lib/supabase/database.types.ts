// lib/supabase/database.types.ts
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
      categories: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          updated_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          name: string;
          sku: string | null;
          barcode: string | null;
          quantity: number;
          price: number;
          category_id: string | null;
          description: string | null;
          image_url: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          sku?: string | null;
          barcode?: string | null;
          quantity?: number;
          price?: number;
          category_id?: string | null;
          description?: string | null;
          image_url?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          sku?: string | null;
          barcode?: string | null;
          quantity?: number;
          price?: number;
          category_id?: string | null;
          description?: string | null;
          image_url?: string | null;
          updated_at?: string;
        };
      };
      inventory_logs: {
        Row: {
          id: string;
          product_id: string | null;
          action: 'CREATE' | 'UPDATE' | 'DELETE';
          user_id: string | null;
          changes: Json | null;
          previous_values: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id?: string | null;
          action: 'CREATE' | 'UPDATE' | 'DELETE';
          user_id?: string | null;
          changes?: Json | null;
          previous_values?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string | null;
          action?: 'CREATE' | 'UPDATE' | 'DELETE';
          user_id?: string | null;
          changes?: Json | null;
          previous_values?: Json | null;
        };
      };
    };
  };
}

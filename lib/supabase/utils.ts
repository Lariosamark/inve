import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from './database.types';

type ProductUpdate = Database['public']['Tables']['products']['Update'];
type ProductInsert = Database['public']['Tables']['products']['Insert'];

export async function updateProduct(
  supabase: SupabaseClient<Database>,
  id: string,
  data: ProductUpdate
) {
  const { data: updatedData, error } = await supabase
    .from('products')
    .update(data as any)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return updatedData;
}

export async function insertProduct(
  supabase: SupabaseClient<Database>,
  data: ProductInsert
) {
  const { data: insertedData, error } = await supabase
    .from('products')
    .insert([data as any])
    .select()
    .single();

  if (error) throw error;
  return insertedData;
}

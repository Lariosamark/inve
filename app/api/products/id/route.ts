// app/api/products/[id]/route.ts
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { Database } from '@/lib/supabase/database.types';
import { updateProduct } from '@/lib/supabase/utils'; // Import the new utility

type Product = Database['public']['Tables']['products']['Row'];
type ProductUpdate = Database['public']['Tables']['products']['Update'];

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseServerClient();

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(name)')
      .eq('id', params.id)
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: 'Product not found' },
      { status: 404 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseServerClient();
  const { id } = params;

  try {
    const body = (await request.json()) as ProductUpdate;
    const updatedData = await updateProduct(supabase, id, body);

    return NextResponse.json(updatedData);
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json(
      { error: 'Failed to update product' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseServerClient();

  try {
    // First, fetch the product data to store in audit log
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', params.id)
      .single();

    if (fetchError) throw fetchError;
    if (!product) throw new Error('Product not found');

    // Get current user for audit log
    const { data: { user } } = await supabase.auth.getUser();

    // Create audit log entry BEFORE deleting (product_id must exist for foreign key constraint)
    // Store the product_id in the log entry while the product still exists
    const { error: logError } = await supabase
      .from('inventory_logs')
      .insert({
        product_id: params.id, // Product still exists at this point
        action: 'DELETE',
        user_id: user?.id || null,
        previous_values: product as any,
      } as any);

    if (logError) {
      // If log creation fails, we can still proceed with deletion
      // but log the error for debugging
      console.warn('Warning: Could not create audit log before deletion:', logError);
    }

    // Try to delete the product
    // If there's a trigger issue, try using the safe_delete_product RPC function
    let { error } = await supabase
      .from('products')
      .delete()
      .eq('id', params.id);

    if (error && error.code === '23503' && error.message?.includes('inventory_logs')) {
      // Trigger error detected - try using the safe delete function as fallback
      const { data: deleteSuccess, error: rpcError } = await (supabase.rpc as any)('safe_delete_product', {
        product_uuid: params.id
      });
      
      if (rpcError || !deleteSuccess) {
        // RPC function doesn't exist or failed
        return NextResponse.json(
          { 
            error: 'Delete failed due to database trigger issue. Please run migration: supabase/migrations/002_fix_delete_trigger.sql' 
          },
          { status: 500 }
        );
      } else {
        // RPC function succeeded
        return NextResponse.json({ message: 'Product deleted' });
      }
    } else if (error) {
      throw error;
    }

    return NextResponse.json({ message: 'Product deleted' });
  } catch (error: any) {
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete product' },
      { status: 500 }
    );
  }
}
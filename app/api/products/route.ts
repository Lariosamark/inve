import { getSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { Database } from '@/lib/supabase/database.types';
import { insertProduct } from '@/lib/supabase/utils'; // Import the new utility

type ProductInsert = Database['public']['Tables']['products']['Insert'];

export async function GET(request: Request) {
  const supabase = getSupabaseServerClient();
  const { searchParams } = new URL(request.url);
  const barcode = searchParams.get('barcode');

  try {
    let query = supabase.from('products').select('*, categories(name)');

    if (barcode) {
      query = query.eq('barcode', barcode);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const supabase = getSupabaseServerClient();

  try {
    const body = (await request.json()) as ProductInsert;
    const insertedData = await insertProduct(supabase, body);

    return NextResponse.json(insertedData);
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}
// app/api/products/export/route.ts
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { Database } from '@/lib/supabase/database.types';

export async function GET() {
  try {
    // Use service role client (bypasses RLS)
    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!, // Add to .env.local
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    const { data, error } = await supabase
      .from('products')
      .select('*, categories(name)');

    if (error) throw error;

    if (!data || data.length === 0) {
      return new NextResponse('Name,SKU,Barcode,Quantity,Price,Category\n', {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="inventory.csv"'
        }
      });
    }

    const headers = ['Name', 'SKU', 'Barcode', 'Quantity', 'Price', 'Category'];
    const rows = data.map((p: any) => [
      p.name,
      p.sku || '',
      p.barcode || '',
      p.quantity,
      p.price,
      p.categories?.name || ''
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="inventory.csv"'
      }
    });

  } catch (error: any) {
    console.error('Export error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
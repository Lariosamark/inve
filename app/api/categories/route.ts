// app/api/categories/route.ts
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = getSupabaseServerClient();

  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .in('name', ['Access Point', 'Router', 'Network Box', 'UTP'])
      .order('name');

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}
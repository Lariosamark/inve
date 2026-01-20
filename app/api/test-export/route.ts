// app/api/test-export/route.ts
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    console.log('Test export started');
    
    // Simple CSV without database
    const csv = 'Name,Price\n"Test Product",10.99\n"Another Product",20.99';
    
    console.log('CSV created:', csv);
    
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="test.csv"'
      }
    });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
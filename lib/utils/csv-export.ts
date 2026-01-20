import { Database } from '@/lib/supabase/database.types';

type Product = Database['public']['Tables']['products']['Row'];

export function exportToCSV(products: Product[], filename?: string) {
  // Define CSV headers
  const headers = [
    'ID',
    'Name',
    'SKU',
    'Barcode',
    'Quantity',
    'Price',
    'Category ID',
    'Description',
    'Image URL',
    'Created At',
    'Updated At'
  ];

  // Convert products to CSV rows
  const rows = products.map(product => [
    product.id,
    product.name,
    product.sku || '',
    product.barcode || '',
    product.quantity,
    product.price,
    product.category_id || '',
    product.description || '',
    product.image_url || '',
    product.created_at,
    product.updated_at
  ]);

  // Escape CSV values (handle commas and quotes)
  const escapeCSVValue = (value: any): string => {
    if (value === null || value === undefined) return '';
    const stringValue = String(value);
    if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  };

  // Build CSV content
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(escapeCSVValue).join(','))
  ].join('\n');

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename || `inventory-${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function parseCSV(csvText: string): any[] {
  const lines = csvText.split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  const data = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    
    const values = lines[i].split(',').map(v => v.trim());
    const row: any = {};
    
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    
    data.push(row);
  }

  return data;
}
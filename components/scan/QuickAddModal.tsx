// components/scan/QuickAddModal.tsx
'use client';

import { useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Database } from '@/lib/supabase/database.types';
import { useCategories } from '@/lib/hooks/useProducts';

interface QuickAddModalProps {
  barcode: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type ProductInsert = Database['public']['Tables']['products']['Insert'];

export function QuickAddModal({ barcode, isOpen, onClose, onSuccess }: QuickAddModalProps) {
  const [formData, setFormData] = useState<Omit<ProductInsert, 'barcode' | 'id' | 'created_at' | 'updated_at' | 'image_url' | 'created_by'>>({
    name: '',
    sku: '',
    quantity: 1,
    price: 0,
    category_id: null,
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const { categories } = useCategories();
  const supabase = getSupabaseClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const productData: ProductInsert = {
        name: formData.name,
        ...(formData.sku && { sku: formData.sku }),
        ...(barcode && { barcode: barcode }),
        quantity: formData.quantity,
        price: formData.price,
        ...(formData.category_id && { category_id: formData.category_id }),
        ...(formData.description && { description: formData.description }),
      };
      const { error } = await supabase.from('products').insert([productData] as any);

      if (error) throw error;

      onSuccess();
      onClose();
      setFormData({
        name: '',
        sku: '',
        quantity: 1,
        price: 0,
        category_id: null,
        description: ''
      });
    } catch (error) {
      console.error('Error creating product:', error);
      alert('Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold mb-4">Add New Product</h2>
        <p className="text-gray-600 mb-4">Barcode: <span className="font-mono font-semibold">{barcode}</span></p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Product Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">SKU</label>
            <input
              type="text"
              value={formData.sku ?? ''}
              onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Quantity *</label>
              <input
                type="number"
                required
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Price *</label>
              <input
                type="text"
                required
                min="0"
                step="0.01"
                value={String(formData.price)}
                onChange={(e) => {
                  const rawValue = e.target.value;
                  const numericValue = rawValue.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
                  setFormData({ ...formData, price: numericValue === '' ? 0 : parseFloat(numericValue) });
                }}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select
              value={formData.category_id ?? ''}
              onChange={(e) => setFormData({ ...formData, category_id: e.target.value === '' ? null : e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">Select a category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={formData.description ?? ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
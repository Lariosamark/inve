// app/dashboard/products/[id]/page.tsx
'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { useProduct } from '@/lib/hooks/useProducts';
import { ProductForm } from '@/components/products/ProductForm';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Database } from '@/lib/supabase/database.types';
import { updateProduct } from '@/lib/supabase/utils';

type ProductUpdate = Database['public']['Tables']['products']['Update'];

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function EditProductPage({ params }: PageProps) {
  const router = useRouter();
  const { id } = use(params);
  const { product, loading, error } = useProduct(id);
  const supabase = getSupabaseClient();

  const handleUpdate = async (data: ProductUpdate) => {
    try {
      if (!data.name) {
        throw new Error('Product name is required');
      }

      const updateData: ProductUpdate = {
        name: data.name,
        sku: data.sku === '' ? null : data.sku,
        barcode: data.barcode === '' ? null : data.barcode,
        quantity: data.quantity,
        price: data.price,
        category_id: data.category_id === '' ? null : data.category_id,
        description: data.description === '' ? null : data.description,
        image_url: data.image_url === '' ? null : data.image_url,
      };

      await updateProduct(supabase, id, updateData);
      
      // Navigate back to products list after successful update
      router.push('/dashboard/products');
    } catch (error) {
      console.error('Error updating product:', error);
      alert('Failed to update product');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 dark:border-slate-700 border-t-blue-600"></div>
          <p className="text-gray-600 dark:text-gray-400 font-medium">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 font-medium mb-4">
            {error || 'Product not found'}
          </p>
          <button
            onClick={() => router.push('/dashboard/products')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Products
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4">
        <div>
          <button
            onClick={() => router.push('/dashboard/products')}
            className="mb-4 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Products
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Edit Product</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Update product information
          </p>
        </div>
      </div>

      {/* Product Form */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Edit Product</h2>
              <p className="text-blue-100 text-sm">{product.name}</p>
            </div>
          </div>
        </div>
        <div className="p-6">
          <ProductForm
            product={product}
            onSubmit={handleUpdate}
            onCancel={() => router.push('/dashboard/products')}
          />
        </div>
      </div>
    </div>
  );
}


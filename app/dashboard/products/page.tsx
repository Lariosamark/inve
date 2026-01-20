'use client';

import { useState, useEffect } from 'react';
import { useProducts } from '@/lib/hooks/useProducts';
import { useRealtimeProducts } from '@/lib/hooks/useRealtime';
import { ProductTable } from '@/components/products/ProductTable';
import { ProductForm } from '@/components/products/ProductForm';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Database } from '@/lib/supabase/database.types';
import { insertProduct } from '@/lib/supabase/utils';
import { useRouter } from 'next/navigation';

type Product = Database['public']['Tables']['products']['Insert'];
type ProductInsert = Database['public']['Tables']['products']['Insert'];
type ProductUpdate = Database['public']['Tables']['products']['Update'];

interface Category {
  id: string;
  name: string;
}

export default function ProductsPage() {
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [categories, setCategories] = useState<Category[]>([]);
  const { products, loading, refetch } = useProducts();
  useRealtimeProducts(refetch);
  const supabase = getSupabaseClient();
  const router = useRouter();

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (!error && data) {
        setCategories(data);
      }
    };

    fetchCategories();
  }, [supabase]);

  const handleCreate = async (data: ProductInsert | ProductUpdate) => {
    // Ensure name is present for inserts
    if (!data.name) {
      throw new Error('Product name is required');
    }
    
    const productData: ProductInsert = {
      name: data.name,
      sku: data.sku === '' ? null : data.sku,
      barcode: data.barcode === '' ? null : data.barcode,
      quantity: data.quantity,
      price: data.price,
      category_id: data.category_id === '' ? null : data.category_id,
      description: data.description === '' ? null : data.description,
      image_url: data.image_url === '' ? null : data.image_url,
      ...('created_by' in data && { created_by: data.created_by === '' ? null : data.created_by }),
    };
    const { error } = await supabase.from('products').insert([productData] as any);
    if (!error) {
      setShowForm(false);
      refetch();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    
    try {
      // First, fetch the product data to store in audit log
      const { data: product, error: fetchError } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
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
          product_id: id, // Product still exists at this point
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
      let { error } = await supabase.from('products').delete().eq('id', id);
      
      if (error && error.code === '23503' && error.message?.includes('inventory_logs')) {
        // Trigger error detected - try using the safe delete function as fallback
        console.log('Trigger error detected, trying safe_delete_product RPC function...');
        const { data: deleteSuccess, error: rpcError } = await (supabase.rpc as any)('safe_delete_product', {
          product_uuid: id
        });
        
        if (rpcError || !deleteSuccess) {
          // RPC function doesn't exist or failed - show migration instructions
          alert(
            'Delete failed due to database trigger issue.\n\n' +
            'Please run the migration: supabase/migrations/002_fix_delete_trigger.sql\n\n' +
            'This will fix the trigger and create a safe delete function.\n\n' +
            'To run the migration:\n' +
            '1. Open your Supabase dashboard\n' +
            '2. Go to SQL Editor\n' +
            '3. Copy and paste the contents of 002_fix_delete_trigger.sql\n' +
            '4. Run the migration'
          );
          throw error; // Throw original error
        } else {
          // RPC function succeeded
          console.log('Product deleted successfully using safe_delete_product function');
          refetch();
          return;
        }
      } else if (error) {
        // Different error
        throw error;
      }
      
      refetch();
    } catch (error) {
      console.error('Error deleting product:', JSON.stringify(error, null, 2));
      // Error message already shown in the if block above for trigger errors
      if ((error as any)?.code !== '23503') {
        alert('Failed to delete product');
      }
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'all' || product.category_id === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 dark:border-slate-700 border-t-blue-600"></div>
          <p className="text-gray-600 dark:text-gray-400 font-medium">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Products</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage your product inventory • {products.length} {products.length === 1 ? 'item' : 'items'} total
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={async () => {
              const response = await fetch('/api/products/export');
              const blob = await response.blob();
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `products-${new Date().toISOString()}.csv`;
              a.click();
            }}
            className="inline-flex items-center justify-center px-4 py-2.5 border-2 border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 font-semibold rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export
          </button>
          
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center justify-center px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-all shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Product
          </button>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search by name or SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white dark:bg-slate-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>
          
          {/* Category Dropdown */}
          <div className="sm:w-64 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white dark:bg-slate-900 text-gray-900 dark:text-white appearance-none cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
          
          {(searchQuery || selectedCategory !== 'all') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="sm:w-auto px-4 py-2.5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 font-medium transition-colors"
            >
              Clear
            </button>
          )}
        </div>
        
        {(searchQuery || selectedCategory !== 'all') && (
          <div className="mt-3 text-sm text-gray-600 dark:text-gray-400">
            Found <span className="font-semibold text-gray-900 dark:text-white">{filteredProducts.length}</span> {filteredProducts.length === 1 ? 'product' : 'products'}
            {selectedCategory !== 'all' && (
              <span> in <span className="font-semibold text-gray-900 dark:text-white">
                {categories.find(c => c.id === selectedCategory)?.name}
              </span></span>
            )}
          </div>
        )}
      </div>

      {/* Product Form */}
      {showForm && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Create New Product</h2>
                <p className="text-blue-100 text-sm">Fill in the product details below</p>
              </div>
            </div>
            <button
              onClick={() => setShowForm(false)}
              className="text-white/80 hover:text-white hover:bg-white/10 p-2 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="p-6">
            <ProductForm
              onSubmit={handleCreate}
              onCancel={() => setShowForm(false)}
            />
          </div>
        </div>
      )}

      {/* Products Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Product Inventory</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {filteredProducts.length === 0 ? 'No products found' : `Showing ${filteredProducts.length} ${filteredProducts.length === 1 ? 'product' : 'products'}`}
          </p>
        </div>
        <ProductTable products={filteredProducts} onDelete={handleDelete} />
      </div>

      {/* Empty State */}
      {!loading && products.length === 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No products yet</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">Get started by adding your first product to the inventory.</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center justify-center px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Your First Product
          </button>
        </div>
      )}
    </div>
  );
}
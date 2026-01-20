
import { Database } from '@/lib/supabase/database.types';
import Link from 'next/link';
import { formatCurrency, getStockStatus } from '@/lib/utils/validators';

type Product = Database['public']['Tables']['products']['Row'];

interface ProductCardProps {
  product: Product;
  onDelete?: (id: string) => void;
}

export function ProductCard({ product, onDelete }: ProductCardProps) {
  const stockStatus = getStockStatus(product.quantity);

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-100 overflow-hidden group hover:shadow-lg transition-all duration-200">
      {/* Product Image */}
      {product.image_url ? (
        <div className="aspect-video w-full overflow-hidden bg-gray-100">
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        </div>
      ) : (
        <div className="aspect-video w-full bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
          <svg className="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        </div>
      )}

      <div className="p-5">
        {/* Product Name */}
        <h3 className="text-xl font-semibold text-gray-900 mb-2 line-clamp-2">
          {product.name}
        </h3>

        {/* SKU & Barcode */}
        <div className="space-y-1 text-sm text-gray-600 mb-3">
          {product.sku && (
            <p>
              SKU: <span className="font-mono font-medium text-gray-800">{product.sku}</span>
            </p>
          )}
          {product.barcode && (
            <p>
              Barcode: <span className="font-mono font-medium text-gray-800">{product.barcode}</span>
            </p>
          )}
        </div>

        {/* Description */}
        {product.description && (
          <p className="text-sm text-gray-500 mb-4 line-clamp-2">
            {product.description}
          </p>
        )}

        {/* Price & Stock */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-3xl font-bold text-gray-900">
              {formatCurrency(Number(product.price))}
            </p>
          </div>
          <div className="text-right">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                stockStatus.color === 'green'
                  ? 'bg-green-100 text-green-800'
                  : stockStatus.color === 'yellow'
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {product.quantity} in stock
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Link
            href={`/dashboard/products/${product.id}`}
            className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors duration-200 shadow-sm"
          >
            Edit
          </Link>
          {onDelete && (
            <button
              onClick={() => {
                if (confirm('Are you sure you want to delete this product?')) {
                  onDelete(product.id);
                }
              }}
              className="px-4 py-2 bg-red-50 text-red-700 text-sm font-medium rounded-md hover:bg-red-100 transition-colors duration-200"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
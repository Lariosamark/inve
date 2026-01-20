// app/(dashboard)/scan/page.tsx
'use client';

import { useState, useCallback } from 'react';
import { BarcodeListener } from '@/components/scan/BarcodeListener';
import { QuickAddModal } from '@/components/scan/QuickAddModal';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Database } from '@/lib/supabase/database.types';

type Product = Database['public']['Tables']['products']['Row'];

export default function ScanModePage() {
  const [scannedProduct, setScannedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastBarcode, setLastBarcode] = useState('');
  const [message, setMessage] = useState('');
  const [scanning, setScanning] = useState(false);
  const supabase = getSupabaseClient();

  const handleBarcodeScanned = useCallback(async (barcode: string) => {
    setScanning(true);
    setMessage(`Scanning: ${barcode}...`);
    setLastBarcode(barcode);

    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('barcode', barcode)
        .single();

      const productData = data as any; // Explicitly cast data to any

      if (error) {
        if (error.code === 'PGRST116') {
          // Product not found
          setMessage(`Product not found. Create new product?`);
          setScannedProduct(null);
          setIsModalOpen(true);
        } else {
          throw error;
        }
      } else if (productData) {
        // Product found
        setScannedProduct(productData);
        setMessage(`Found: ${productData.name}`);
      } else {
        // Product not found, even though no error was thrown (shouldn't happen with .single() but for type safety)
        setMessage(`Product not found. Create new product?`);
        setScannedProduct(null);
        setIsModalOpen(true);
      }
    } catch (error) {
      console.error('Error scanning barcode:', error);
      setMessage('Error scanning barcode');
    } finally {
      setScanning(false);
    }
  }, []);

  const handleQuantityChange = async (change: number) => {
    if (!scannedProduct) return;

    const newQuantity = Math.max(0, scannedProduct.quantity + change);

    try {
      const { error } = await (supabase as any)
        .from('products')
        .update({ quantity: newQuantity })
        .eq('id', scannedProduct.id);

      if (error) throw error;

      setScannedProduct({ ...scannedProduct, quantity: newQuantity });
      setMessage(`Quantity updated: ${newQuantity}`);
    } catch (error) {
      console.error('Error updating quantity:', error);
      setMessage('Failed to update quantity');
    }
  };

  const handleModalSuccess = async () => {
    setMessage('Product created successfully!');
    // Automatically search for the newly created product
    handleBarcodeScanned(lastBarcode);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 lg:p-8">
      <BarcodeListener onBarcodeScanned={handleBarcodeScanned} enabled={!isModalOpen} />
      
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-2">Scan Mode</h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">Scan a barcode to get started</p>
        </div>

        {/* Scanner Status */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8 border border-gray-100 dark:border-gray-700 mb-6">
          <div className="flex items-center justify-center mb-6">
            <div className={`w-28 h-28 rounded-full flex items-center justify-center transition-all duration-300 ${scanning ? 'bg-yellow-100 dark:bg-yellow-900/30 animate-pulse ring-4 ring-yellow-200 dark:ring-yellow-800/50' : 'bg-green-100 dark:bg-green-900/30 ring-4 ring-green-200 dark:ring-green-800/50'}`}>
              <svg
                className={`w-14 h-14 transition-colors duration-300 ${scanning ? 'text-yellow-700 dark:text-yellow-400' : 'text-green-700 dark:text-green-400'}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
                />
              </svg>
            </div>
          </div>
          <p className="text-center text-2xl font-bold text-gray-800 dark:text-white">{message || 'Ready to scan'}</p>
        </div>

        {/* Product Display */}
        {scannedProduct && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8 border border-gray-100 dark:border-gray-700 animate-fadeIn">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{scannedProduct.name}</h2>
                <p className="text-gray-600 dark:text-gray-400">SKU: <span className="font-mono font-medium">{scannedProduct.sku || 'N/A'}</span></p>
                <p className="text-gray-600 dark:text-gray-400">Barcode: <span className="font-mono font-medium">{scannedProduct.barcode}</span></p>
              </div>
              <div className="text-left md:text-right">
                <p className="text-sm text-gray-500">Price</p>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400">${scannedProduct.price.toFixed(2)}</p>
              </div>
            </div>

            {scannedProduct.description && (
              <p className="text-gray-700 dark:text-gray-300 mb-6">{scannedProduct.description}</p>
            )}

            {/* Quantity Control */}
            <div className="border-t border-gray-100 dark:border-gray-700 pt-6">
              <p className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-3">Adjust Quantity</p>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => handleQuantityChange(-1)}
                  className="w-16 h-16 rounded-xl bg-red-500 text-white text-3xl font-bold hover:bg-red-600 transition-colors shadow-md"
                >
                  -
                </button>
                <div className="flex-1 text-center">
                  <p className="text-6xl font-extrabold text-gray-900 dark:text-white">{scannedProduct.quantity}</p>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">in stock</p>
                </div>
                <button
                  onClick={() => handleQuantityChange(1)}
                  className="w-16 h-16 rounded-xl bg-green-500 text-white text-3xl font-bold hover:bg-green-600 transition-colors shadow-md"
                >
                  +
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-5">
                <button
                  onClick={() => handleQuantityChange(-10)}
                  className="py-3 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900 transition-colors font-medium"
                >
                  -10
                </button>
                <button
                  onClick={() => handleQuantityChange(-5)}
                  className="py-3 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900 transition-colors font-medium"
                >
                  -5
                </button>
                <button
                  onClick={() => handleQuantityChange(-1)}
                  className="py-3 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900 transition-colors font-medium"
                >
                  -1
                </button>
                <button
                  onClick={() => handleQuantityChange(1)}
                  className="py-3 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900 transition-colors font-medium"
                >
                  +1
                </button>
                <button
                  onClick={() => handleQuantityChange(5)}
                  className="py-3 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900 transition-colors font-medium"
                >
                  +5
                </button>
                <button
                  onClick={() => handleQuantityChange(10)}
                  className="py-3 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900 transition-colors font-medium"
                >
                  +10
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8 border border-gray-100 dark:border-gray-700">
          <h3 className="font-bold text-2xl text-gray-900 dark:text-white mb-4">Instructions</h3>
          <ul className="space-y-3 text-gray-700 dark:text-gray-300 text-base">
            <li className="flex items-start">
              <span className="mr-3 text-blue-600 dark:text-blue-400">•</span>
              <span>Use your handheld scanner to scan product barcodes.</span>
            </li>
            <li className="flex items-start">
              <span className="mr-3 text-blue-600 dark:text-blue-400">•</span>
              <span>If a product is found, use the +/- buttons to adjust its quantity.</span>
            </li>
            <li className="flex items-start">
              <span className="mr-3 text-blue-600 dark:text-blue-400">•</span>
              <span>If a product is not found, you'll be prompted to create a new one.</span>
            </li>
            <li className="flex items-start">
              <span className="mr-3 text-blue-600 dark:text-blue-400">•</span>
              <span>Scan the same barcode multiple times to quickly increment quantity.</span>
            </li>
          </ul>
        </div>
      </div>

      <QuickAddModal
        barcode={lastBarcode}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleModalSuccess}
      />
    </div>
  );
}
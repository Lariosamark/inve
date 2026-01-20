// components/history/AuditLog.tsx
'use client';

import { useState, useEffect } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Database } from '@/lib/supabase/database.types';
import { formatDate } from '@/lib/utils/validators';

type InventoryLog = Database['public']['Tables']['inventory_logs']['Row'] & {
  products?: { name: string } | null;
};

interface AuditLogProps {
  productId?: string;
  limit?: number;
  showFilters?: boolean;
}

export function AuditLog({ productId, limit = 50, showFilters = true }: AuditLogProps) {
  const [logs, setLogs] = useState<InventoryLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'CREATE' | 'UPDATE' | 'DELETE'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const supabase = getSupabaseClient();

  useEffect(() => {
    fetchLogs();
  }, [filter, productId]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('inventory_logs')
        .select('*, products(name)')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (filter !== 'all') {
        query = query.eq('action', filter);
      }

      if (productId) {
        query = query.eq('product_id', productId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setLogs(data || []);
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'CREATE':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        );
      case 'UPDATE':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        );
      case 'DELETE':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        );
      default:
        return null;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'CREATE':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'UPDATE':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'DELETE':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatChanges = (log: InventoryLog) => {
    if (!log.changes) return null;
    
    const changes = log.changes as any;
    const changeEntries = Object.entries(changes).filter(
      ([_, value]) => value !== undefined && value !== null && value !== ''
    );
    
    if (changeEntries.length === 0) return null;

    return (
      <div className="mt-2 space-y-1">
        {changeEntries.map(([key, value]) => (
          <div key={key} className="flex items-start gap-2 text-sm">
            <span className="font-medium text-gray-600 capitalize">{key}:</span>
            <span className="text-gray-900">{String(value)}</span>
          </div>
        ))}
      </div>
    );
  };

  const filteredLogs = logs.filter(log => {
    if (!searchTerm) return true;
    const productName = log.products?.name?.toLowerCase() || '';
    return productName.includes(searchTerm.toLowerCase());
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
          <p className="text-gray-600">Loading audit logs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      {showFilters && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <input
              type="text"
              placeholder="Search by product name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
            
            {/* Action Filter */}
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilter('CREATE')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'CREATE'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Created
              </button>
              <button
                onClick={() => setFilter('UPDATE')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'UPDATE'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Updated
              </button>
              <button
                onClick={() => setFilter('DELETE')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'DELETE'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Deleted
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logs Timeline */}
      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-gray-500 text-lg">No audit logs found</p>
            <p className="text-gray-400 text-sm mt-1">Activity will appear here as changes are made</p>
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div
              key={log.id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-4">
                {/* Action Icon */}
                <div className={`flex-shrink-0 w-10 h-10 rounded-full border-2 flex items-center justify-center ${getActionColor(log.action)}`}>
                  {getActionIcon(log.action)}
                </div>

                {/* Log Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                        <h4 className="font-semibold text-gray-900">
                          {log.products?.name || 'Unknown Product'}
                        </h4>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatDate(log.created_at)}
                      </p>
                    </div>
                  </div>

                  {/* Changes */}
                  {formatChanges(log)}

                  {/* Previous Values (for deletes) */}
                  {log.action === 'DELETE' && log.previous_values && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                      <p className="text-xs font-semibold text-gray-600 mb-2">Deleted Product Details:</p>
                      <div className="text-sm text-gray-700 space-y-1">
                        {Object.entries(log.previous_values as any)
                          .filter(([key]) => !['id', 'created_at', 'updated_at', 'created_by', 'image_url'].includes(key))
                          .map(([key, value]) => (
                            <div key={key} className="flex gap-2">
                              <span className="font-medium capitalize">{key}:</span>
                              <span>{String(value || 'N/A')}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Load More (if needed) */}
      {filteredLogs.length === limit && (
        <div className="text-center py-4">
          <button
            onClick={fetchLogs}
            className="px-6 py-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Load more logs
          </button>
        </div>
      )}
    </div>
  );
}

// Alternative compact version for use in product detail pages
export function CompactAuditLog({ productId }: { productId: string }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-bold mb-4">Activity History</h3>
      <AuditLog productId={productId} limit={10} showFilters={false} />
    </div>
  );
}
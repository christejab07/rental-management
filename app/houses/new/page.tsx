'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addHouse } from '@/app/actions/houses';
import Link from 'next/link';

export default function NewHousePage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    
    const formData = new FormData(event.currentTarget);
    const result = await addHouse(formData);
    
    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      router.push('/houses');
      router.refresh();
    }
  }
  
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Add New House</h2>
        <p className="text-gray-600 mt-1">Enter the details of the rental property</p>
      </div>
      
      <div className="bg-white shadow-sm rounded-lg border p-6">
        <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
              {error}
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                House Number *
              </label>
              <input
                name="houseNumber"
                type="text"
                required
                placeholder="e.g., A-12"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Monthly Rent ($) *
              </label>
              <input
                name="monthlyRent"
                type="number"
                step="0.01"
                min="0"
                required
                placeholder="450.00"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Payment Deadline Day *
              </label>
              <input
                name="paymentDeadlineDay"
                type="number"
                min="1"
                max="31"
                required
                placeholder="5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
              <p className="text-xs text-gray-500 mt-1">Day of month when rent is due (1-31)</p>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notification Email *
              </label>
              <input
                name="notificationEmail"
                type="email"
                required
                placeholder="landlord@example.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Number of Tenants
              </label>
              <input
                name="numberOfTenants"
                type="number"
                title='numberOfTenants'
                min="1"
                defaultValue="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tenant Notes
            </label>
            <textarea
              name="tenantNotes"
              rows={3}
              placeholder="e.g., Tenant names, contact numbers, special arrangements..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          
          <div className="flex gap-3 pt-4">
            <Link
              href="/houses"
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add House'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
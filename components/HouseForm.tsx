'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { addHouse, updateHouse } from '@/app/actions/houses';
import { HouseData } from '@/types/house';

interface HouseFormProps {
  mode: 'create' | 'edit';
  house?: HouseData;
}

export default function HouseForm({ mode, house }: HouseFormProps) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const result =
      mode === 'create'
        ? await addHouse(formData)
        : await updateHouse(house!._id.toString(), formData);

    if ('error' in result && result.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    router.push('/houses');
    router.refresh();
  }

  const cancelHref =
    mode === 'edit' && house ? `/houses/${house._id}` : '/houses';

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {mode === 'create' ? 'Add New House' : `Edit House ${house?.houseNumber}`}
        </h2>
        <p className="text-gray-600 mt-1">
          {mode === 'create'
            ? 'Enter the details of the rental property'
            : 'Update the property details'}
        </p>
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
                defaultValue={house?.houseNumber}
                placeholder="e.g., A-12"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Monthly Rent (RWF) *
              </label>
              <input
                name="monthlyRent"
                type="number"
                min="0"
                required
                defaultValue={house?.monthlyRent}
                placeholder="100000"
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
                defaultValue={house?.paymentDeadlineDay}
                placeholder="5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Day of month when rent is due (1-31)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notification Email *
              </label>
              <input
                name="notificationEmail"
                type="email"
                required
                defaultValue={house?.notificationEmail}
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
                min="1"
                defaultValue={house?.numberOfTenants ?? 1}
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
              defaultValue={house?.tenantNotes ?? ''}
              placeholder="e.g., Tenant names, contact numbers, special arrangements..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Link
              href={cancelHref}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {loading
                ? mode === 'create'
                  ? 'Adding...'
                  : 'Saving...'
                : mode === 'create'
                  ? 'Add House'
                  : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
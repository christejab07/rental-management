'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { HouseData } from '@/types/house';
import { formatCurrency, getPaymentStatusColor } from '@/lib/utils';

interface HousesClientProps {
  houses: HouseData[];
}

type StatusFilter = 'ALL' | 'PAID' | 'PARTIAL' | 'UNPAID' | 'OVERDUE';
type SortOption =
  | 'houseNumber-asc'
  | 'rent-asc'
  | 'rent-desc'
  | 'deadline-asc';

export default function HousesClient({ houses }: HousesClientProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [sort, setSort] = useState<SortOption>('houseNumber-asc');

  const filtered = useMemo(() => {
    let list = [...houses];

    // Search
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((h) => h.houseNumber.toLowerCase().includes(q));
    }

    // Status filter
    if (status !== 'ALL') {
      list = list.filter((h) => (h.paymentStatus || 'UNPAID') === status);
    }

    // Sort
    list.sort((a, b) => {
      switch (sort) {
        case 'rent-asc':
          return a.monthlyRent - b.monthlyRent;
        case 'rent-desc':
          return b.monthlyRent - a.monthlyRent;
        case 'deadline-asc':
          return a.paymentDeadlineDay - b.paymentDeadlineDay;
        case 'houseNumber-asc':
        default:
          return a.houseNumber.localeCompare(b.houseNumber, undefined, {
            numeric: true,
          });
      }
    });

    return list;
  }, [houses, query, status, sort]);

  return (
    <div>
      {/* Controls */}
      <div className="bg-white shadow-sm rounded-lg border p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
              Search
            </label>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="House number..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm"
            />
          </div>

          {/* Status filter */}
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusFilter)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm"
            >
              <option value="ALL">All</option>
              <option value="PAID">Paid</option>
              <option value="PARTIAL">Partial</option>
              <option value="UNPAID">Unpaid</option>
              <option value="OVERDUE">Overdue</option>
            </select>
          </div>

          {/* Sort */}
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
              Sort by
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm"
            >
              <option value="houseNumber-asc">House Number (A–Z)</option>
              <option value="rent-asc">Rent (Low → High)</option>
              <option value="rent-desc">Rent (High → Low)</option>
              <option value="deadline-asc">Deadline Day (1 → 31)</option>
            </select>
          </div>
        </div>

        {/* Results count */}
        <div className="mt-3 text-xs text-gray-500">
          Showing <strong>{filtered.length}</strong> of{' '}
          <strong>{houses.length}</strong> house
          {houses.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="bg-white shadow-sm rounded-lg border p-12 text-center">
          <p className="text-gray-500">
            {houses.length === 0
              ? 'No houses added yet.'
              : 'No houses match your filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((house) => (
            <Link
              key={house._id.toString()}
              href={`/houses/${house._id.toString()}`}
              className="block bg-white shadow-sm rounded-lg border hover:shadow-md transition"
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      House {house.houseNumber}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {house.numberOfTenants} tenant
                      {house.numberOfTenants !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 text-xs font-medium rounded-full ${getPaymentStatusColor(
                      house.paymentStatus || 'UNPAID'
                    )}`}
                  >
                    {house.paymentStatus || 'UNPAID'}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Monthly Rent:</span>
                    <span className="text-sm font-medium text-gray-900">
                      {formatCurrency(house.monthlyRent)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Due Date:</span>
                    <span className="text-sm text-gray-900">
                      Day {house.paymentDeadlineDay} of each month
                    </span>
                  </div>

                  {house.currentStatus && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">This Month:</span>
                      <span className="text-sm font-medium text-gray-900">
                        {formatCurrency(house.currentStatus.totalPaid)} /{' '}
                        {formatCurrency(house.monthlyRent)}
                      </span>
                    </div>
                  )}
                </div>

                {house.tenantNotes && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs text-gray-500 line-clamp-2">
                      {house.tenantNotes}
                    </p>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
import { getAllHouses } from '@/app/actions/houses';
import Link from 'next/link';
import { formatCurrency, getPaymentStatusColor } from '@/lib/utils';
import { HouseData } from '@/types/house';

export default async function HousesPage() {
  const result = await getAllHouses();
  
  if ('error' in result) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
        {result.error}
      </div>
    );
  }
  
  const houses: HouseData[] = result.houses;
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">All Houses</h2>
          <p className="text-gray-600 mt-1">Manage your rental properties</p>
        </div>
        <Link
          href="/houses/new"
          className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 transition"
        >
          Add New House
        </Link>
      </div>
      
      {houses.length === 0 ? (
        <div className="bg-white shadow-sm rounded-lg border p-12 text-center">
          <p className="text-gray-500 mb-4">No houses added yet</p>
          <Link
            href="/houses/new"
            className="text-primary-600 hover:text-primary-800 font-medium"
          >
            Add your first house →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {houses.map((house) => (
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
                      {house.numberOfTenants} tenant{house.numberOfTenants !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <span className={`px-3 py-1 text-xs font-medium rounded-full ${getPaymentStatusColor(house.paymentStatus || 'UNPAID')}`}>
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
                        {formatCurrency(house.currentStatus.totalPaid)} / {formatCurrency(house.monthlyRent)}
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
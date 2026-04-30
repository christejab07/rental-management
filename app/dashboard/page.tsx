import { getCurrentUser } from '@/app/actions/auth';
import { getAllHouses } from '@/app/actions/houses';
import Link from 'next/link';
import { formatCurrency, getPaymentStatusColor } from '@/lib/utils';
import { HouseData } from '@/types/house';

export default async function DashboardPage() {
  const user = await getCurrentUser();
  
  if (!user) {
    return null;
  }
  
  const result = await getAllHouses();
  
  let houses: HouseData[] = [];
  
  if ('houses' in result) {
    houses = result.houses;
  }
  
  // Calculate stats
  const totalHouses = houses.length;
  const occupiedHouses = houses.filter((h) => h.numberOfTenants > 0).length;
  const totalRent = houses.reduce((sum, h) => sum + h.monthlyRent, 0);
  const collectedRent = houses.reduce((sum, h) => {
    return sum + (h.currentStatus?.totalPaid || 0);
  }, 0);
  
  const overdueHouses = houses.filter((h) => h.paymentStatus === 'OVERDUE').length;
  const partialHouses = houses.filter((h) => h.paymentStatus === 'PARTIAL').length;
  
  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">
          Welcome back, {user.name}!
        </h2>
        <p className="text-gray-600 mt-1">
          Here&apos;s an overview of your rental properties
        </p>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg border p-6">
          <div className="text-sm text-gray-600 mb-1">Total Houses</div>
          <div className="text-3xl font-bold text-gray-900">{totalHouses}</div>
          <div className="text-sm text-gray-500 mt-2">{occupiedHouses} occupied</div>
        </div>
        
        <div className="bg-white rounded-lg border p-6">
          <div className="text-sm text-gray-600 mb-1">Monthly Expected</div>
          <div className="text-3xl font-bold text-gray-900">{formatCurrency(totalRent)}</div>
          <div className="text-sm text-gray-500 mt-2">Total rent from all houses</div>
        </div>
        
        <div className="bg-white rounded-lg border p-6">
          <div className="text-sm text-gray-600 mb-1">Collected This Month</div>
          <div className="text-3xl font-bold text-green-600">{formatCurrency(collectedRent)}</div>
          <div className="text-sm text-gray-500 mt-2">
            {totalRent > 0 ? Math.round((collectedRent / totalRent) * 100) : 0}% collected
          </div>
        </div>
        
        <div className="bg-white rounded-lg border p-6">
          <div className="text-sm text-gray-600 mb-1">Payment Status</div>
          <div className="space-y-1 mt-2">
            {overdueHouses > 0 && (
              <div className="flex justify-between">
                <span className="text-sm text-red-600">Overdue:</span>
                <span className="text-sm font-medium text-red-600">{overdueHouses}</span>
              </div>
            )}
            {partialHouses > 0 && (
              <div className="flex justify-between">
                <span className="text-sm text-yellow-600">Partial:</span>
                <span className="text-sm font-medium text-yellow-600">{partialHouses}</span>
              </div>
            )}
            {overdueHouses === 0 && partialHouses === 0 && (
              <div className="text-sm text-green-600">All payments up to date!</div>
            )}
          </div>
        </div>
      </div>
      
      {/* Recent Houses */}
      <div className="bg-white shadow-sm rounded-lg border">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">Your Properties</h3>
            <Link href="/houses" className="text-sm text-primary-600 hover:text-primary-800">
              View all →
            </Link>
          </div>
        </div>
        
        {houses.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-gray-500 mb-4">No houses added yet</p>
            <Link
              href="/houses/new"
              className="inline-block bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
            >
              Add Your First House
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {houses.slice(0, 5).map((house) => (
              <div key={house._id.toString()} className="px-6 py-4 hover:bg-surface-100">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <Link 
                      href={`/houses/${house._id.toString()}`}
                      className="font-medium text-gray-900 hover:text-primary-600"
                    >
                      House {house.houseNumber}
                    </Link>
                    <div className="text-sm text-gray-500 mt-1">
                      {house.numberOfTenants} tenant{house.numberOfTenants !== 1 ? 's' : ''} • 
                      Due day {house.paymentDeadlineDay}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">
                      {formatCurrency(house.currentStatus?.totalPaid || 0)} / {formatCurrency(house.monthlyRent)}
                    </div>
                    <span className={`inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full ${getPaymentStatusColor(house.paymentStatus || 'UNPAID')}`}>
                      {house.paymentStatus || 'UNPAID'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
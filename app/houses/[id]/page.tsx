import { getHouseById } from '@/app/actions/houses';
import { getHousePayments } from '@/app/actions/payments';
import { getCurrentUser } from '@/app/actions/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils';
import HouseActions from './HouseActions';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function HouseDetailPage({ params }: Props) {

  const { id } = await params;

  const user = await getCurrentUser();
  
  if (!user) {
    redirect('/login');
  }
  
  const houseResult = await getHouseById(id);
  
  if ('error' in houseResult) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
        {houseResult.error}
      </div>
    );
  }
  
  const house = houseResult.house;
  
  // Get recent payments
  const paymentsResult = await getHousePayments(id);
  const payments = 'payments' in paymentsResult ? paymentsResult.payments.slice(0, 5) : [];
  
  return (
    <div>
      <div className="mb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              House {house.houseNumber}
            </h2>
            <p className="text-gray-600 mt-1">Manage this rental property</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <Link
              href="/houses"
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100 text-sm"
            >
              Return to Houses
            </Link>
            <Link
              href={`/houses/${id}/edit`}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100 text-sm"
            >
              Edit
            </Link>
            <Link
              href={`/houses/${id}/payments`}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100 text-sm"
            >
              Payment History
            </Link>
            <Link
              href={`/houses/${id}/pay`}
              className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 text-sm"
            >
              Register Payment
            </Link>
            <HouseActions houseId={id} />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* House Details */}
        <div className="lg:col-span-1">
          <div className="bg-white shadow-sm rounded-lg border p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Property Details</h3>
            
            <dl className="space-y-3">
              <div>
                <dt className="text-sm text-gray-600">Monthly Rent</dt>
                <dd className="text-lg font-semibold text-gray-900">
                  {formatCurrency(house.monthlyRent)}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm text-gray-600">Payment Due Day</dt>
                <dd className="text-gray-900">Day {house.paymentDeadlineDay} of each month</dd>
              </div>
              
              <div>
                <dt className="text-sm text-gray-600">Notification Email</dt>
                <dd className="text-gray-900">{house.notificationEmail}</dd>
              </div>
              
              <div>
                <dt className="text-sm text-gray-600">Number of Tenants</dt>
                <dd className="text-gray-900">{house.numberOfTenants}</dd>
              </div>
              
              {house.tenantNotes && (
                <div>
                  <dt className="text-sm text-gray-600">Tenant Notes</dt>
                  <dd className="text-gray-900 whitespace-pre-wrap">{house.tenantNotes}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
        
        {/* Payment Status */}
        <div className="lg:col-span-2">
          <div className="bg-white shadow-sm rounded-lg border p-6 mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Current Month Status</h3>
            
            {house.currentStatus ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Month:</span>
                  <span className="font-medium">{house.currentStatus.month}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total Paid:</span>
                  <span className="font-medium text-green-600">
                    {formatCurrency(house.currentStatus.totalPaid)}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Balance Remaining:</span>
                  <span className={`font-medium ${house.currentStatus.balanceRemaining > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {formatCurrency(house.currentStatus.balanceRemaining)}
                  </span>
                </div>
                
                <div className="flex justify-between items-center pt-4 border-t">
                  <span className="text-gray-600">Status:</span>
                  <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                    house.currentStatus.isPaidInFull 
                      ? 'bg-primary-100 text-primary-800' 
                      : house.currentStatus.totalPaid > 0 
                        ? 'bg-yellow-100 text-yellow-800' 
                        : 'bg-red-100 text-red-800'
                  }`}>
                    {house.currentStatus.isPaidInFull 
                      ? 'PAID IN FULL' 
                      : house.currentStatus.totalPaid > 0 
                        ? 'PARTIALLY PAID' 
                        : 'UNPAID'}
                  </span>
                </div>
                
                {house.currentStatus.lastPaymentDate && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Last Payment:</span>
                    <span className="text-gray-900">
                      {new Date(house.currentStatus.lastPaymentDate).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-500">No payment data available</p>
            )}
            
            <div className="mt-6">
              <Link
                href={`/houses/${id}/pay`}
                className="block w-full text-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
              >
                Register New Payment
              </Link>
            </div>
          </div>
          
          {/* Recent Payments */}
          <div className="bg-white shadow-sm rounded-lg border p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Recent Payments</h3>
              <Link
                href={`/houses/${id}/payments`}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                View all →
              </Link>
            </div>
            
            {payments.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No payments recorded yet</p>
            ) : (
              <div className="space-y-3">
                {payments.map((payment) => (
                  <div key={payment._id.toString()} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {formatCurrency(payment.amountPaid)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(payment.paymentDate).toLocaleDateString()} • {payment.paymentMethod}
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      payment.isFullPayment 
                        ? 'bg-primary-100 text-primary-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {payment.isFullPayment ? 'Full' : 'Partial'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
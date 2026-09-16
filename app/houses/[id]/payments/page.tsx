import { getHousePayments } from '@/app/actions/payments';
import { getHouseById } from '@/app/actions/houses';
import { formatCurrency, formatDate } from '@/lib/utils';
import Link from 'next/link';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function HousePaymentsPage({ params }: Props) {

  const { id } = await params;

  const houseResult = await getHouseById(id);
  const paymentsResult = await getHousePayments(id);
  
  if ('error' in houseResult) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
        {houseResult.error}
      </div>
    );
  }
  
  const house = houseResult.house;
  const payments = 'payments' in paymentsResult ? paymentsResult.payments : [];
  
  return (
  <div>
    <div className="mb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Payment History
          </h2>
          <p className="text-gray-600 mt-1">
            House {house.houseNumber}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <Link
            href={`/houses/${id}`}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100 text-sm"
          >
            ← Back
          </Link>
          <Link
            href={`/houses/${id}/pay`}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 text-sm"
          >
            New Payment
          </Link>
        </div>
      </div>
    </div>

    {payments.length === 0 ? (
      <div className="bg-white shadow-sm rounded-lg border p-12 text-center">
        <p className="text-gray-500 mb-4">No payments recorded yet</p>
        <Link
          href={`/houses/${id}/pay`}
          className="text-primary-600 hover:text-primary-700 font-medium"
        >
          Register first payment →
        </Link>
      </div>
    ) : (
      <>
        {/* Mobile: cards */}
        <div className="lg:hidden space-y-3">
          {payments.map((payment) => (
            <div
              key={payment._id.toString()}
              className="bg-white shadow-sm rounded-lg border p-4"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="text-sm font-semibold text-gray-900">
                  {formatCurrency(payment.amountPaid)}
                </div>
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                    payment.isFullPayment
                      ? 'bg-primary-100 text-primary-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {payment.isFullPayment ? 'Full' : 'Partial'}
                </span>
              </div>
              <div className="text-xs text-gray-500 space-y-1">
                <div>
                  <span className="font-medium text-gray-700">Date:</span>{' '}
                  {formatDate(payment.paymentDate)}
                </div>
                <div>
                  <span className="font-medium text-gray-700">Method:</span>{' '}
                  {payment.paymentMethod}
                </div>
                <div>
                  <span className="font-medium text-gray-700">Month:</span>{' '}
                  {payment.monthPaidFor}
                </div>
                {payment.balanceAfterPayment > 0 && (
                  <div className="text-red-600">
                    <span className="font-medium">Balance:</span>{' '}
                    {formatCurrency(payment.balanceAfterPayment)}
                  </div>
                )}
                {payment.notes && (
                  <div className="pt-2 border-t border-gray-100 mt-2">
                    <span className="font-medium text-gray-700">Notes:</span>{' '}
                    {payment.notes}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop: table */}
        <div className="hidden lg:block bg-white shadow-sm rounded-lg border overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Method
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Month
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {payments.map((payment) => (
                <tr key={payment._id.toString()}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatDate(payment.paymentDate)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-medium text-gray-900">
                      {formatCurrency(payment.amountPaid)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        payment.paymentMethod === 'MomoPay'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {payment.paymentMethod}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        payment.isFullPayment
                          ? 'bg-primary-100 text-primary-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {payment.isFullPayment ? 'Full' : 'Partial'}
                    </span>
                    {payment.balanceAfterPayment > 0 && (
                      <span className="text-xs text-red-600 ml-2">
                        Bal: {formatCurrency(payment.balanceAfterPayment)}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {payment.monthPaidFor}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                    {payment.notes || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )}
  </div>
);
}
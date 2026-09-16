import { getAllPayments } from '@/app/actions/payments';
import { formatCurrency, formatDate } from '@/lib/utils';
import Link from 'next/link';

export default async function PaymentsPage() {
  const result = await getAllPayments();

  if ('error' in result) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
        {result.error}
      </div>
    );
  }

  const payments = result.payments;

  const totalCollected = payments.reduce((sum, p) => sum + p.amountPaid, 0);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Payments</h2>
        <p className="text-gray-600 mt-1">
          All payments received across your houses (last 100)
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg border p-6">
          <div className="text-sm text-gray-600 mb-1">Total Payments</div>
          <div className="text-3xl font-bold text-gray-900">
            {payments.length}
          </div>
        </div>

        <div className="bg-white rounded-lg border p-6">
          <div className="text-sm text-gray-600 mb-1">Total Collected</div>
          <div className="text-3xl font-bold text-primary-600">
            {formatCurrency(totalCollected)}
          </div>
        </div>

        <div className="bg-white rounded-lg border p-6">
          <div className="text-sm text-gray-600 mb-1">Partial Payments</div>
          <div className="text-3xl font-bold text-yellow-600">
            {payments.filter((p) => !p.isFullPayment).length}
          </div>
        </div>
      </div>

      {payments.length === 0 ? (
        <div className="bg-white shadow-sm rounded-lg border p-12 text-center">
          <p className="text-gray-500">No payments recorded yet.</p>
        </div>
      ) : (
        <>
          <div className="lg:hidden space-y-3">
            {payments.map((p) => (
              <div
                key={p._id.toString()}
                className="bg-white shadow-sm rounded-lg border p-4"
              >
                <div className="flex justify-between items-start mb-2">
                  <Link
                    href={`/houses/${p.houseId}`}
                    className="text-sm font-semibold text-primary-600 hover:text-primary-700"
                  >
                    House {p.houseNumber}
                  </Link>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                      p.isFullPayment
                        ? 'bg-primary-100 text-primary-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {p.isFullPayment ? 'Full' : 'Partial'}
                  </span>
                </div>
                <div className="text-lg font-bold text-gray-900 mb-1">
                  {formatCurrency(p.amountPaid)}
                </div>
                <div className="text-xs text-gray-500 space-y-1">
                  <div>
                    <span className="font-medium text-gray-700">Date:</span>{' '}
                    {formatDate(p.paymentDate)}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Method:</span>{' '}
                    {p.paymentMethod}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Month:</span>{' '}
                    {p.monthPaidFor}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Recorded by:</span>{' '}
                    {p.recordedByName}
                  </div>
                  {p.balanceAfterPayment > 0 && (
                    <div className="text-red-600">
                      <span className="font-medium">Balance:</span>{' '}
                      {formatCurrency(p.balanceAfterPayment)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="hidden lg:block bg-white shadow-sm rounded-lg border overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    House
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
                    Recorded By
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {payments.map((p) => (
                  <tr key={p._id.toString()}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(p.paymentDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        href={`/houses/${p.houseId}`}
                        className="text-sm font-medium text-primary-600 hover:text-primary-700"
                      >
                        {p.houseNumber}
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatCurrency(p.amountPaid)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          p.paymentMethod === 'MomoPay'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          p.isFullPayment
                            ? 'bg-primary-100 text-primary-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {p.isFullPayment ? 'Full' : 'Partial'}
                      </span>
                      {p.balanceAfterPayment > 0 && (
                        <span className="text-xs text-red-600 ml-2">
                          Bal: {formatCurrency(p.balanceAfterPayment)}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {p.monthPaidFor}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {p.recordedByName}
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
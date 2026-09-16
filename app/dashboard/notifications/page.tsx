import { getNotificationsForUser } from '@/app/actions/notifications';
import { formatDate } from '@/lib/utils';
import Link from 'next/link';

const typeLabels: Record<string, { label: string; className: string }> = {
  REMINDER: { label: 'Reminder', className: 'bg-blue-100 text-blue-800' },
  OVERDUE: { label: 'Overdue', className: 'bg-yellow-100 text-yellow-800' },
  FINAL_OVERDUE: { label: 'Final Overdue', className: 'bg-red-100 text-red-800' },
  PROMISE_BROKEN: { label: 'Promise Broken', className: 'bg-purple-100 text-purple-800' },
};

export default async function NotificationsPage() {
  const result = await getNotificationsForUser();

  if ('error' in result) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
        {result.error}
      </div>
    );
  }

  const notifications = result.notifications;

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
        <p className="text-gray-600 mt-1">
          Emails sent to your houses (last 100)
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white shadow-sm rounded-lg border p-12 text-center">
          <p className="text-gray-500">
            No notifications sent yet. Emails will appear here once the daily
            cron job sends reminders for your houses.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile: cards */}
          <div className="lg:hidden space-y-3">
            {notifications.map((n) => {
              const badge = typeLabels[n.type] || {
                label: n.type,
                className: 'bg-gray-100 text-gray-800',
              };
              return (
                <div
                  key={n._id}
                  className="bg-white shadow-sm rounded-lg border p-4"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="text-sm font-semibold text-gray-900">
                      House {n.houseNumber}
                    </div>
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 space-y-1">
                    <div>
                      <span className="font-medium text-gray-700">Sent:</span>{' '}
                      {formatDate(n.sentDate)}
                    </div>
                    <div className="break-all">
                      <span className="font-medium text-gray-700">To:</span>{' '}
                      {n.sentTo}
                    </div>
                    {n.details && (
                      <div className="pt-2 border-t border-gray-100 mt-2">
                        {n.details}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden lg:block bg-white shadow-sm rounded-lg border overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Sent
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    House
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Recipient
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {notifications.map((n) => {
                  const badge = typeLabels[n.type] || {
                    label: n.type,
                    className: 'bg-gray-100 text-gray-800',
                  };
                  return (
                    <tr key={n._id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(n.sentDate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {n.houseNumber}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {n.sentTo}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {n.details}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="mt-6">
        <Link
          href="/dashboard"
          className="text-primary-600 hover:text-primary-700 text-sm"
        >
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
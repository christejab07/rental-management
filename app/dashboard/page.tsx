import { getCurrentUser } from '@/app/actions/auth';
import { getAllHouses } from '@/app/actions/houses';
import Link from 'next/link';
import { formatCurrency, getPaymentStatusColor } from '@/lib/utils';
import { HouseData } from '@/types/house';

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) return null;

  const result = await getAllHouses();
  const houses: HouseData[] = 'houses' in result ? result.houses : [];

  // ===== Stats =====
  const totalHouses = houses.length;
  const totalExpected = houses.reduce((sum, h) => sum + h.monthlyRent, 0);
  const totalCollected = houses.reduce(
    (sum, h) => sum + (h.currentStatus?.totalPaid || 0),
    0
  );
  const totalOutstanding = houses.reduce(
    (sum, h) => sum + (h.currentStatus?.balanceRemaining ?? h.monthlyRent),
    0
  );

  const paidCount = houses.filter((h) => h.paymentStatus === 'PAID').length;
  const partialCount = houses.filter((h) => h.paymentStatus === 'PARTIAL').length;
  const unpaidCount = houses.filter((h) => h.paymentStatus === 'UNPAID').length;
  const overdueCount = houses.filter((h) => h.paymentStatus === 'OVERDUE').length;

  const collectedPct =
    totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

  // ===== Recent houses (last 5 updated) =====
  const recentHouses = [...houses]
    .sort((a, b) => {
      const aTime = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const bTime = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return bTime - aTime;
    })
    .slice(0, 5);

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">
          Welcome back, {user.name}
        </h2>
        <p className="text-gray-600 mt-1">
          Here&apos;s your rental overview for this month
        </p>
      </div>

      {/* Primary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Houses" value={totalHouses.toString()} />
        <StatCard
          label="Expected This Month"
          value={formatCurrency(totalExpected)}
        />
        <StatCard
          label="Collected"
          value={formatCurrency(totalCollected)}
          valueClass="text-primary-600"
        />
        <StatCard
          label="Outstanding"
          value={formatCurrency(totalOutstanding)}
          valueClass={totalOutstanding > 0 ? 'text-red-600' : 'text-gray-900'}
        />
      </div>

      {/* Progress */}
      {totalExpected > 0 && (
        <div className="bg-white rounded-lg border p-5 mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">
              Collection progress
            </span>
            <span className="text-sm font-semibold text-gray-900">
              {collectedPct}%
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-primary-600 h-2.5 rounded-full transition-all"
              style={{ width: `${Math.min(collectedPct, 100)}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-gray-500">
            {formatCurrency(totalCollected)} of {formatCurrency(totalExpected)}{' '}
            collected
          </div>
        </div>
      )}

      {/* Status breakdown */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatusCard label="Paid" count={paidCount} tone="primary" />
        <StatusCard label="Partial" count={partialCount} tone="warning" />
        <StatusCard label="Unpaid" count={unpaidCount} tone="neutral" />
        <StatusCard label="Overdue" count={overdueCount} tone="danger" />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Link
          href="/houses/new"
          className="flex items-center justify-center px-4 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition text-sm"
        >
          + Add New House
        </Link>
        <Link
          href="/payments"
          className="flex items-center justify-center px-4 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-surface-100 transition text-sm"
        >
          View All Payments
        </Link>
        <Link
          href="/dashboard/notifications"
          className="flex items-center justify-center px-4 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-surface-100 transition text-sm"
        >
          View Notifications
        </Link>
      </div>

      {/* Recent houses */}
      <div className="bg-white shadow-sm rounded-lg border">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-medium text-gray-900">
            Recently Updated Houses
          </h3>
          <Link
            href="/houses"
            className="text-sm text-primary-600 hover:text-primary-700"
          >
            View all →
          </Link>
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
            {recentHouses.map((house) => (
              <div
                key={house._id.toString()}
                className="px-6 py-4 hover:bg-surface-50"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/houses/${house._id.toString()}`}
                      className="font-medium text-gray-900 hover:text-primary-600"
                    >
                      House {house.houseNumber}
                    </Link>
                    <div className="text-sm text-gray-500 mt-1">
                      {house.numberOfTenants} tenant
                      {house.numberOfTenants !== 1 ? 's' : ''} • Due day{' '}
                      {house.paymentDeadlineDay}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-medium text-gray-900">
                      {formatCurrency(house.currentStatus?.totalPaid || 0)} /{' '}
                      {formatCurrency(house.monthlyRent)}
                    </div>
                    <span
                      className={`inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full ${getPaymentStatusColor(
                        house.paymentStatus || 'UNPAID'
                      )}`}
                    >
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

/* ============ Small presentational components ============ */

function StatCard({
  label,
  value,
  valueClass = 'text-gray-900',
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="bg-white rounded-lg border p-5">
      <div className="text-xs text-gray-500 uppercase font-medium mb-2">
        {label}
      </div>
      <div className={`text-2xl font-bold ${valueClass}`}>{value}</div>
    </div>
  );
}

function StatusCard({
  label,
  count,
  tone,
}: {
  label: string;
  count: number;
  tone: 'primary' | 'warning' | 'danger' | 'neutral';
}) {
  const toneClasses: Record<string, string> = {
    primary: 'bg-primary-50 border-primary-200 text-primary-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    danger: 'bg-red-50 border-red-200 text-red-800',
    neutral: 'bg-gray-50 border-gray-200 text-gray-700',
  };

  return (
    <div className={`rounded-lg border p-5 ${toneClasses[tone]}`}>
      <div className="text-xs uppercase font-medium mb-2 opacity-80">
        {label}
      </div>
      <div className="text-2xl font-bold">{count}</div>
    </div>
  );
}
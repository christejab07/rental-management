import { getHouseById } from "@/app/actions/houses";
import { getCurrentUser } from "@/app/actions/auth";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import HouseActions from "./HouseActions";
import { HouseData } from "@/types/house";

interface Props {
  params: { id: string };
}

export default async function HouseDetailPage({ params }: Props) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const result = await getHouseById(params.id);

  if ("error" in result) {
    notFound();
  }

  const house: HouseData = result.house;

  return (
    <div>
      <div className="mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              House {house.houseNumber}
            </h2>
            <p className="text-gray-600 mt-1">Manage this rental property</p>
          </div>
          <div className="flex gap-3">
            <Link
              href={`/houses/${params.id}/edit`}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100"
            >
              Edit
            </Link>
            <Link
              href={`/houses/${params.id}/pay`}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              Register Payment
            </Link>
            <Link
              href={`/houses/${params.id}/payments`}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100"
            >
              Payment History
            </Link>
            <HouseActions houseId={params.id} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* House Details */}
        <div className="lg:col-span-1">
          <div className="bg-white shadow-sm rounded-lg border p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Property Details
            </h3>

            <dl className="space-y-3">
              <div>
                <dt className="text-sm text-gray-600">Monthly Rent</dt>
                <dd className="text-lg font-semibold text-gray-900">
                  {formatCurrency(house.monthlyRent)}
                </dd>
              </div>

              <div>
                <dt className="text-sm text-gray-600">Payment Due Day</dt>
                <dd className="text-gray-900">
                  Day {house.paymentDeadlineDay} of each month
                </dd>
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
                  <dd className="text-gray-900 whitespace-pre-wrap">
                    {house.tenantNotes}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Payment Status */}
        <div className="lg:col-span-2">
          <div className="bg-white shadow-sm rounded-lg border p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Current Month Status
            </h3>

            {house.currentStatus ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Month:</span>
                  <span className="font-medium">
                    {house.currentStatus.month}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total Paid:</span>
                  <span className="font-medium text-green-600">
                    {formatCurrency(house.currentStatus.totalPaid)}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Balance Remaining:</span>
                  <span
                    className={`font-medium ${house.currentStatus.balanceRemaining > 0 ? "text-red-600" : "text-green-600"}`}
                  >
                    {formatCurrency(house.currentStatus.balanceRemaining)}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <span className="text-gray-600">Status:</span>
                  <span
                    className={`px-3 py-1 text-sm font-medium rounded-full ${
                      house.currentStatus.isPaidInFull
                        ? "bg-green-100 text-green-800"
                        : house.currentStatus.totalPaid > 0
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                    }`}
                  >
                    {house.currentStatus.isPaidInFull
                      ? "PAID IN FULL"
                      : house.currentStatus.totalPaid > 0
                        ? "PARTIALLY PAID"
                        : "UNPAID"}
                  </span>
                </div>

                {house.currentStatus.lastPaymentDate && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Last Payment:</span>
                    <span className="text-gray-900">
                      {new Date(
                        house.currentStatus.lastPaymentDate,
                      ).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-500">No payment data available</p>
            )}

            <div className="mt-6">
              <Link
                href={`/houses/${params.id}/pay`}
                className="block w-full text-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
              >
                Register New Payment
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

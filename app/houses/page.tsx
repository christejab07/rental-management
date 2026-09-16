import { getAllHouses } from '@/app/actions/houses';
import Link from 'next/link';
import HousesClient from '@/components/HousesClient';

export default async function HousesPage() {
  const result = await getAllHouses();

  if ('error' in result) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
        {result.error}
      </div>
    );
  }

  const houses = result.houses;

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
            className="text-primary-600 hover:text-primary-700 font-medium"
          >
            Add your first house →
          </Link>
        </div>
      ) : (
        <HousesClient houses={houses} />
      )}
    </div>
  );
}
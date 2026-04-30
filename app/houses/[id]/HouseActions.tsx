'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deleteHouse } from '@/app/actions/houses';

export default function HouseActions({ houseId }: { houseId: string }) {
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  const handleDelete = async () => {
    setDeleting(true);
    await deleteHouse(houseId);
    router.push('/houses');
    router.refresh();
  };
  
  return (
    <>
      <button
        onClick={() => setShowConfirm(true)}
        className="px-4 py-2 border border-red-300 text-red-700 rounded-md hover:bg-red-50"
      >
        Delete
      </button>
      
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold mb-4">Delete House</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this house? This will also delete all payment records for this house. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-surface-100"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
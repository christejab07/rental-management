'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SafeUser } from '@/types';
import { formatDate } from '@/lib/utils';
import { deleteUser } from '@/app/actions/auth';
import CreateUserModal from './CreateUserModal';

interface Props {
  users: SafeUser[];
  currentUser: SafeUser;
}

export default function UserManagementClient({ users, currentUser }: Props) {
  const router = useRouter();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  const handleDelete = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) {
      return;
    }
    
    setDeletingId(userId);
    const result = await deleteUser(userId);
    
    if ('error' in result && result.error) {
      alert(result.error);
    } else {
      router.refresh();
    }
    
    setDeletingId(null);
  };
  
  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'super_admin':
        return <span className="px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">Super Admin</span>;
      case 'admin':
          return <span className="px-2 py-1 text-xs font-medium bg-primary-100 text-primary-800 rounded-full">Admin</span>;
      default:
        return null;
    }
  };
  
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 transition text-sm sm:text-base"
        >
          Create New User
        </button>
      </div>
      <>
        {/* Mobile: cards */}
        <div className="lg:hidden space-y-3">
          {users.map((user) => (
            <div
              key={user._id}
              className="bg-white shadow-sm rounded-lg border p-4"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="text-sm font-semibold text-gray-900">
                    {user.name}
                    {user._id === currentUser._id && (
                      <span className="ml-2 text-xs text-gray-500">(You)</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 break-all mt-1">
                    {user.email}
                  </div>
                </div>
                {getRoleBadge(user.role)}
              </div>
              <div className="text-xs text-gray-500 mt-2">
                <span className="font-medium text-gray-700">Created:</span>{' '}
                {formatDate(user.createdAt)}
              </div>
              {user._id !== currentUser._id && (
                <div className="mt-3 pt-3 border-t border-gray-100 text-right">
                  <button
                    onClick={() => handleDelete(user._id)}
                    disabled={deletingId === user._id}
                    className="text-red-600 hover:text-red-900 text-sm font-medium disabled:opacity-50"
                  >
                    {deletingId === user._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="hidden lg:block bg-white shadow-sm rounded-lg border overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-surface-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th> 
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user._id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {user.name}
                      {user._id === currentUser._id && (
                        <span className="ml-2 text-xs text-gray-500">(You)</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{user.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getRoleBadge(user.role)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">
                      {formatDate(user.createdAt)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    {user._id !== currentUser._id && (
                      <button
                        onClick={() => handleDelete(user._id)}
                        disabled={deletingId === user._id}
                        className="text-red-600 hover:text-red-900 text-sm font-medium disabled:opacity-50"
                      >
                        {deletingId === user._id ? 'Deleting...' : 'Delete'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {users.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No users found
            </div>
          )}
        </div>
      </>
      {showCreateModal && (
        <CreateUserModal onClose={() => setShowCreateModal(false)} />
      )}
    </div>
  );
}
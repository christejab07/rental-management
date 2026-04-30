import { getCurrentUser, getAllUsers } from '@/app/actions/auth';
import { redirect } from 'next/navigation';
import UserManagementClient from './UserManagementClient';

export default async function UsersPage() {
  const currentUser = await getCurrentUser();
  
  // Only super_admin can access this page
  if (!currentUser || currentUser.role !== 'super_admin') {
    redirect('/dashboard');
  }
  
  const result = await getAllUsers();
  
  // Handle error case
  if ('error' in result) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
        {result.error}
      </div>
    );
  }
  
  const users = result.users;
  
  return <UserManagementClient users={users} currentUser={currentUser} />;
}
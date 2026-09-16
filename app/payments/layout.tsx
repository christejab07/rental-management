import { getCurrentUser } from '@/app/actions/auth';
import { redirect } from 'next/navigation';
import DashboardNav from '@/components/Nav';

export default async function PaymentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-surface-50">
      <DashboardNav user={user} />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
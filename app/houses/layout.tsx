import { getCurrentUser } from '@/app/actions/auth';
import { redirect } from 'next/navigation';

export default async function HousesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  
  if (!user) {
    redirect('/login');
  }
  
  return <>{children}</>;
}
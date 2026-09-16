import { getHouseById } from '@/app/actions/houses';
import { getCurrentUser } from '@/app/actions/auth';
import { redirect } from 'next/navigation';
import HouseForm from '@/components/HouseForm';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditHousePage({ params }: Props) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const result = await getHouseById(id);

  if ('error' in result) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
        {result.error}
      </div>
    );
  }

  return <HouseForm mode="edit" house={result.house} />;
}
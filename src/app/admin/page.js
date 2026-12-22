import { isServerAdminAuthenticated } from '@/lib/auth';
import { getRedisHealth, listResidents } from '@/lib/db';
import AdminPanel from '@/components/AdminPanel';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin Console — YouTube House',
};

export default async function AdminPage() {
  const authenticated = await isServerAdminAuthenticated();
  if (!authenticated) {
    return <AdminPanel initialAuthenticated={false} initialData={null} initialHealth={null} />;
  }

  const [data, health] = await Promise.all([listResidents(), getRedisHealth()]);
  return (
    <AdminPanel
      initialAuthenticated={true}
      initialData={data}
      initialHealth={health}
    />
  );
}

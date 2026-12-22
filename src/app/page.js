import { isServerAdminAuthenticated } from '@/lib/auth';
import { listResidents } from '@/lib/db';
import YouTubeHouseApp from '@/components/YouTubeHouseApp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }) {
  const sp = await searchParams;
  const focusHandle = typeof sp?.focus === 'string' ? sp.focus : '';
  const [initialData, isAdmin] = await Promise.all([
    listResidents(),
    isServerAdminAuthenticated(),
  ]);
  return (
    <YouTubeHouseApp
      initialData={initialData}
      isAdmin={isAdmin}
      initialFocusHandle={focusHandle}
    />
  );
}

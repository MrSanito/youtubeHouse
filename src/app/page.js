import { listResidents } from '@/lib/db';
import YouTubeHouseApp from '@/components/YouTubeHouseApp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }) {
  const sp = await searchParams;
  const focusHandle = typeof sp?.focus === 'string' ? sp.focus : '';
  const initialData = await listResidents();
  return <YouTubeHouseApp initialData={initialData} initialFocusHandle={focusHandle} />;
}

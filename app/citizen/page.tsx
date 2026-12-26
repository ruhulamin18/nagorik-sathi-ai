import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import CitizenDashboard from '@/components/citizen/CitizenDashboard';
import { getPortalPathForRole } from '@/lib/auth';
import { SESSION_COOKIE_NAME, verifySessionCookie } from '@/lib/auth-server';

export default async function CitizenPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const cookieStore = await cookies();
  const session = verifySessionCookie(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!session) redirect('/login');
  if (session.role !== 'citizen') redirect(getPortalPathForRole(session.role));
  const params = await searchParams;
  return <CitizenDashboard initialSection={params.section || 'overview'} />;
}

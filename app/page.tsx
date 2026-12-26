import NagorikSathiApp from '@/components/nagorik/NagorikSathiApp';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE_NAME, verifySessionCookie } from '@/lib/auth-server';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  if (['my_cases', 'my-cases', 'profile'].includes(params.tab || '')) {
    const cookieStore = await cookies();
    const session = verifySessionCookie(cookieStore.get(SESSION_COOKIE_NAME)?.value);
    if (!session) redirect('/login');
    if (session.role === 'citizen') redirect('/citizen?section=cases');
  }
  return <NagorikSathiApp initialTab="home" initialRole="citizen" />;
}

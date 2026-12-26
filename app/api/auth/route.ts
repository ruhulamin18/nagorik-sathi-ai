import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  SESSION_COOKIE_NAME,
  authenticateServerDemoRole,
  authenticateServerDemoUser,
  getSessionCookieOptions,
  getSessionFromRequest,
  signSessionCookie,
} from '@/lib/auth-server';

const credentialsLoginSchema = z.object({
  email: z.string().email('সঠিক ইমেইল ঠিকানা দিন।'),
  password: z.string().min(1, 'পাসওয়ার্ড আবশ্যক।'),
});

const quickDemoLoginSchema = z.object({
  quickDemoRole: z.enum(['ward_desk', 'officer', 'supervisor', 'admin']),
});

const loginRequestSchema = z.union([
  credentialsLoginSchema,
  quickDemoLoginSchema,
]);

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  return NextResponse.json({ session });
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json().catch(() => null);
    const parsed = loginRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'অবৈধ লগইন অনুরোধ। সঠিক ইমেইল ও পাসওয়ার্ড অথবা ডেমো রোল দিন।',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const session =
      'quickDemoRole' in parsed.data
        ? authenticateServerDemoRole(parsed.data.quickDemoRole)
        : authenticateServerDemoUser(parsed.data.email, parsed.data.password);

    if (!session) {
      return NextResponse.json(
        {
          error:
            'অবৈধ ইউজার আইডি অথবা পাসওয়ার্ড। অনুগ্রহ করে সঠিক তথ্য দিন অথবা পাশের ডেমো তালিকা থেকে একটি অ্যাকাউন্ট নির্বাচন করুন।',
        },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ session });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      signSessionCookie(session),
      getSessionCookieOptions()
    );
    return response;
  } catch (error) {
    console.error('POST /api/auth error:', error);
    return NextResponse.json(
      { error: 'লগইন সম্পন্ন করতে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', getSessionCookieOptions(0));
  return response;
}

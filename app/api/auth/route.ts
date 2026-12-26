import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { findAuthUserByEmail } from '@/db/repository';
import {
  SESSION_COOKIE_NAME,
  authenticateServerDemoRole,
  authenticateServerDemoUser,
  getSessionCookieOptions,
  getSessionFromRequest,
  signSessionCookie,
  verifyPassword,
} from '@/lib/auth-server';

const credentialsLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('সঠিক ইমেইল ঠিকানা দিন।'),
  password: z.string().min(1, 'পাসওয়ার্ড আবশ্যক।'),
});

const quickDemoLoginSchema = z.object({
  quickDemoRole: z.enum(['citizen', 'ward_desk', 'officer', 'supervisor', 'admin']),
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

    let session = null;

    if ('quickDemoRole' in parsed.data) {
      session = authenticateServerDemoRole(parsed.data.quickDemoRole);
    } else {
      session = authenticateServerDemoUser(
        parsed.data.email,
        parsed.data.password
      );
      if (!session) {
        const citizenUser = findAuthUserByEmail(parsed.data.email);
        if (
          citizenUser &&
          verifyPassword(parsed.data.password, citizenUser.passwordHash)
        ) {
          session = {
            uid: citizenUser.uid,
            email: citizenUser.email,
            role: 'citizen' as const,
            nameBn: citizenUser.nameBn,
            ...(citizenUser.phone ? { phone: citizenUser.phone } : {}),
            designationBn: 'নিবন্ধিত নাগরিক',
            loggedInAt: new Date().toISOString(),
          };
        }
      }
    }

    if (!session) {
      return NextResponse.json(
        {
          error:
            'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে সঠিক তথ্য দিয়ে আবার চেষ্টা করুন।',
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
    if (process.env.NODE_ENV !== 'production') {
      console.error('[/api/auth]', {
        name: error instanceof Error ? error.name : 'UnknownError',
        message: error instanceof Error ? error.message : String(error),
      });
    }
    return NextResponse.json(
      {
        error:
          'সার্ভারে সাময়িক ত্রুটি হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', getSessionCookieOptions(0));
  return response;
}

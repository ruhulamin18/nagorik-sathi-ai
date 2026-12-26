import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createCitizenUser, hasExistingUserEmail } from '@/db/repository';
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  hashPassword,
  isReservedDemoEmail,
  signSessionCookie,
} from '@/lib/auth-server';
import type { DemoAuthSession } from '@/lib/auth';

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const BURST_COOLDOWN_MS = 1_000;
const BD_MOBILE_REGEX = /^01[3-9]\d{8}$/;

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'পূর্ণ নাম কমপক্ষে ২ অক্ষরের হতে হবে।')
      .max(80, 'পূর্ণ নাম সর্বোচ্চ ৮০ অক্ষরের হতে পারে।'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('সঠিক ইমেইল ঠিকানা প্রদান করুন।'),
    phone: z
      .string()
      .optional()
      .transform((raw) => {
        if (!raw) return '';
        return raw.replace(/[\s-]/g, '');
      })
      .refine(
        (val) => val === '' || BD_MOBILE_REGEX.test(val),
        'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
      ),
    password: z
      .string()
      .min(6, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।')
      .max(128, 'পাসওয়ার্ড সর্বোচ্চ ১২৮ অক্ষরের হতে পারে।'),
    confirmPassword: z.string().min(1, 'পাসওয়ার্ড নিশ্চিত করুন।'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'পাসওয়ার্ড দুটি মিলছে না।',
  });

interface RateLimitBucket {
  timestamps: number[];
  lastRequestAt: number;
}

const globalForRegisterLimit = globalThis as typeof globalThis & {
  __nagorikRegisterRateLimit?: Map<string, RateLimitBucket>;
};

function getRateLimitStore(): Map<string, RateLimitBucket> {
  if (!globalForRegisterLimit.__nagorikRegisterRateLimit) {
    globalForRegisterLimit.__nagorikRegisterRateLimit = new Map();
  }
  return globalForRegisterLimit.__nagorikRegisterRateLimit;
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return req.headers.get('x-real-ip')?.trim() || 'local';
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const store = getRateLimitStore();
  const bucket = store.get(ip) ?? { timestamps: [], lastRequestAt: 0 };

  if (now - bucket.lastRequestAt < BURST_COOLDOWN_MS) {
    return false;
  }

  bucket.timestamps = bucket.timestamps.filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (bucket.timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    store.set(ip, bucket);
    return false;
  }

  bucket.timestamps.push(now);
  bucket.lastRequestAt = now;
  store.set(ip, bucket);
  return true;
}

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      {
        error:
          'আপনি খুব দ্রুত অনেকবার চেষ্টা করেছেন। অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন।',
      },
      { status: 429 }
    );
  }

  try {
    const rawBody = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ||
        'প্রদত্ত তথ্য সঠিক নয়। অনুগ্রহ করে ফর্মটি যাচাই করুন।';
      return NextResponse.json(
        {
          error: firstError,
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { name, email, phone, password } = parsed.data;

    // Prevent collisions against built-in institutional demo accounts and existing users
    if (isReservedDemoEmail(email) || hasExistingUserEmail(email)) {
      return NextResponse.json(
        {
          error:
            'এই ইমেইল দিয়ে আগেই একটি অ্যাকাউন্ট খোলা হয়েছে। অনুগ্রহ করে লগইন করুন।',
        },
        { status: 409 }
      );
    }

    // Strictly hash password and force role: 'citizen' server-side
    const passwordHash = hashPassword(password);
    const createdUser = createCitizenUser({
      name,
      email,
      phone: phone || undefined,
      passwordHash,
    });

    const session: DemoAuthSession = {
      uid: createdUser.uid,
      email: createdUser.email,
      role: 'citizen',
      nameBn: createdUser.nameBn,
      ...(createdUser.phone ? { phone: createdUser.phone } : {}),
      designationBn: 'নিবন্ধিত নাগরিক',
      loggedInAt: new Date().toISOString(),
    };

    const response = NextResponse.json({ session }, { status: 201 });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      signSessionCookie(session),
      getSessionCookieOptions()
    );
    return response;
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[/api/auth/register]', {
        name: error instanceof Error ? error.name : 'UnknownError',
        message: error instanceof Error ? error.message : String(error),
      });
    }
    return NextResponse.json(
      {
        error:
          'নিবন্ধন সম্পন্ন করতে সাময়িক সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      },
      { status: 500 }
    );
  }
}

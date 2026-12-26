import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import type { ActiveRole } from '@/types/platform';
import { WORKSPACE_LABELS } from '@/data/constants';
import type { DemoAuthSession } from './auth';

export const SESSION_COOKIE_NAME = 'nagorik_sathi_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

type DemoRoleKey = Exclude<ActiveRole, 'researcher' | 'auditor'>;

interface ServerDemoAccount {
  role: DemoRoleKey;
  email: string;
  password: string;
  actorNameBn: string;
  designationBn: string;
}

const DEMO_PASSWORD = process.env.DEMO_PORTAL_PASSWORD || 'demo123';

const SERVER_DEMO_ACCOUNTS: ServerDemoAccount[] = [
  {
    role: 'citizen',
    email: 'citizen@civic.gov.bd',
    password: DEMO_PASSWORD,
    actorNameBn: WORKSPACE_LABELS.citizen.actorNameBn,
    designationBn: WORKSPACE_LABELS.citizen.designationBn,
  },
  {
    role: 'ward_desk',
    email: 'helpdesk@civic.gov.bd',
    password: DEMO_PASSWORD,
    actorNameBn: WORKSPACE_LABELS.ward_desk.actorNameBn,
    designationBn: WORKSPACE_LABELS.ward_desk.designationBn,
  },
  {
    role: 'officer',
    email: 'officer@civic.gov.bd',
    password: DEMO_PASSWORD,
    actorNameBn: WORKSPACE_LABELS.officer.actorNameBn,
    designationBn: WORKSPACE_LABELS.officer.designationBn,
  },
  {
    role: 'supervisor',
    email: 'supervisor@civic.gov.bd',
    password: DEMO_PASSWORD,
    actorNameBn: WORKSPACE_LABELS.supervisor.actorNameBn,
    designationBn: WORKSPACE_LABELS.supervisor.designationBn,
  },
  {
    role: 'admin',
    email: 'admin@civic.gov.bd',
    password: DEMO_PASSWORD,
    actorNameBn: WORKSPACE_LABELS.admin.actorNameBn,
    designationBn: WORKSPACE_LABELS.admin.designationBn,
  },
];

// Keep a single ephemeral secret per Node process when SESSION_SECRET is not set.
const globalForAuth = globalThis as typeof globalThis & {
  __nagorikSessionSecret?: string;
};

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (!globalForAuth.__nagorikSessionSecret) {
    globalForAuth.__nagorikSessionSecret = crypto
      .randomBytes(32)
      .toString('hex');
  }
  return globalForAuth.__nagorikSessionSecret;
}

function toBase64Url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function fromBase64Url(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function signSessionCookie(session: DemoAuthSession): string {
  const payload = JSON.stringify({
    ...session,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  });
  const encodedPayload = toBase64Url(payload);
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionCookie(
  token: string | undefined | null
): DemoAuthSession | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = signPayload(encodedPayload);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(fromBase64Url(encodedPayload)) as DemoAuthSession & {
      exp?: number;
    };
    if (!parsed || !parsed.email || !parsed.role) return null;
    if (
      typeof parsed.exp === 'number' &&
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return {
      ...(typeof parsed.uid === 'string' ? { uid: parsed.uid } : {}),
      email: parsed.email,
      role: parsed.role,
      nameBn: parsed.nameBn,
      designationBn: parsed.designationBn,
      loggedInAt: parsed.loggedInAt,
    };
  } catch {
    return null;
  }
}

export function getSessionFromRequest(
  req: NextRequest
): DemoAuthSession | null {
  const rawCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionCookie(rawCookie);
}

export function getSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge,
  };
}

function buildSession(account: ServerDemoAccount): DemoAuthSession {
  return {
    ...(account.role === 'citizen' ? { uid: 'demo-citizen-01' } : {}),
    email: account.email,
    role: account.role,
    nameBn: account.actorNameBn,
    designationBn: account.designationBn,
    loggedInAt: new Date().toISOString(),
  };
}

export function authenticateServerDemoUser(
  email: string,
  password: string
): DemoAuthSession | null {
  const normalizedEmail = email.trim().toLowerCase();
  const matched = SERVER_DEMO_ACCOUNTS.find(
    (acc) => acc.email.toLowerCase() === normalizedEmail
  );
  if (!matched) return null;

  const providedBuf = Buffer.from(password, 'utf8');
  const expectedBuf = Buffer.from(matched.password, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }
  return buildSession(matched);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [saltHex, derivedHex] = parts;
  if (!saltHex || !derivedHex) return false;

  try {
    const derived = crypto.scryptSync(password, saltHex, 64);
    const expected = Buffer.from(derivedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function isReservedDemoEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return SERVER_DEMO_ACCOUNTS.some(
    (acc) => acc.email.toLowerCase() === normalized
  );
}

export function authenticateServerDemoRole(
  role: string
): DemoAuthSession | null {
  const matched = SERVER_DEMO_ACCOUNTS.find((acc) => acc.role === role);
  if (!matched) return null;
  return buildSession(matched);
}

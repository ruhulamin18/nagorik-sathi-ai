import type { ActiveRole } from '@/types/platform';
import { WORKSPACE_LABELS } from '@/data/constants';

export interface DemoAccountInfo {
  role: Exclude<ActiveRole, 'researcher' | 'auditor'>;
  email: string;
  labelBn: string;
  roleTitleBn: string;
  actorNameBn: string;
  designationBn: string;
}

export interface DemoAuthSession {
  uid?: string;
  email: string;
  role: ActiveRole;
  nameBn: string;
  phone?: string;
  designationBn: string;
  loggedInAt: string;
}

export interface CitizenRegisterInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword: string;
}

export const DEMO_ACCOUNTS: DemoAccountInfo[] = [
  {
    role: 'citizen',
    email: 'citizen@civic.gov.bd',
    labelBn: WORKSPACE_LABELS.citizen.portalLabelBn,
    roleTitleBn: WORKSPACE_LABELS.citizen.roleTitleBn,
    actorNameBn: WORKSPACE_LABELS.citizen.actorNameBn,
    designationBn: WORKSPACE_LABELS.citizen.designationBn,
  },
  {
    role: 'ward_desk',
    email: 'helpdesk@civic.gov.bd',
    labelBn: WORKSPACE_LABELS.ward_desk.portalLabelBn,
    roleTitleBn: WORKSPACE_LABELS.ward_desk.roleTitleBn,
    actorNameBn: WORKSPACE_LABELS.ward_desk.actorNameBn,
    designationBn: WORKSPACE_LABELS.ward_desk.designationBn,
  },
  {
    role: 'officer',
    email: 'officer@civic.gov.bd',
    labelBn: WORKSPACE_LABELS.officer.portalLabelBn,
    roleTitleBn: WORKSPACE_LABELS.officer.roleTitleBn,
    actorNameBn: WORKSPACE_LABELS.officer.actorNameBn,
    designationBn: WORKSPACE_LABELS.officer.designationBn,
  },
  {
    role: 'supervisor',
    email: 'supervisor@civic.gov.bd',
    labelBn: WORKSPACE_LABELS.supervisor.portalLabelBn,
    roleTitleBn: WORKSPACE_LABELS.supervisor.roleTitleBn,
    actorNameBn: WORKSPACE_LABELS.supervisor.actorNameBn,
    designationBn: WORKSPACE_LABELS.supervisor.designationBn,
  },
  {
    role: 'admin',
    email: 'admin@civic.gov.bd',
    labelBn: WORKSPACE_LABELS.admin.portalLabelBn,
    roleTitleBn: WORKSPACE_LABELS.admin.roleTitleBn,
    actorNameBn: WORKSPACE_LABELS.admin.actorNameBn,
    designationBn: WORKSPACE_LABELS.admin.designationBn,
  },
];

export const PROTECTED_ROLES: ActiveRole[] = [
  'ward_desk',
  'officer',
  'supervisor',
  'admin',
  'researcher',
  'auditor',
];

export function isProtectedRole(role: ActiveRole): boolean {
  return PROTECTED_ROLES.includes(role);
}

export function getPortalLabelBn(role: ActiveRole): string {
  const matched = DEMO_ACCOUNTS.find((c) => c.role === role);
  if (matched) return matched.labelBn;
  if (role === 'researcher') return 'গবেষণা ও মূল্যায়ন পোর্টাল (Research)';
  if (role === 'auditor') return 'নিরীক্ষা পোর্টাল (Auditor)';
  return '১. নাগরিক পোর্টাল (Citizen Portal)';
}

export function getPortalPathForRole(role: ActiveRole): string {
  switch (role) {
    case 'ward_desk':
      return '/?role=ward_desk';
    case 'officer':
      return '/officer/dashboard';
    case 'supervisor':
      return '/supervisor/dashboard';
    case 'admin':
      return '/admin/dashboard';
    case 'researcher':
      return '/research/overview';
    case 'auditor':
      return '/admin/audit';
    case 'citizen':
      return '/citizen';
    default:
      return '/';
  }
}

export function isAuthorizedForRole(
  session: DemoAuthSession | null,
  targetRole: ActiveRole
): boolean {
  if (!isProtectedRole(targetRole)) return true;
  if (!session) return false;
  if (session.role === targetRole) return true;
  if (
    session.role === 'admin' &&
    (targetRole === 'researcher' || targetRole === 'auditor')
  ) {
    return true;
  }
  return false;
}

export async function fetchAuthSession(): Promise<DemoAuthSession | null> {
  try {
    const res = await fetch('/api/auth', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { session?: DemoAuthSession | null };
    return data.session ?? null;
  } catch {
    return null;
  }
}

async function parseAuthJsonResponse(res: Response): Promise<{
  session?: DemoAuthSession | null;
  error?: string;
} | null> {
  try {
    return (await res.json()) as {
      session?: DemoAuthSession | null;
      error?: string;
    };
  } catch {
    return null;
  }
}

function mapAuthHttpError(
  status: number,
  serverMessage: string | undefined,
  fallbackKind: 'credentials' | 'demo'
): string {
  if (serverMessage && serverMessage.trim().length > 0) {
    return serverMessage;
  }
  if (status === 400) {
    return 'প্রদত্ত তথ্য সঠিক নয়। অনুগ্রহ করে আবার যাচাই করুন।';
  }
  if (status === 401) {
    return fallbackKind === 'demo'
      ? 'নির্বাচিত ডেমো অ্যাকাউন্টটি পাওয়া যায়নি।'
      : 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
  if (status >= 500) {
    return 'সার্ভারে সাময়িক ত্রুটি হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
  }
  return fallbackKind === 'demo'
    ? 'ডেমো লগইন সম্পন্ন করতে সমস্যা হয়েছে।'
    : 'লগইন সম্পন্ন করতে সমস্যা হয়েছে।';
}

export async function loginWithCredentials(
  email: string,
  password: string
): Promise<{ session: DemoAuthSession | null; error?: string }> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });
    const data = await parseAuthJsonResponse(res);
    if (!res.ok || !data?.session) {
      return {
        session: null,
        error: mapAuthHttpError(res.status, data?.error, 'credentials'),
      };
    }
    return { session: data.session };
  } catch {
    return {
      session: null,
      error:
        'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। আপনার ইন্টারনেট সংযোগ বা সার্ভার চালু আছে কি না যাচাই করুন।',
    };
  }
}

export async function loginWithDemoRole(
  role: DemoAccountInfo['role']
): Promise<{ session: DemoAuthSession | null; error?: string }> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ quickDemoRole: role }),
    });
    const data = await parseAuthJsonResponse(res);
    if (!res.ok || !data?.session) {
      return {
        session: null,
        error: mapAuthHttpError(res.status, data?.error, 'demo'),
      };
    }
    return { session: data.session };
  } catch {
    return {
      session: null,
      error:
        'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। আপনার ইন্টারনেট সংযোগ বা সার্ভার চালু আছে কি না যাচাই করুন।',
    };
  }
}

export async function registerCitizenAccount(
  input: CitizenRegisterInput
): Promise<{ session: DemoAuthSession | null; error?: string }> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
    });
    const data = await parseAuthJsonResponse(res);
    if (!res.ok || !data?.session) {
      if (data?.error && data.error.trim().length > 0) {
        return { session: null, error: data.error };
      }
      if (res.status === 409) {
        return {
          session: null,
          error:
            'এই ইমেইল দিয়ে আগেই একটি অ্যাকাউন্ট খোলা হয়েছে। অনুগ্রহ করে লগইন করুন।',
        };
      }
      if (res.status === 429) {
        return {
          session: null,
          error: 'অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।',
        };
      }
      return {
        session: null,
        error: mapAuthHttpError(res.status, data?.error, 'credentials'),
      };
    }
    return { session: data.session };
  } catch {
    return {
      session: null,
      error:
        'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। আপনার ইন্টারনেট সংযোগ বা সার্ভার চালু আছে কি না যাচাই করুন।',
    };
  }
}

export async function logoutAuthSession(): Promise<void> {
  try {
    await fetch('/api/auth', {
      method: 'DELETE',
      credentials: 'include',
    });
  } catch {
    // Ignore network errors during logout cleanup
  }
}

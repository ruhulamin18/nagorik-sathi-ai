import type { ActiveRole } from '@/types/platform';
import { WORKSPACE_LABELS } from '@/data/constants';

export interface DemoAccountInfo {
  role: Exclude<ActiveRole, 'citizen' | 'researcher' | 'auditor'>;
  email: string;
  labelBn: string;
  roleTitleBn: string;
  actorNameBn: string;
  designationBn: string;
}

export interface DemoAuthSession {
  email: string;
  role: ActiveRole;
  nameBn: string;
  designationBn: string;
  loggedInAt: string;
}

export const DEMO_ACCOUNTS: DemoAccountInfo[] = [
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
    const data = (await res.json()) as {
      session?: DemoAuthSession;
      error?: string;
    };
    if (!res.ok || !data.session) {
      return {
        session: null,
        error: data.error || 'লগইন সম্পন্ন করতে সমস্যা হয়েছে।',
      };
    }
    return { session: data.session };
  } catch {
    return {
      session: null,
      error: 'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।',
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
    const data = (await res.json()) as {
      session?: DemoAuthSession;
      error?: string;
    };
    if (!res.ok || !data.session) {
      return {
        session: null,
        error: data.error || 'ডেমো লগইন সম্পন্ন করতে সমস্যা হয়েছে।',
      };
    }
    return { session: data.session };
  } catch {
    return {
      session: null,
      error: 'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।',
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

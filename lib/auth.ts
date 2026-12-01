import type { ActiveRole } from '@/components/nagorik/types';

export interface DemoCredential {
  role: Exclude<ActiveRole, 'citizen' | 'researcher' | 'auditor'>;
  email: string;
  password: string;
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

export const AUTH_STORAGE_KEY = 'nagorik_sathi_demo_session';

export const DEMO_CREDENTIALS: DemoCredential[] = [
  {
    role: 'ward_desk',
    email: 'helpdesk@civic.gov.bd',
    password: 'demo123',
    labelBn: '২. হেল্পডেস্ক কর্মক্ষেত্র (Helpdesk)',
    roleTitleBn: 'হেল্পডেস্ক',
    actorNameBn: 'হেল্পডেস্ক প্রতিনিধি',
    designationBn: 'ওয়ার্ড সহায়তা কেন্দ্র (হেল্পডেস্ক)',
  },
  {
    role: 'officer',
    email: 'officer@civic.gov.bd',
    password: 'demo123',
    labelBn: '৩. বিভাগীয় কর্মকর্তা কর্মক্ষেত্র (Officer)',
    roleTitleBn: 'বিভাগীয় কর্মকর্তা',
    actorNameBn: 'প্রকৌ. কামরুল হাসান',
    designationBn: 'বিভাগীয় কর্মকর্তা (বর্জ্য ও প্রকৌশল)',
  },
  {
    role: 'supervisor',
    email: 'supervisor@civic.gov.bd',
    password: 'demo123',
    labelBn: '৪. তদারকি কর্মকর্তা কর্মক্ষেত্র (Supervisor)',
    roleTitleBn: 'তদারকি কর্মকর্তা',
    actorNameBn: 'মো. তানভীর আহমেদ',
    designationBn: 'তদারকি কর্মকর্তা ও এসএলএ মনিটর',
  },
  {
    role: 'admin',
    email: 'admin@civic.gov.bd',
    password: 'demo123',
    labelBn: '৫. প্রশাসনিক ব্যবস্থাপনা কর্মক্ষেত্র (Admin)',
    roleTitleBn: 'অ্যাডমিন',
    actorNameBn: 'সিস্টেম অ্যাডমিন',
    designationBn: 'প্রশাসনিক ব্যবস্থাপনা ও অডিট',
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
  const matched = DEMO_CREDENTIALS.find((c) => c.role === role);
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

export function getAuthSession(): DemoAuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoAuthSession;
    if (!parsed || !parsed.email || !parsed.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setAuthSession(session: DemoAuthSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function authenticateDemoUser(
  email: string,
  password: string
): DemoAuthSession | null {
  const normalizedEmail = email.trim().toLowerCase();
  const matched = DEMO_CREDENTIALS.find(
    (cred) =>
      cred.email.toLowerCase() === normalizedEmail &&
      cred.password === password
  );

  if (!matched) return null;

  return {
    email: matched.email,
    role: matched.role,
    nameBn: matched.actorNameBn,
    designationBn: matched.designationBn,
    loggedInAt: new Date().toISOString(),
  };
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

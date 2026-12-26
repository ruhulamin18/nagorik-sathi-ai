import type { ActiveRole, OfficerProfile } from '@/types/platform';

/**
 * Single Source of Truth for consistent demo actor names, officer directory,
 * workspace labels, and status metadata across the entire platform.
 */
export const OFFICER_DIRECTORY: Record<string, OfficerProfile> = {
  'DEPT-WASTE': {
    deptId: 'DEPT-WASTE',
    nameBn: 'প্রকৌ. কামরুল হাসান',
    designationBn: 'সহকারী প্রধান বর্জ্য ব্যবস্থাপনা কর্মকর্তা',
    phone: '০১৭১১-০০০১০৩',
    deptBn: 'বর্জ্য ব্যবস্থাপনা বিভাগ',
    roomBn: 'কক্ষ নং ৩১২, নগর ভবন (জোন-২)',
    slaText: '১২ – ২৪ ঘণ্টা',
  },
  'DEPT-DRAIN': {
    deptId: 'DEPT-DRAIN',
    nameBn: 'প্রকৌ. তরিকুল ইসলাম',
    designationBn: 'নির্বাহী প্রকৌশলী (ড্রেনেজ ও খাল)',
    phone: '০১৭১১-০০০১০৪',
    deptBn: 'ড্রেনেজ ও জলাবদ্ধতা নিরসন বিভাগ',
    roomBn: 'কক্ষ নং ৪০৫, নগর ভবন (জোন-২)',
    slaText: '২৪ – ৪৮ ঘণ্টা',
  },
  'DEPT-LIGHT': {
    deptId: 'DEPT-LIGHT',
    nameBn: 'প্রকৌ. সাজ্জাদ হোসেন',
    designationBn: 'উপ-সহকারী প্রকৌশলী (বিদ্যুৎ ও সড়কবাতি)',
    phone: '০১৭১১-০০০১০৬',
    deptBn: 'বিদ্যুৎ ও সড়কবাতি বিভাগ',
    roomBn: 'কক্ষ নং ২১৮, নগর ভবন (জোন-২)',
    slaText: '২৪ – ৩৬ ঘণ্টা',
  },
  'DEPT-ROAD': {
    deptId: 'DEPT-ROAD',
    nameBn: 'প্রকৌ. ফারহানা ইয়াসমিন',
    designationBn: 'নির্বাহী প্রকৌশলী (পুরকৌশল ও সড়ক)',
    phone: '০১৭১১-০০০১০৫',
    deptBn: 'সড়ক ও অবকাঠামো প্রকৌশল বিভাগ',
    roomBn: 'কক্ষ নং ৪১০, নগর ভবন (জোন-২)',
    slaText: '৪৮ – ৭২ ঘণ্টা',
  },
  'DEPT-COORD': {
    deptId: 'DEPT-COORD',
    nameBn: 'ড. মাহমুদুল হক',
    designationBn: 'প্রধান সমন্বয় কর্মকর্তা, নাগরিক সেবা সেল',
    phone: '০১৭১১-০০০১০৭',
    deptBn: 'কেন্দ্রীয় নাগরিক সমন্বয় ও তদারকি সেল',
    roomBn: 'কক্ষ নং ২০১, নগর ভবন (জোন-২)',
    slaText: '২৪ ঘণ্টা',
  },
};

export interface WorkspaceMeta {
  titleBn: string;
  subtitleBn: string;
  actorNameBn: string;
  designationBn: string;
  roleTitleBn: string;
  portalLabelBn: string;
}

export const WORKSPACE_LABELS: Record<ActiveRole, WorkspaceMeta> = {
  citizen: {
    titleBn: 'নাগরিক পোর্টাল',
    subtitleBn: 'সার্বজনীন নাগরিক সেবা ও অভিযোগ ট্র্যাকিং বাতায়ন',
    actorNameBn: 'আব্দুর রহিম',
    designationBn: 'নিবন্ধিত নাগরিক (ওয়ার্ড নং ০৩, কাজীপাড়া)',
    roleTitleBn: 'নাগরিক',
    portalLabelBn: '১. নাগরিক পোর্টাল (Citizen Portal)',
  },
  ward_desk: {
    titleBn: 'হেল্পডেস্ক কর্মক্ষেত্র',
    subtitleBn: 'নাগরিক সহায়তা, অভিযোগ নিবন্ধন ও তথ্য যাচাই কেন্দ্র',
    actorNameBn: 'শারমিন আক্তার',
    designationBn: 'ওয়ার্ড সহায়ক কর্মকর্তা (হেল্পডেস্ক ও কল সেন্টার)',
    roleTitleBn: 'হেল্পডেস্ক',
    portalLabelBn: '২. হেল্পডেস্ক কর্মক্ষেত্র (Helpdesk)',
  },
  officer: {
    titleBn: 'বিভাগীয় কর্মকর্তা কর্মক্ষেত্র',
    subtitleBn: 'দপ্তরভিত্তিক নির্ধারিত কাজ, উপ-কাজ ও সমাধানের প্রমাণ ব্যবস্থাপনা',
    actorNameBn: 'প্রকৌ. কামরুল হাসান',
    designationBn: 'বিভাগীয় কর্মকর্তা (বর্জ্য ব্যবস্থাপনা বিভাগ)',
    roleTitleBn: 'বিভাগীয় কর্মকর্তা',
    portalLabelBn: '৩. বিভাগীয় কর্মকর্তা কর্মক্ষেত্র (Officer)',
  },
  supervisor: {
    titleBn: 'তদারকি কর্মকর্তা কর্মক্ষেত্র',
    subtitleBn: 'রাউটিং অনুমোদন, আন্তঃবিভাগীয় সমন্বয় ও নিষ্পত্তি যাচাই',
    actorNameBn: 'ড. মাহমুদুল হক',
    designationBn: 'প্রধান সমন্বয় কর্মকর্তা ও সুপারভাইজার',
    roleTitleBn: 'তদারকি কর্মকর্তা',
    portalLabelBn: '৪. তদারকি কর্মকর্তা কর্মক্ষেত্র (Supervisor)',
  },
  admin: {
    titleBn: 'প্রশাসনিক ব্যবস্থাপনা কর্মক্ষেত্র',
    subtitleBn: 'দপ্তর, ওয়ার্ড, রাউটিং নিয়ম, এসএলএ ও নিরীক্ষা লগ ব্যবস্থাপনা',
    actorNameBn: 'তানভীর আহমেদ',
    designationBn: 'সিস্টেম অ্যাডমিন (ICT সেল)',
    roleTitleBn: 'অ্যাডমিন',
    portalLabelBn: '৫. প্রশাসনিক ব্যবস্থাপনা কর্মক্ষেত্র (Admin)',
  },
  researcher: {
    titleBn: 'গবেষণা ও মূল্যায়ন কর্মক্ষেত্র',
    subtitleBn: 'সিস্টেম কার্যকারিতা ও সেবা মানদণ্ড বিশ্লেষণ',
    actorNameBn: 'ড. নাসরিন সুলতানা',
    designationBn: 'R&D প্রধান গবেষক',
    roleTitleBn: 'গবেষক',
    portalLabelBn: 'গবেষণা ও মূল্যায়ন পোর্টাল (Research)',
  },
  auditor: {
    titleBn: 'নিরীক্ষা কর্মক্ষেত্র',
    subtitleBn: 'কার্যক্রম ও নিরীক্ষা লগ যাচাই',
    actorNameBn: 'মিজানুর রহমান',
    designationBn: 'কমপ্লায়েন্স নিরীক্ষক',
    roleTitleBn: 'নিরীক্ষক',
    portalLabelBn: 'নিরীক্ষা পোর্টাল (Auditor)',
  },
};

export interface StatusMeta {
  labelBn: string;
  variant: 'success' | 'warning' | 'error' | 'info' | 'neutral';
}

export const STATUS_META: Record<string, StatusMeta> = {
  Submitted: { labelBn: 'অভিযোগ জমা হয়েছে', variant: 'info' },
  'Information needed': { labelBn: 'অতিরিক্ত তথ্য প্রয়োজন', variant: 'warning' },
  'Under review': { labelBn: 'অনুমোদনের অপেক্ষায়', variant: 'warning' },
  Assigned: { labelBn: 'দায়িত্বপ্রাপ্ত বিভাগে প্রেরিত', variant: 'info' },
  'In progress': { labelBn: 'কার্যক্রম চলমান', variant: 'info' },
  Blocked: { labelBn: 'পূর্ববর্তী কাজের অপেক্ষায়', variant: 'warning' },
  'Resolution submitted': { labelBn: 'সমাধান জমা হয়েছে', variant: 'warning' },
  Resolved: { labelBn: 'সমাধান সম্পন্ন', variant: 'success' },
  Reopened: { labelBn: 'পুনরায় খোলা হয়েছে', variant: 'error' },
  Closed: { labelBn: 'বন্ধ করা হয়েছে', variant: 'success' },
  Completed: { labelBn: 'সম্পন্ন হয়েছে', variant: 'success' },
  Pending: { labelBn: 'অপেক্ষমাণ', variant: 'neutral' },
};

export const CITIZEN_SUPPORT = {
  complaintHotline: '১৬১০৬',
  nationalService: '৩৩৩',
  emergency: '৯৯৯',
} as const;

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaNumber(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

import { demoData, type DemoRecord } from '@/data/demoData';
import type {
  PlatformSnapshot,
  UserRecord,
  RoleRecord,
  WardRecord,
  DepartmentRecord,
  AssetRecord,
  ResponsibilityRuleRecord,
  SlaRuleRecord,
  ServiceRecord,
  GovernmentDocumentRecord,
  CaseRecord,
  CaseTaskRecord,
  CaseEventRecord,
  EvidenceRecord,
  RoutingReviewRecord,
  DuplicateCandidateRecord,
  FeedbackAppealRecord,
  NotificationRecord,
  AuditLogRecord,
  IntegrationLogRecord,
  ResearchEvaluationRecord,
} from '@/types/platform';

type DemoCollections = typeof demoData;
type CollectionName = keyof DemoCollections;

export interface ServerCitizenAuthRecord {
  uid: string;
  email: string;
  nameBn: string;
  phone?: string;
  role: 'citizen';
  passwordHash: string;
  createdAt: string;
}

type RepoState = { [Key in CollectionName]: DemoRecord[] };

const globalForRepo = globalThis as typeof globalThis & {
  __nagorikRepoState?: RepoState;
  __nagorikAuthUsersStore?: Map<string, ServerCitizenAuthRecord>;
};

if (!globalForRepo.__nagorikRepoState) {
  globalForRepo.__nagorikRepoState = {
    cityCorporations: structuredClone(demoData.cityCorporations),
    roles: structuredClone(demoData.roles),
    users: structuredClone(demoData.users),
    wards: structuredClone(demoData.wards),
    departments: structuredClone(demoData.departments),
    assets: structuredClone(demoData.assets),
    responsibilityRules: structuredClone(demoData.responsibilityRules),
    slaRules: structuredClone(demoData.slaRules),
    services: structuredClone(demoData.services),
    governmentDocuments: structuredClone(demoData.governmentDocuments),
    cases: structuredClone(demoData.cases),
    caseTasks: structuredClone(demoData.caseTasks),
    caseEvents: structuredClone(demoData.caseEvents),
    evidence: structuredClone(demoData.evidence),
    routingReviews: structuredClone(demoData.routingReviews),
    duplicateCandidates: structuredClone(demoData.duplicateCandidates),
    feedbackAppeals: structuredClone(demoData.feedbackAppeals),
    notifications: structuredClone(demoData.notifications),
    auditLogs: structuredClone(demoData.auditLogs),
    integrationLogs: structuredClone(demoData.integrationLogs),
    researchEvaluations: structuredClone(demoData.researchEvaluations),
  };
}

if (!globalForRepo.__nagorikAuthUsersStore) {
  globalForRepo.__nagorikAuthUsersStore = new Map();
}

const state: RepoState = globalForRepo.__nagorikRepoState;
const authUsersStore: Map<string, ServerCitizenAuthRecord> =
  globalForRepo.__nagorikAuthUsersStore;

const now = () => new Date();
const value = (record: DemoRecord, key: string) => record[key];
const text = (record: DemoRecord, key: string) => String(value(record, key) ?? '');

function collection(name: CollectionName): DemoRecord[] {
  return state[name];
}

function addRecord(name: CollectionName, fields: Record<string, unknown>): DemoRecord {
  const rows = collection(name);
  const id = rows.reduce((largest, record) => Math.max(largest, record.id), 0) + 1;
  const record: DemoRecord = { id, ...fields };
  rows.push(record);
  return record;
}

function findCase(caseNumber: string): DemoRecord {
  const record = collection('cases').find((item) => text(item, 'caseNumber') === caseNumber);
  if (!record) throw new Error(`Case ${caseNumber} not found`);
  return record;
}

function addCaseEvent(fields: Record<string, unknown>) {
  return addRecord('caseEvents', { createdAt: now(), ...fields });
}

function addAuditLog(fields: Record<string, unknown>) {
  return addRecord('auditLogs', { createdAt: now(), ...fields });
}

export function findAuthUserByEmail(
  email: string
): ServerCitizenAuthRecord | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  return authUsersStore.get(normalized) ?? null;
}

export function hasExistingUserEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  if (authUsersStore.has(normalized)) return true;
  return collection('users').some(
    (item) => text(item, 'email').trim().toLowerCase() === normalized
  );
}

export function updateCitizenProfile(params: {
  uid: string;
  nameBn: string;
  phone: string;
  wardId: string;
  contactPreference: string;
}): boolean {
  const user = collection('users').find((item) => text(item, 'uid') === params.uid);
  if (!user || text(user, 'role') !== 'citizen') return false;
  if (!collection('wards').some((item) => text(item, 'wardId') === params.wardId)) return false;
  user.name = params.nameBn;
  user.nameBn = params.nameBn;
  user.phone = params.phone;
  user.wardId = params.wardId;
  user.contactPreference = params.contactPreference;
  user.updatedAt = now();
  for (const account of authUsersStore.values()) {
    if (account.uid === params.uid) {
      account.nameBn = params.nameBn;
      account.phone = params.phone;
    }
  }
  return true;
}

export function createCitizenUser(params: {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
}): UserRecord {
  const normalizedEmail = params.email.trim().toLowerCase();
  const trimmedName = params.name.trim();
  const cleanedPhone = params.phone?.trim() || undefined;
  const timestamp = now();
  const uidSuffix =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 8)
      : `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const uid = `citizen-${uidSuffix}`;

  // Store passwordHash strictly in the server-only auth store (never in PlatformSnapshot)
  authUsersStore.set(normalizedEmail, {
    uid,
    email: normalizedEmail,
    nameBn: trimmedName,
    ...(cleanedPhone ? { phone: cleanedPhone } : {}),
    role: 'citizen',
    passwordHash: params.passwordHash,
    createdAt: timestamp.toISOString(),
  });

  // Always force role: 'citizen' on public user record
  const created = addRecord('users', {
    uid,
    email: normalizedEmail,
    name: trimmedName,
    nameBn: trimmedName,
    ...(cleanedPhone ? { phone: cleanedPhone } : {}),
    role: 'citizen',
    isActive: true,
    isSynthetic: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  addAuditLog({
    actorUid: uid,
    actorName: trimmedName,
    actorRole: 'citizen',
    action: 'CITIZEN_REGISTERED',
    resourceType: 'User',
    resourceId: uid,
    detailsBn: `নতুন নাগরিক অ্যাকাউন্ট নিবন্ধিত হয়েছে (${normalizedEmail})।`,
    ipHash: 'sha256:self-register',
    tamperDigest: `digest:${timestamp.getTime().toString(36)}`,
  });

  return structuredClone(created) as unknown as UserRecord;
}

export async function getPlatformSnapshot(): Promise<PlatformSnapshot> {
  const safeUsers = (
    structuredClone(collection('users')) as Array<Record<string, unknown>>
  ).map((user) => {
    const rest = { ...user };
    delete rest.passwordHash;
    return rest as unknown as UserRecord;
  });

  return {
    users: safeUsers,
    roles: structuredClone(collection('roles')) as unknown as RoleRecord[],
    wards: structuredClone(collection('wards')) as unknown as WardRecord[],
    departments: structuredClone(collection('departments')) as unknown as DepartmentRecord[],
    assets: structuredClone(collection('assets')) as unknown as AssetRecord[],
    responsibilityRules: structuredClone(collection('responsibilityRules')) as unknown as ResponsibilityRuleRecord[],
    slaRules: structuredClone(collection('slaRules')) as unknown as SlaRuleRecord[],
    services: structuredClone(collection('services')) as unknown as ServiceRecord[],
    governmentDocuments: structuredClone(collection('governmentDocuments')) as unknown as GovernmentDocumentRecord[],
    cases: structuredClone(collection('cases')) as unknown as CaseRecord[],
    caseTasks: structuredClone(collection('caseTasks')) as unknown as CaseTaskRecord[],
    caseEvents: structuredClone(collection('caseEvents')) as unknown as CaseEventRecord[],
    evidence: structuredClone(collection('evidence')) as unknown as EvidenceRecord[],
    routingReviews: structuredClone(collection('routingReviews')) as unknown as RoutingReviewRecord[],
    duplicateCandidates: structuredClone(collection('duplicateCandidates')) as unknown as DuplicateCandidateRecord[],
    feedbackAppeals: structuredClone(collection('feedbackAppeals')) as unknown as FeedbackAppealRecord[],
    notifications: structuredClone(collection('notifications')) as unknown as NotificationRecord[],
    auditLogs: structuredClone(collection('auditLogs')) as unknown as AuditLogRecord[],
    integrationLogs: structuredClone(collection('integrationLogs')) as unknown as IntegrationLogRecord[],
    researchEvaluations: structuredClone(collection('researchEvaluations')) as unknown as ResearchEvaluationRecord[],
    lastSyncedAt: now().toISOString(),
  };
}

export async function createNewComplaintCase(payload: {
  title: string;
  originalDescription: string;
  normalizedDescription: string;
  category: string;
  severity: string;
  citizenUid: string;
  citizenName: string;
  citizenPhone: string;
  contactPreference: string;
  submittedVia: string;
  wardId: string;
  roadName?: string;
  landmark: string;
  assetId?: string;
  latitude: number;
  longitude: number;
  voiceTranscript?: string;
  imageUrl?: string;
  linkedParentCaseNumber?: string;
  aiConfidence: number;
  aiExtractedEntities: unknown;
  aiRecommendedDeptId: string;
  aiRoutingReason: string;
  aiRuleReference: string;
  requiresHumanReview: boolean;
  humanReviewReason?: string;
  secondaryDepartments: Array<{
    deptId: string;
    nameBn: string;
    taskTitleBn: string;
    sequenceOrder: number;
  }>;
  duplicateCandidatesFound: Array<{
    candidateCaseNumber: string;
    similarityScore: number;
    distanceMeters: number;
    matchExplanationBn: string;
  }>;
}) {
  let suffix = 1008;
  while (collection('cases').some((item) => text(item, 'caseNumber') === `NS-2026-${suffix}`)) {
    suffix += 1;
  }

  const caseNumber = `NS-2026-${suffix}`;
  const isMulti = payload.secondaryDepartments.length > 1;
  const initialStatus = payload.requiresHumanReview ? 'Under review' : 'Assigned';
  const createdAt = now();
  const dueAt = new Date(createdAt.getTime() + 48 * 3_600_000);
  const createdCase = addRecord('cases', {
    caseNumber,
    title: payload.title,
    originalDescription: payload.originalDescription,
    normalizedDescription: payload.normalizedDescription,
    category: payload.category,
    severity: payload.severity,
    status: initialStatus,
    citizenUid: payload.citizenUid,
    citizenName: payload.citizenName,
    citizenPhone: payload.citizenPhone,
    contactPreference: payload.contactPreference,
    submittedVia: payload.submittedVia,
    wardId: payload.wardId,
    roadName: payload.roadName || payload.landmark,
    landmark: payload.landmark,
    assetId: payload.assetId || null,
    latitude: payload.latitude,
    longitude: payload.longitude,
    locationConfirmed: true,
    consentGiven: true,
    aiPredictedCategory: payload.category,
    aiConfidence: payload.aiConfidence,
    aiExtractedEntities: payload.aiExtractedEntities,
    aiRecommendedDeptId: payload.aiRecommendedDeptId,
    aiRoutingReason: payload.aiRoutingReason,
    aiRuleReference: payload.aiRuleReference,
    requiresHumanReview: payload.requiresHumanReview,
    humanReviewReason: payload.humanReviewReason || null,
    primaryDepartmentId: payload.aiRecommendedDeptId,
    isMultiDepartment: isMulti,
    slaHours: isMulti ? 72 : 48,
    dueAt,
    linkedParentCaseNumber: payload.linkedParentCaseNumber || null,
    imageUrl: payload.imageUrl || null,
    voiceTranscript: payload.voiceTranscript || null,
    isSynthetic: true,
    createdAt,
    updatedAt: createdAt,
  });

  let previousTaskNumber: string | null = null;
  for (const subtask of payload.secondaryDepartments) {
    const taskNumber = `TSK-${suffix}-${subtask.sequenceOrder}`;
    const isBlocked = subtask.sequenceOrder > 1;
    addRecord('caseTasks', {
      taskNumber,
      caseNumber,
      departmentId: subtask.deptId,
      assignedOfficerName: `${subtask.nameBn} দায়িত্বপ্রাপ্ত কর্মকর্তা`,
      titleBn: `Sub-task ${subtask.sequenceOrder}: ${subtask.taskTitleBn}`,
      descriptionBn: `${payload.landmark} (${payload.wardId}) এলাকায় "${payload.title}" সমাধানের জন্য বিভাগীয় কার্যাদেশ।`,
      sequenceOrder: subtask.sequenceOrder,
      predecessorTaskNumber: previousTaskNumber,
      priority: payload.severity,
      status: isBlocked ? 'Blocked' : 'Assigned',
      blockerReason: isBlocked
        ? `পূর্ববর্তী ধাপ (${previousTaskNumber}) সম্পন্ন না হওয়া পর্যন্ত এই ধাপ অপেক্ষমাণ থাকবে।`
        : null,
      slaHours: 24 * subtask.sequenceOrder,
      dueAt: new Date(createdAt.getTime() + 24 * subtask.sequenceOrder * 3_600_000),
      createdAt,
      updatedAt: createdAt,
    });
    previousTaskNumber = taskNumber;
  }

  addRecord('routingReviews', {
    caseNumber,
    aiCategory: payload.category,
    aiRecommendedDeptId: payload.aiRecommendedDeptId,
    aiConfidence: payload.aiConfidence,
    ruleReference: payload.aiRuleReference,
    routingReasonBn: payload.aiRoutingReason,
    reviewDecision: payload.requiresHumanReview ? 'Pending' : 'Approved',
    finalDeptId: payload.aiRecommendedDeptId,
    createdAt,
  });

  for (const duplicate of payload.duplicateCandidatesFound) {
    addRecord('duplicateCandidates', {
      primaryCaseNumber: duplicate.candidateCaseNumber,
      candidateCaseNumber: caseNumber,
      similarityScore: duplicate.similarityScore,
      distanceMeters: duplicate.distanceMeters,
      timeDeltaHours: 2,
      matchExplanationBn: duplicate.matchExplanationBn,
      reviewStatus: 'Candidate',
      createdAt,
    });
  }

  addCaseEvent({
    caseNumber,
    taskNumber: null,
    actorUid: payload.citizenUid,
    actorName: payload.citizenName,
    actorRole: 'citizen',
    previousState: 'None',
    newState: initialStatus,
    eventType: 'StateTransition',
    reasonBn: payload.linkedParentCaseNumber
      ? `পূর্বে বন্ধ হওয়া কেস (${payload.linkedParentCaseNumber})-এর পরবর্তী নতুন ঘটনা হিসেবে Linked Case খোলা হয়েছে।`
      : `নাগরিক ইনটেক ও ১০-ধাপ AI পাইপলাইন শেষে কেস তৈরি হয়েছে (${payload.secondaryDepartments.length}টি Sub-task)।`,
    tamperHash: `sha256:${Date.now().toString(16)}${suffix}`,
  });
  addRecord('notifications', {
    recipientRole: 'citizen',
    recipientUid: payload.citizenUid,
    caseNumber,
    titleBn: `নতুন কেস নিবন্ধিত: ${caseNumber}`,
    messageBn: `আপনার অভিযোগটি "${initialStatus}" অবস্থায় নিবন্ধিত হয়েছে এবং ট্র্যাকিংয়ের জন্য প্রস্তুত।`,
    channel: payload.contactPreference,
    isRead: false,
    createdAt,
  });
  addAuditLog({
    actorUid: payload.citizenUid,
    actorName: payload.citizenName,
    actorRole: 'citizen',
    action: 'CREATE_PARENT_CASE',
    resourceType: 'Case',
    resourceId: caseNumber,
    detailsBn: `ওয়ার্ড ${payload.wardId}-এ "${payload.title}" কেস তৈরি (${payload.aiRuleReference})।`,
    ipHash: 'sha256:client-verified',
    tamperDigest: `digest:${Date.now().toString(36)}`,
  });

  return structuredClone(createdCase);
}

export async function updateSubTaskAndEvidence(payload: {
  taskNumber: string;
  caseNumber: string;
  newStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  departmentId: string;
  commentBn: string;
  blockerReason?: string;
  withEvidence?: boolean;
  beforeImageLabel?: string;
  afterImageLabel?: string;
  workReportBn?: string;
}) {
  const task = collection('caseTasks').find((item) => text(item, 'taskNumber') === payload.taskNumber);
  if (!task) throw new Error('Sub-task not found');
  if (text(task, 'caseNumber') !== payload.caseNumber) {
    throw new Error('Sub-task does not belong to the requested case');
  }
  if (text(task, 'departmentId') !== payload.departmentId) {
    throw new Error('Sub-task does not belong to the requested department');
  }

  const timestamp = now();
  const parentCase = findCase(payload.caseNumber);
  const previousTaskStatus = task.status;
  let evidenceCode: string | null = null;
  if (payload.withEvidence) {
    const suffix = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()
      : `${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 100)}`;
    evidenceCode = `EVD-${suffix}`;
    addRecord('evidence', {
      evidenceCode,
      caseNumber: payload.caseNumber,
      taskNumber: payload.taskNumber,
      uploadedByUid: payload.actorUid,
      uploadedByName: payload.actorName,
      departmentId: payload.departmentId,
      beforeImageUrl: payload.beforeImageLabel || 'synthetic://before-work-photo',
      afterImageUrl: payload.afterImageLabel || 'synthetic://after-work-photo',
      officerCommentBn: payload.commentBn,
      workCompletionReportBn: payload.workReportBn || payload.commentBn,
      capturedLat: Number(parentCase.latitude) || 23.7955,
      capturedLng: Number(parentCase.longitude) || 90.3735,
      locationVerified: true,
      timestampVerified: true,
      completenessScore: 1,
      verificationStatus: 'Pending',
      createdAt: timestamp,
    });
  }

  Object.assign(task, {
    status: payload.newStatus,
    blockerReason: payload.newStatus === 'Blocked' ? payload.blockerReason || payload.commentBn : null,
    completedAt:
      payload.newStatus === 'Resolution submitted' || payload.newStatus === 'Verified' ? timestamp : null,
    updatedAt: timestamp,
  });

  if (payload.newStatus === 'Resolution submitted' || payload.newStatus === 'Verified') {
    for (const dependentTask of collection('caseTasks')) {
      if (
        text(dependentTask, 'caseNumber') === payload.caseNumber &&
        value(dependentTask, 'predecessorTaskNumber') === payload.taskNumber &&
        value(dependentTask, 'status') === 'Blocked'
      ) {
        Object.assign(dependentTask, { status: 'Assigned', blockerReason: null, updatedAt: timestamp });
        addCaseEvent({
          caseNumber: payload.caseNumber,
          taskNumber: dependentTask.taskNumber,
          actorUid: 'system-orchestrator',
          actorName: 'Case Orchestration Engine',
          actorRole: 'supervisor',
          previousState: 'Blocked',
          newState: 'Assigned',
          eventType: 'TaskUpdate',
          reasonBn: `পূর্ববর্তী নির্ভরশীল টাস্ক (${payload.taskNumber}) সম্পন্ন হওয়ায় "${text(dependentTask, 'titleBn')}" স্বয়ংক্রিয়ভাবে আনব্লক ও সক্রিয় করা হয়েছে।`,
          tamperHash: `sha256:dep-unblock-${Date.now().toString(16)}`,
        });
      }
    }
  }

  const caseTasks = collection('caseTasks').filter(
    (item) => text(item, 'caseNumber') === payload.caseNumber
  );
  const allSubmittedOrVerified = caseTasks.every(
    (item) => value(item, 'status') === 'Resolution submitted' || value(item, 'status') === 'Verified'
  );
  const anyBlocked = caseTasks.some((item) => value(item, 'status') === 'Blocked');
  const newParentStatus = allSubmittedOrVerified
    ? 'Resolution submitted'
    : anyBlocked && caseTasks.every((item) => value(item, 'status') !== 'In progress')
    ? 'Blocked'
    : 'In progress';
  Object.assign(parentCase, { status: newParentStatus, updatedAt: timestamp });

  addCaseEvent({
    caseNumber: payload.caseNumber,
    taskNumber: payload.taskNumber,
    actorUid: payload.actorUid,
    actorName: payload.actorName,
    actorRole: payload.actorRole,
    previousState: previousTaskStatus,
    newState: payload.newStatus,
    eventType: evidenceCode ? 'EvidenceUpload' : 'TaskUpdate',
    reasonBn: payload.commentBn,
    evidenceReference: evidenceCode,
    tamperHash: `sha256:task-${Date.now().toString(16)}`,
  });
  addAuditLog({
    actorUid: payload.actorUid,
    actorName: payload.actorName,
    actorRole: payload.actorRole,
    action: evidenceCode ? 'SUBMIT_TASK_EVIDENCE' : 'UPDATE_SUBTASK_STATUS',
    resourceType: 'SubTask',
    resourceId: payload.taskNumber,
    detailsBn: `কেস ${payload.caseNumber}-এর টাস্ক ${payload.taskNumber} স্ট্যাটাস "${payload.newStatus}"-এ উন্নীত (${payload.commentBn})।`,
    ipHash: 'sha256:officer-console',
    tamperDigest: `digest:${Date.now().toString(36)}`,
  });

  return { success: true, evidenceCode, newParentStatus };
}

export async function executeSupervisorAction(payload: {
  actionType:
    | 'APPROVE_ROUTING'
    | 'OVERRIDE_ROUTING'
    | 'VERIFY_EVIDENCE'
    | 'APPROVE_CLOSURE'
    | 'APPROVE_REOPEN'
    | 'ESCALATE_CASE'
    | 'REVIEW_DUPLICATE';
  caseNumber: string;
  actorUid: string;
  actorName: string;
  reasonBn: string;
  newDepartmentId?: string;
  evidenceCode?: string;
  duplicateId?: number;
  duplicateDecision?: 'ConfirmedSameIncident' | 'ConfirmedDifferent' | 'Unmerged';
}) {
  if (!payload.actorUid || !payload.actorName || !payload.reasonBn?.trim()) {
    throw new Error('Supervisor identity and decision reason are required');
  }
  const currentCase = findCase(payload.caseNumber);
  const timestamp = now();
  const previousCaseStatus = currentCase.status;
  let resolutionComplete: boolean | undefined;

  if (payload.actionType === 'APPROVE_ROUTING' || payload.actionType === 'OVERRIDE_ROUTING') {
    const targetDepartment = payload.newDepartmentId || text(currentCase, 'primaryDepartmentId') || 'DEPT-DRAIN';
    const isOverride = payload.actionType === 'OVERRIDE_ROUTING';
    Object.assign(currentCase, {
      status: 'Assigned',
      primaryDepartmentId: targetDepartment,
      requiresHumanReview: false,
      routingApprovedBy: payload.actorName,
      routingOverrideReason: isOverride ? payload.reasonBn : null,
      updatedAt: timestamp,
    });
    addRecord('routingReviews', {
      caseNumber: payload.caseNumber,
      aiCategory: currentCase.category || 'Uncertain',
      aiRecommendedDeptId: currentCase.aiRecommendedDeptId || 'DEPT-DRAIN',
      aiConfidence: currentCase.aiConfidence || 0.7,
      ruleReference: currentCase.aiRuleReference || 'RULE-HITL',
      routingReasonBn: payload.reasonBn,
      reviewDecision: isOverride ? 'Overridden' : 'Approved',
      finalDeptId: targetDepartment,
      overrideReasonBn: isOverride ? payload.reasonBn : null,
      reviewedByUid: payload.actorUid,
      reviewedByName: payload.actorName,
      createdAt: timestamp,
    });
    addCaseEvent({
      caseNumber: payload.caseNumber,
      actorUid: payload.actorUid,
      actorName: payload.actorName,
      actorRole: 'supervisor',
      previousState: previousCaseStatus,
      newState: 'Assigned',
      eventType: 'RoutingReview',
      reasonBn: isOverride
        ? `সুপারভাইজার AI সুপারিশ ওভাররাইড করে ${targetDepartment} নির্ধারণ করেছেন। কারণ: ${payload.reasonBn}`
        : `সুপারভাইজার রাউটিং ও Parent Case অনুমোদন করেছেন: ${payload.reasonBn}`,
      tamperHash: `sha256:sup-route-${Date.now().toString(16)}`,
    });
  } else if (payload.actionType === 'VERIFY_EVIDENCE') {
    if (!payload.evidenceCode) throw new Error('Evidence code is required to verify evidence');
    const evidence = collection('evidence').find(
      (item) =>
        text(item, 'evidenceCode') === payload.evidenceCode &&
        text(item, 'caseNumber') === payload.caseNumber &&
        value(item, 'verificationStatus') === 'Pending'
    );
    if (!evidence) throw new Error('Pending evidence for this case was not found');

    Object.assign(evidence, {
      verificationStatus: 'Verified',
      verifiedByName: payload.actorName,
      verificationCommentBn: payload.reasonBn,
    });
    resolutionComplete = !collection('evidence').some(
      (item) =>
        text(item, 'caseNumber') === payload.caseNumber &&
        value(item, 'verificationStatus') === 'Pending'
    );
    if (resolutionComplete) Object.assign(currentCase, { status: 'Resolved', updatedAt: timestamp });
    addCaseEvent({
      caseNumber: payload.caseNumber,
      actorUid: payload.actorUid,
      actorName: payload.actorName,
      actorRole: 'supervisor',
      previousState: previousCaseStatus || 'Resolution submitted',
      newState: resolutionComplete ? 'Resolved' : previousCaseStatus,
      eventType: 'StateTransition',
      reasonBn: resolutionComplete
        ? 'সুপারভাইজার সমাধানের সব প্রমাণ যাচাই করে Resolved ঘোষণা করেছেন; নাগরিককে অবহিত করা হয়েছে।'
        : `সুপারভাইজার সমাধানের প্রমাণ (${payload.evidenceCode}) যাচাই করেছেন। আরও প্রমাণ যাচাই বাকি।`,
      evidenceReference: payload.evidenceCode,
      tamperHash: `sha256:sup-verify-${Date.now().toString(16)}`,
    });
    if (resolutionComplete) {
      addRecord('notifications', {
        recipientRole: 'citizen',
        caseNumber: payload.caseNumber,
        titleBn: `কেস ${payload.caseNumber} সমাধান যাচাইকৃত (Resolved)`,
        messageBn:
          'কর্মকর্তা আপনার সমস্যার সমাধানের প্রমাণ যাচাই করেছেন। সমস্যাটি সমাধান না হয়ে থাকলে আপনি "সমস্যা সমাধান হয়নি (Reopen)" বাটনে ক্লিক করে আপত্তি জানাতে পারেন।',
        channel: 'Web + SMS',
        isRead: false,
        createdAt: timestamp,
      });
    }
  } else if (payload.actionType === 'APPROVE_CLOSURE') {
    Object.assign(currentCase, {
      status: 'Closed',
      closureApprovedBy: payload.actorName,
      closureReason: payload.reasonBn,
      updatedAt: timestamp,
    });
    addCaseEvent({
      caseNumber: payload.caseNumber,
      actorUid: payload.actorUid,
      actorName: payload.actorName,
      actorRole: 'supervisor',
      previousState: previousCaseStatus || 'Resolved',
      newState: 'Closed',
      eventType: 'Closure',
      reasonBn: `চূড়ান্ত কেস বন্ধের অনুমোদন (Human-in-the-Loop): ${payload.reasonBn}`,
      tamperHash: `sha256:sup-close-${Date.now().toString(16)}`,
    });
  } else if (payload.actionType === 'ESCALATE_CASE') {
    Object.assign(currentCase, { isEscalated: true, severity: 'High', updatedAt: timestamp });
    addCaseEvent({
      caseNumber: payload.caseNumber,
      actorUid: payload.actorUid,
      actorName: payload.actorName,
      actorRole: 'supervisor',
      previousState: previousCaseStatus || 'In progress',
      newState: 'In progress (Escalated)',
      eventType: 'Escalation',
      reasonBn: `SLA অতিক্রম/জরুরি অগ্রাধিকারের কারণে ঊর্ধ্বতন কর্তৃপক্ষের কাছে Escalate করা হলো: ${payload.reasonBn}`,
      tamperHash: `sha256:sup-esc-${Date.now().toString(16)}`,
    });
  } else if (payload.actionType === 'APPROVE_REOPEN') {
    Object.assign(currentCase, { status: 'Reopened', updatedAt: timestamp });
    for (const task of collection('caseTasks')) {
      if (text(task, 'caseNumber') === payload.caseNumber) {
        Object.assign(task, { status: 'Reopened', updatedAt: timestamp });
      }
    }
    addCaseEvent({
      caseNumber: payload.caseNumber,
      actorUid: payload.actorUid,
      actorName: payload.actorName,
      actorRole: 'supervisor',
      previousState: previousCaseStatus,
      newState: 'Reopened',
      eventType: 'Reopen',
      reasonBn: `সুপারভাইজার কেস পুনরায় খুলেছেন: ${payload.reasonBn}`,
      tamperHash: `sha256:sup-reopen-${Date.now().toString(16)}`,
    });
  } else if (payload.actionType === 'REVIEW_DUPLICATE' && payload.duplicateId && payload.duplicateDecision) {
    const duplicate = collection('duplicateCandidates').find((item) => item.id === payload.duplicateId);
    if (!duplicate) throw new Error('Duplicate candidate not found');
    Object.assign(duplicate, {
      reviewStatus: payload.duplicateDecision,
      reviewedByName: payload.actorName,
      reviewNoteBn: payload.reasonBn,
    });
  }

  addAuditLog({
    actorUid: payload.actorUid,
    actorName: payload.actorName,
    actorRole: 'supervisor',
    action: payload.actionType,
    resourceType: 'Case',
    resourceId: payload.caseNumber,
    detailsBn: payload.reasonBn,
    ipHash: 'sha256:supervisor-console',
    tamperDigest: `digest:${Date.now().toString(36)}`,
  });

  return { success: true, resolutionComplete };
}

export async function submitCitizenFeedbackOrReopen(payload: {
  caseNumber: string;
  citizenUid: string;
  citizenName: string;
  requestType: 'Feedback' | 'ReopenRequest' | 'RoutingObjection' | 'InfoCorrection';
  isResolvedSatisfaction: boolean;
  reasonBn: string;
}) {
  const currentCase = findCase(payload.caseNumber);
  const timestamp = now();
  const previousCaseStatus = currentCase.status;
  const reopening = payload.requestType === 'ReopenRequest' || !payload.isResolvedSatisfaction;
  addRecord('feedbackAppeals', {
    caseNumber: payload.caseNumber,
    citizenUid: payload.citizenUid,
    citizenName: payload.citizenName,
    requestType: payload.requestType,
    isResolvedSatisfaction: payload.isResolvedSatisfaction,
    reasonBn: payload.reasonBn,
    status: payload.requestType === 'ReopenRequest' ? 'Approved' : 'Pending',
    supervisorResponseBn:
      payload.requestType === 'ReopenRequest'
        ? 'নাগরিকের আপত্তির পরিপ্রেক্ষিতে কেস ও সংশ্লিষ্ট বিভাগীয় টাস্ক স্বয়ংক্রিয়ভাবে পুনরায় খোলা (Reopened) হয়েছে।'
        : null,
    createdAt: timestamp,
  });

  if (reopening) {
    Object.assign(currentCase, {
      status: 'Reopened',
      citizenSatisfied: false,
      reopenCount: Number(value(currentCase, 'reopenCount') || 0) + 1,
      updatedAt: timestamp,
    });
    for (const task of collection('caseTasks')) {
      if (text(task, 'caseNumber') === payload.caseNumber) {
        Object.assign(task, { status: 'Reopened', updatedAt: timestamp });
      }
    }
    addCaseEvent({
      caseNumber: payload.caseNumber,
      actorUid: payload.citizenUid,
      actorName: payload.citizenName,
      actorRole: 'citizen',
      previousState: previousCaseStatus || 'Resolved',
      newState: 'Reopened',
      eventType: 'Reopen',
      reasonBn: `নাগরিক "সমস্যা সমাধান হয়নি" বলে আপত্তি জানিয়েছেন: "${payload.reasonBn}"। কেস পুনরায় সচল করা হলো।`,
      tamperHash: `sha256:cit-reopen-${Date.now().toString(16)}`,
    });
  } else {
    Object.assign(currentCase, { citizenSatisfied: true, updatedAt: timestamp });
    addCaseEvent({
      caseNumber: payload.caseNumber,
      actorUid: payload.citizenUid,
      actorName: payload.citizenName,
      actorRole: 'citizen',
      previousState: previousCaseStatus,
      newState: previousCaseStatus,
      eventType: 'StateTransition',
      reasonBn: `নাগরিক ইতিবাচক প্রতিক্রিয়া ও সমাধানের স্বীকৃতি দিয়েছেন: "${payload.reasonBn}"`,
      tamperHash: `sha256:cit-fb-${Date.now().toString(16)}`,
    });
  }
  return { success: true };
}

export async function createAdminConfigItem(payload: {
  configType: 'RULE' | 'DOCUMENT' | 'SERVICE';
  actorUid: string;
  actorName: string;
  data: Record<string, unknown>;
}) {
  if (!payload.actorUid || !payload.actorName) {
    throw new Error('Administrator identity is required');
  }
  const data = payload.data;
  const timestamp = now();
  let resourceId = 'NEW';

  const uniqueSuffix = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()
    : Date.now().toString(36).toUpperCase();
  if (payload.configType === 'RULE') {
    resourceId = String(data.ruleCode || `RULE-CUSTOM-${uniqueSuffix}`);
    addRecord('responsibilityRules', {
      ruleCode: resourceId,
      category: data.category || 'Drainage',
      assetType: data.assetType || 'Drain',
      wardScope: data.wardScope || 'ALL',
      primaryDepartmentId: data.primaryDepartmentId || 'DEPT-DRAIN',
      secondaryDepartments: data.secondaryDepartmentIds || [],
      confidenceThreshold: Number(data.confidenceThreshold) || 0.75,
      requiresHumanReviewIfLow: true,
      descriptionBn: data.descriptionBn || '',
      isActive: true,
    });
  } else if (payload.configType === 'DOCUMENT') {
    resourceId = String(data.docId || `DOC-GOV-${uniqueSuffix}`);
    const keywords = Array.isArray(data.keywords)
      ? data.keywords
      : String(data.keywords || 'সেবা, নিয়ম').split(',').map((keyword) => keyword.trim());
    addRecord('governmentDocuments', {
      docId: resourceId,
      titleBn: data.titleBn || '',
      sourceAgencyBn: data.sourceAgencyBn || 'ঢাকা উত্তর সিটি কর্পোরেশন (অনুমোদিত নথি)',
      sourceUrl: data.sourceUrl || 'https://bangladesh.gov.bd/',
      category: data.category || 'Drainage',
      contentBn: data.contentBn || '',
      keywords,
      jurisdictionBn: data.jurisdictionBn || 'ঢাকা উত্তর সিটি কর্পোরেশন (পাইলট অঞ্চল)',
      version: data.version || 'v1.0',
      effectiveDate: data.effectiveDate || '২০২৬-১১-০১',
      reviewDate: '২০২৭-০৬-৩০',
      lastVerifiedDate: '২০২৬-১১-০৪',
      isStale: false,
      approvalStatus: 'Approved',
    });
  } else {
    resourceId = String(data.serviceId || `SVC-CUSTOM-${uniqueSuffix}`);
    addRecord('services', {
      serviceId: resourceId,
      titleBn: data.titleBn || '',
      titleEn: data.titleEn || '',
      category: data.category || 'General',
      departmentId: data.departmentId || 'DEPT-COORD',
      descriptionBn: data.descriptionBn || '',
      eligibilityBn: data.eligibilityBn || '',
      requiredDocumentsBn: data.requiredDocumentsBn || [],
      feeBn: data.feeBn || 'বিনামূল্যে',
      slaBn: data.slaBn || '',
      officialUrl: data.officialUrl || 'https://bangladesh.gov.bd/',
      jurisdictionBn: data.jurisdictionBn || 'ঢাকা উত্তর সিটি কর্পোরেশন (পাইলট অঞ্চল)',
      effectiveDate: data.effectiveDate || '২০২৬-১১-০১',
      lastVerifiedDate: data.lastVerifiedDate || '২০২৬-১১-০৪',
      integrationLevel: data.integrationLevel || 'Level 1: Discover',
      isSynthetic: true,
    });
  }

  addAuditLog({
    actorUid: payload.actorUid,
    actorName: payload.actorName,
    actorRole: 'admin',
    action: `CREATE_${payload.configType}`,
    resourceType: payload.configType,
    resourceId,
    detailsBn: `অ্যাডমিন প্যানেল থেকে নতুন ${payload.configType} কনফিগারেশন যুক্ত করা হয়েছে।`,
    ipHash: 'sha256:admin-panel',
    tamperDigest: `digest:${timestamp.getTime().toString(36)}`,
  });
  return { success: true };
}

export async function deleteAdminConfigItem(payload: {
  configType: 'RULE' | 'DOCUMENT' | 'SERVICE';
  recordId: string;
  actorUid: string;
  actorName: string;
}) {
  if (!payload.actorUid || !payload.actorName || !payload.recordId) {
    throw new Error('Administrator identity and configuration ID are required');
  }

  const configByType = {
    RULE: { collection: 'responsibilityRules', field: 'ruleCode' },
    DOCUMENT: { collection: 'governmentDocuments', field: 'docId' },
    SERVICE: { collection: 'services', field: 'serviceId' },
  } as const;
  const config = configByType[payload.configType];
  const rows = collection(config.collection);
  const index = rows.findIndex((record) => text(record, config.field) === payload.recordId);
  if (index < 0) throw new Error(`${payload.configType} configuration ${payload.recordId} not found`);
  rows.splice(index, 1);

  addAuditLog({
    actorUid: payload.actorUid,
    actorName: payload.actorName,
    actorRole: 'admin',
    action: `DELETE_${payload.configType}`,
    resourceType: payload.configType,
    resourceId: payload.recordId,
    detailsBn: `অ্যাডমিন প্যানেল থেকে ${payload.configType} কনফিগারেশন মুছে ফেলা হয়েছে।`,
    ipHash: 'sha256:admin-panel',
    tamperDigest: `digest:${Date.now().toString(36)}`,
  });
  return { success: true };
}

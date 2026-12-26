export type ActiveRole =
  | 'citizen'
  | 'ward_desk'
  | 'officer'
  | 'supervisor'
  | 'admin'
  | 'researcher'
  | 'auditor';

export type WorkspaceTab =
  | 'home'
  | 'intake'
  | 'track'
  | 'services'
  | 'my_cases'
  | 'about_help'
  | 'officer'
  | 'supervisor'
  | 'admin'
  | 'research';

export type CaseStatus =
  | 'Submitted'
  | 'Information needed'
  | 'Under review'
  | 'Assigned'
  | 'In progress'
  | 'Blocked'
  | 'Resolution submitted'
  | 'Resolved'
  | 'Reopened'
  | 'Closed';

export type TaskStatus =
  | 'Assigned'
  | 'In progress'
  | 'Blocked'
  | 'Resolution submitted'
  | 'Verified'
  | 'Reopened'
  | 'Completed'
  | 'Pending';

export type ComplaintCategory =
  | 'Waste'
  | 'Drainage'
  | 'Streetlight'
  | 'Road'
  | 'Multi'
  | 'Other'
  | 'Uncertain';

export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Emergency';

export interface BaseRecord {
  id: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface CityCorporationRecord extends BaseRecord {
  code: string;
  nameBn: string;
  nameEn: string;
  isPilot: boolean;
}

export interface RoleRecord extends BaseRecord {
  code: ActiveRole | string;
  nameBn: string;
  nameEn: string;
  allowedActions: string;
  restrictedActions: string;
}

export interface UserRecord extends BaseRecord {
  uid: string;
  email: string;
  name: string;
  nameBn: string;
  phone?: string;
  contactPreference?: string;
  role: ActiveRole | string;
  departmentId?: string;
  wardId?: string;
  mfaEnabled?: boolean;
  isActive?: boolean;
  isSynthetic?: boolean;
}

export interface GeoPolygon {
  type: string;
  coordinates: number[][][];
}

export interface WardRecord extends BaseRecord {
  wardId: string;
  cityCorpCode: string;
  wardNumber: number;
  nameBn: string;
  nameEn: string;
  zoneName: string;
  centerLat: number;
  centerLng: number;
  polygonGeoJson?: GeoPolygon;
  councillorOffice: string;
  deskContact: string;
  effectiveDate: string;
}

export interface DepartmentRecord extends BaseRecord {
  deptId: string;
  nameBn: string;
  nameEn: string;
  serviceArea: string;
  operatingHours: string;
  escalationContact: string;
  responsibleCategories: string[];
  defaultSlaHours: number;
}

export interface AssetRecord extends BaseRecord {
  assetId: string;
  assetType: string;
  nameBn: string;
  wardId: string;
  landmark: string;
  latitude: number;
  longitude: number;
  ownerDepartmentId: string;
  maintenanceDepartmentId: string;
  status: string;
}

export interface SubTaskTemplateItem {
  order?: number;
  deptId: string;
  titleBn: string;
  slaHours: number;
}

export interface ResponsibilityRuleRecord extends BaseRecord {
  ruleCode: string;
  category: string;
  assetType?: string | null;
  wardScope?: string | null;
  primaryDepartmentId: string;
  secondaryDepartments: string[];
  defaultSubTasksTemplate?: SubTaskTemplateItem[];
  confidenceThreshold: number;
  requiresHumanReviewIfLow?: boolean;
  descriptionBn: string;
  isActive?: boolean;
}

export interface SlaRuleRecord extends BaseRecord {
  departmentId: string;
  category: string;
  severity: string;
  slaHours: number;
  warningThresholdHours: number;
  escalationThresholdHours: number;
}

export interface ServiceRecord extends BaseRecord {
  serviceId: string;
  titleBn: string;
  titleEn: string;
  category: string;
  departmentId: string;
  descriptionBn: string;
  eligibilityBn: string;
  requiredDocumentsBn: string[];
  feeBn: string;
  slaBn: string;
  officialUrl: string;
  jurisdictionBn: string;
  effectiveDate: string;
  lastVerifiedDate: string;
  integrationLevel: string;
  isSynthetic?: boolean;
}

export interface GovernmentDocumentRecord extends BaseRecord {
  docId: string;
  titleBn: string;
  sourceAgencyBn: string;
  sourceUrl: string;
  category: string;
  contentBn: string;
  keywords: string[];
  jurisdictionBn: string;
  version: string;
  effectiveDate: string;
  reviewDate: string;
  lastVerifiedDate: string;
  isStale: boolean;
  approvalStatus?: string;
}

export interface ExtractedEntities {
  ward?: string | null;
  wardClue?: string | null;
  roadClue?: string | null;
  landmark?: string | null;
  landmarkClue?: string | null;
  assetType?: string | null;
  assetTypeClue?: string | null;
  duration?: string | null;
  durationClue?: string | null;
  severity?: string | null;
  severityClue?: string | null;
  serviceKeywords?: string[];
}

export interface CaseRecord extends BaseRecord {
  caseNumber: string;
  title: string;
  originalDescription: string;
  normalizedDescription: string;
  category: ComplaintCategory | string;
  severity: SeverityLevel | string;
  status: CaseStatus | string;
  citizenUid: string;
  citizenName: string;
  citizenPhone: string;
  contactPreference?: string;
  submittedVia: string;
  wardId: string;
  roadName?: string;
  landmark: string;
  assetId?: string | null;
  latitude: number;
  longitude: number;
  locationConfirmed?: boolean;
  consentGiven?: boolean;
  voiceTranscript?: string | null;
  imageUrl?: string | null;
  linkedParentCaseNumber?: string | null;
  aiPredictedCategory?: string;
  aiConfidence?: number;
  aiExtractedEntities?: ExtractedEntities | Record<string, unknown>;
  aiRecommendedDeptId?: string;
  aiRoutingReason?: string;
  aiRuleReference?: string;
  requiresHumanReview?: boolean;
  humanReviewReason?: string | null;
  primaryDepartmentId: string;
  isMultiDepartment: boolean;
  routingApprovedBy?: string;
  routingOverrideReason?: string | null;
  slaHours: number;
  dueAt?: Date | string;
  isOverdue?: boolean;
  isEscalated?: boolean;
  reopenCount?: number;
  citizenSatisfied?: boolean;
  closureApprovedBy?: string;
  closureReason?: string;
  isSynthetic?: boolean;
}

export interface CaseTaskRecord extends BaseRecord {
  taskNumber: string;
  caseNumber: string;
  departmentId: string;
  assignedOfficerUid?: string;
  assignedOfficerName: string;
  titleBn: string;
  descriptionBn: string;
  sequenceOrder: number;
  predecessorTaskNumber: string | null;
  priority: string;
  status: TaskStatus | string;
  blockerReason?: string | null;
  slaHours: number;
  dueAt?: Date | string;
  completedAt?: Date | string | null;
}

export interface CaseEventRecord extends BaseRecord {
  caseNumber: string;
  taskNumber?: string | null;
  actorUid: string;
  actorName: string;
  actorRole: string;
  previousState: string;
  newState: string;
  eventType: string;
  reasonBn: string;
  evidenceReference?: string | null;
  tamperHash: string;
}

export interface EvidenceRecord extends BaseRecord {
  evidenceCode: string;
  caseNumber: string;
  taskNumber: string;
  uploadedByUid: string;
  uploadedByName: string;
  departmentId: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  officerCommentBn: string;
  workCompletionReportBn: string;
  capturedLat: number;
  capturedLng: number;
  locationVerified: boolean;
  timestampVerified: boolean;
  completenessScore: number;
  verificationStatus: 'Pending' | 'Verified' | 'Rejected' | string;
  verifiedByName?: string;
  verificationCommentBn?: string;
  citizenObjectionBn?: string;
}

export interface RoutingReviewRecord extends BaseRecord {
  caseNumber: string;
  aiCategory: string;
  aiRecommendedDeptId: string;
  aiConfidence: number;
  ruleReference: string;
  routingReasonBn: string;
  reviewDecision: 'Pending' | 'Approved' | 'Overridden' | string;
  finalDeptId: string;
  overrideReasonBn?: string | null;
  reviewedByUid?: string;
  reviewedByName?: string;
}

export interface DuplicateCandidateRecord extends BaseRecord {
  primaryCaseNumber: string;
  candidateCaseNumber: string;
  similarityScore: number;
  distanceMeters: number;
  timeDeltaHours: number;
  matchExplanationBn: string;
  reviewStatus:
    | 'Candidate'
    | 'ConfirmedSameIncident'
    | 'ConfirmedDifferent'
    | 'Unmerged'
    | string;
  reviewedByName?: string;
  reviewNoteBn?: string;
}

export interface FeedbackAppealRecord extends BaseRecord {
  caseNumber: string;
  citizenUid: string;
  citizenName: string;
  requestType: 'Feedback' | 'ReopenRequest' | 'RoutingObjection' | 'InfoCorrection' | string;
  isResolvedSatisfaction: boolean;
  reasonBn: string;
  status: string;
  supervisorResponseBn?: string | null;
  reviewedByName?: string;
}

export interface NotificationRecord extends BaseRecord {
  recipientRole: string;
  recipientUid?: string;
  caseNumber?: string;
  titleBn: string;
  messageBn: string;
  channel: string;
  isRead?: boolean;
}

export interface AuditLogRecord extends BaseRecord {
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  detailsBn: string;
  ipHash: string;
  tamperDigest: string;
}

export interface IntegrationLogRecord extends BaseRecord {
  adapterName: string;
  integrationLevel: string;
  status: string;
  retryQueueCount: number;
  idempotencyEnabled: boolean;
  notesBn: string;
}

export interface ResearchEvaluationRecord extends BaseRecord {
  experimentCode: string;
  researchQuestion: string;
  titleBn: string;
  baselineMethodBn: string;
  proposedMethodBn: string;
  sampleSize: number;
  metricsJson: Record<string, string | number | boolean>;
}

export interface OfficerProfile {
  deptId: string;
  nameBn: string;
  designationBn: string;
  phone: string;
  deptBn: string;
  roomBn: string;
  slaText?: string;
}

export interface PlatformSnapshot {
  users: UserRecord[];
  roles: RoleRecord[];
  wards: WardRecord[];
  departments: DepartmentRecord[];
  assets: AssetRecord[];
  responsibilityRules: ResponsibilityRuleRecord[];
  slaRules: SlaRuleRecord[];
  services: ServiceRecord[];
  governmentDocuments: GovernmentDocumentRecord[];
  cases: CaseRecord[];
  caseTasks: CaseTaskRecord[];
  caseEvents: CaseEventRecord[];
  evidence: EvidenceRecord[];
  routingReviews: RoutingReviewRecord[];
  duplicateCandidates: DuplicateCandidateRecord[];
  feedbackAppeals: FeedbackAppealRecord[];
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  integrationLogs: IntegrationLogRecord[];
  researchEvaluations: ResearchEvaluationRecord[];
  lastSyncedAt: string;
  imageVersions?: Record<string, string>;
}

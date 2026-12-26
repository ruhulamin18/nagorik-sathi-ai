import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getPlatformSnapshot,
  createNewComplaintCase,
  updateSubTaskAndEvidence,
  executeSupervisorAction,
  submitCitizenFeedbackOrReopen,
  createAdminConfigItem,
  deleteAdminConfigItem,
} from '@/db/repository';
import { runTenStepComplaintPipeline } from '@/lib/ai-pipeline';
import { getPublicImagesManifest } from '@/lib/image-manifest';
import { getSessionFromRequest } from '@/lib/auth-server';
import type { ActiveRole, PlatformSnapshot } from '@/types/platform';

const createCasePayloadSchema = z.object({
  title: z.string().min(1, 'অভিযোগের শিরোনাম আবশ্যক।'),
  originalDescription: z.string().min(1, 'অভিযোগের বিবরণ আবশ্যক।'),
  category: z.string().optional(),
  severity: z.string().optional(),
  citizenUid: z.string().optional(),
  citizenName: z.string().optional(),
  citizenPhone: z.string().optional(),
  contactPreference: z.string().optional(),
  submittedVia: z.string().optional(),
  wardId: z.string().optional(),
  roadName: z.string().optional(),
  landmark: z.string().optional(),
  assetId: z.string().optional(),
  latitude: z.union([z.number(), z.string()]).optional(),
  longitude: z.union([z.number(), z.string()]).optional(),
  voiceTranscript: z.string().optional(),
  imageUrl: z.string().optional(),
  linkedParentCaseNumber: z.string().optional(),
});

const updateSubtaskPayloadSchema = z.object({
  taskNumber: z.string().min(1),
  caseNumber: z.string().min(1),
  newStatus: z.string().min(1),
  actorUid: z.string().min(1).optional(),
  actorName: z.string().min(1).optional(),
  actorRole: z.string().min(1).optional(),
  departmentId: z.string().min(1),
  commentBn: z.string().min(1),
  blockerReason: z.string().optional(),
  withEvidence: z.boolean().optional(),
  beforeImageLabel: z.string().optional(),
  afterImageLabel: z.string().optional(),
  workReportBn: z.string().optional(),
});

const supervisorActionPayloadSchema = z.object({
  actionType: z.enum([
    'APPROVE_ROUTING',
    'OVERRIDE_ROUTING',
    'VERIFY_EVIDENCE',
    'APPROVE_CLOSURE',
    'APPROVE_REOPEN',
    'ESCALATE_CASE',
    'REVIEW_DUPLICATE',
  ]),
  caseNumber: z.string().min(1),
  actorUid: z.string().min(1).optional(),
  actorName: z.string().min(1).optional(),
  reasonBn: z.string().min(1, 'সিদ্ধান্তের কারণ আবশ্যক।'),
  newDepartmentId: z.string().optional(),
  evidenceCode: z.string().optional(),
  duplicateId: z.number().optional(),
  duplicateDecision: z
    .enum(['ConfirmedSameIncident', 'ConfirmedDifferent', 'Unmerged'])
    .optional(),
});

const citizenFeedbackPayloadSchema = z.object({
  caseNumber: z.string().min(1),
  citizenUid: z.string().optional(),
  citizenName: z.string().optional(),
  requestType: z.enum([
    'Feedback',
    'ReopenRequest',
    'RoutingObjection',
    'InfoCorrection',
  ]),
  isResolvedSatisfaction: z.boolean(),
  reasonBn: z.string().min(1, 'মতামত বা আপত্তির কারণ আবশ্যক।'),
});

const adminConfigPayloadSchema = z.object({
  configType: z.enum(['RULE', 'DOCUMENT', 'SERVICE']),
  actorUid: z.string().min(1).optional(),
  actorName: z.string().min(1).optional(),
  data: z.record(z.string(), z.unknown()),
});

const deleteConfigPayloadSchema = z.object({
  configType: z.enum(['RULE', 'DOCUMENT', 'SERVICE']),
  recordId: z.string().min(1),
  actorUid: z.string().min(1).optional(),
  actorName: z.string().min(1).optional(),
});

const platformPostSchema = z.object({
  action: z.enum([
    'CREATE_CASE',
    'UPDATE_SUBTASK',
    'SUPERVISOR_ACTION',
    'CITIZEN_FEEDBACK',
    'ADMIN_CONFIG',
    'DELETE_CONFIG',
  ]),
  payload: z.record(z.string(), z.unknown()),
});

function requireRoles(req: NextRequest, allowedRoles: ActiveRole[]) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'অননুমোদিত অনুরোধ। অনুগ্রহ করে প্রথমে লগইন করুন।' },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'এই কাজটি করার জন্য আপনার প্রয়োজনীয় অনুমতি নেই।' },
        { status: 403 }
      ),
    };
  }
  return { session, errorResponse: null };
}

function scopeSnapshotToCitizen(snapshot: PlatformSnapshot, uid: string): PlatformSnapshot {
  const ownCases = snapshot.cases.filter((item) => item.citizenUid === uid);
  const ownCaseNumbers = new Set(ownCases.map((item) => item.caseNumber));
  const ownUsers = snapshot.users.filter((item) => item.uid === uid).map((user) => {
    const safe = { ...user } as typeof user & { passwordHash?: unknown };
    delete safe.passwordHash;
    return safe;
  });
  return {
    ...snapshot,
    users: ownUsers,
    cases: ownCases,
    caseTasks: snapshot.caseTasks.filter((item) => ownCaseNumbers.has(item.caseNumber)),
    caseEvents: snapshot.caseEvents.filter((item) => ownCaseNumbers.has(item.caseNumber)),
    evidence: snapshot.evidence.filter((item) => ownCaseNumbers.has(item.caseNumber)),
    routingReviews: snapshot.routingReviews.filter((item) => ownCaseNumbers.has(item.caseNumber)),
    duplicateCandidates: snapshot.duplicateCandidates.filter((item) => ownCaseNumbers.has(item.primaryCaseNumber)),
    feedbackAppeals: snapshot.feedbackAppeals.filter((item) => item.citizenUid === uid && ownCaseNumbers.has(item.caseNumber)),
    notifications: snapshot.notifications.filter((item) => item.recipientRole === 'citizen' && item.recipientUid === uid && Boolean(item.caseNumber && ownCaseNumbers.has(item.caseNumber))),
    auditLogs: [],
    integrationLogs: [],
    researchEvaluations: [],
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    const snapshot = await getPlatformSnapshot();
    if (session?.role === 'citizen') {
      return NextResponse.json({
        ...scopeSnapshotToCitizen(snapshot, session.uid || ''),
        imageVersions: getPublicImagesManifest(),
      });
    }
    const isStaff =
      session !== null &&
      ['ward_desk', 'officer', 'supervisor', 'admin', 'researcher', 'auditor'].includes(
        session.role
      );

    // Defensively ensure no passwordHash or other citizens' private contact details leak
    const sanitizedUsers = snapshot.users.map((user) => {
      const safe = { ...user } as typeof user & { passwordHash?: unknown };
      delete safe.passwordHash;
      const isSelf =
        session !== null &&
        (session.email.toLowerCase() === String(safe.email || '').toLowerCase() ||
          (session.uid && session.uid === safe.uid));
      if (!isStaff && !isSelf && safe.role === 'citizen') {
        return {
          ...safe,
          email: '',
          phone: undefined,
        };
      }
      return safe;
    });

    const imageVersions = getPublicImagesManifest();
    return NextResponse.json({
      ...snapshot,
      users: sanitizedUsers,
      cases: isStaff
        ? snapshot.cases
        : snapshot.cases.map((item) => ({ ...item, citizenPhone: '' })),
      notifications: isStaff ? snapshot.notifications : [],
      imageVersions,
    });
  } catch (error: unknown) {
    console.error('GET /api/platform error:', error);
    const message =
      error instanceof Error ? error.message : 'ডেমো তথ্য লোড করতে সমস্যা হয়েছে।';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json().catch(() => null);
    const envelopeParsed = platformPostSchema.safeParse(rawBody);
    if (!envelopeParsed.success) {
      return NextResponse.json(
        {
          error: 'অবৈধ অনুরোধ ফরম্যাট (সঠিক action ও payload আবশ্যক)।',
          details: envelopeParsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { action, payload } = envelopeParsed.data;

    if (action === 'CREATE_CASE') {
      const session = getSessionFromRequest(req);
      if (session && session.role !== 'citizen' && session.role !== 'ward_desk') {
        return NextResponse.json({ error: 'এই কাজটি করার অনুমতি নেই।' }, { status: 403 });
      }
      const parsed = createCasePayloadSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: 'অভিযোগের তথ্য সঠিক নয়।',
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const data = parsed.data;
      const landmarkValue = data.landmark || data.roadName || '';
      const snapshotBefore = await getPlatformSnapshot();
      const pipelineResult = await runTenStepComplaintPipeline(
        {
          text: data.originalDescription,
          voiceTranscript: data.voiceTranscript,
          wardId: data.wardId,
          landmark: landmarkValue,
          assetId: data.assetId,
          latitude:
            data.latitude !== undefined ? Number(data.latitude) : undefined,
          longitude:
            data.longitude !== undefined ? Number(data.longitude) : undefined,
          consentGiven: true,
        },
        snapshotBefore.cases,
        snapshotBefore.responsibilityRules,
        snapshotBefore.departments
      );

      const createdCase = await createNewComplaintCase({
        title: data.title,
        originalDescription: data.originalDescription,
        normalizedDescription: pipelineResult.step2Normalization.normalizedText,
        category: data.category || pipelineResult.step3Classification.category,
        severity: data.severity || pipelineResult.step4Entities.severityClue,
        citizenUid: session?.role === 'citizen' ? session.uid || '' : data.citizenUid || 'demo-citizen-01',
        citizenName: session?.role === 'citizen' ? session.nameBn : data.citizenName || 'আব্দুর রহিম',
        citizenPhone: session?.role === 'citizen'
          ? snapshotBefore.users.find((user) => user.uid === session.uid)?.phone || session.phone || ''
          : data.citizenPhone || '01711-000101',
        contactPreference: data.contactPreference || 'Web + SMS',
        submittedVia: data.submittedVia || 'Web Portal',
        wardId: data.wardId || 'WARD-03',
        roadName: data.roadName || landmarkValue,
        landmark: landmarkValue,
        assetId:
          data.assetId ||
          pipelineResult.step5Geospatial.resolvedAssetId ||
          undefined,
        latitude: Number(data.latitude) || 23.7955,
        longitude: Number(data.longitude) || 90.3735,
        voiceTranscript: data.voiceTranscript,
        imageUrl: data.imageUrl,
        linkedParentCaseNumber: data.linkedParentCaseNumber,
        aiConfidence: pipelineResult.step3Classification.confidence,
        aiExtractedEntities: pipelineResult.step4Entities,
        aiRecommendedDeptId:
          pipelineResult.step6Responsibility.primaryDepartmentId,
        aiRoutingReason: pipelineResult.step6Responsibility.routingReasonBn,
        aiRuleReference: pipelineResult.step6Responsibility.ruleReference,
        requiresHumanReview:
          pipelineResult.step9Escalation.requiresHumanReview,
        humanReviewReason:
          pipelineResult.step9Escalation.escalationReasonsBn.join(' | '),
        secondaryDepartments:
          pipelineResult.step6Responsibility.secondaryDepartments,
        duplicateCandidatesFound: pipelineResult.step7Duplicates,
      });

      const snapshot = await getPlatformSnapshot();
      const responseSnapshot = session?.role === 'citizen'
        ? scopeSnapshotToCitizen(snapshot, session.uid || '')
        : snapshot;
      return NextResponse.json({ createdCase, pipelineResult, snapshot: responseSnapshot });
    }

    if (action === 'UPDATE_SUBTASK') {
      const auth = requireRoles(req, ['officer', 'supervisor', 'admin']);
      if (auth.errorResponse || !auth.session) return auth.errorResponse!;

      const parsed = updateSubtaskPayloadSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: 'সাব-টাস্ক আপডেটের তথ্য সঠিক নয়।',
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const data = parsed.data;
      const result = await updateSubTaskAndEvidence({
        ...data,
        actorUid: data.actorUid || auth.session.email,
        actorName: data.actorName || auth.session.nameBn,
        actorRole: auth.session.role,
      });
      const snapshot = await getPlatformSnapshot();
      return NextResponse.json({ result, snapshot });
    }

    if (action === 'SUPERVISOR_ACTION') {
      const auth = requireRoles(req, ['supervisor', 'admin']);
      if (auth.errorResponse || !auth.session) return auth.errorResponse!;

      const parsed = supervisorActionPayloadSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: 'সুপারভাইজার অ্যাকশনের তথ্য সঠিক নয়।',
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const data = parsed.data;
      const result = await executeSupervisorAction({
        ...data,
        actorUid: data.actorUid || auth.session.email,
        actorName: data.actorName || auth.session.nameBn,
      });
      const snapshot = await getPlatformSnapshot();
      return NextResponse.json({ result, snapshot });
    }

    if (action === 'CITIZEN_FEEDBACK') {
      const auth = requireRoles(req, ['citizen']);
      if (auth.errorResponse || !auth.session) return auth.errorResponse!;
      const parsed = citizenFeedbackPayloadSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: 'নাগরিক মতামতের তথ্য সঠিক নয়।',
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const data = parsed.data;
      const owned = (await getPlatformSnapshot()).cases.some(
        (item) => item.caseNumber === data.caseNumber && item.citizenUid === auth.session?.uid
      );
      if (!owned) return NextResponse.json({ error: 'এই অভিযোগটি আপনার অ্যাকাউন্টের নয়।' }, { status: 403 });
      const result = await submitCitizenFeedbackOrReopen({
        ...data,
        citizenUid: auth.session.uid || '',
        citizenName: auth.session.nameBn,
      });
      const snapshot = await getPlatformSnapshot();
      return NextResponse.json({ result, snapshot: scopeSnapshotToCitizen(snapshot, auth.session.uid || '') });
    }

    if (action === 'ADMIN_CONFIG') {
      const auth = requireRoles(req, ['admin']);
      if (auth.errorResponse || !auth.session) return auth.errorResponse!;

      const parsed = adminConfigPayloadSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: 'অ্যাডমিন কনফিগারেশনের তথ্য সঠিক নয়।',
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const data = parsed.data;
      const result = await createAdminConfigItem({
        ...data,
        actorUid: data.actorUid || auth.session.email,
        actorName: data.actorName || auth.session.nameBn,
      });
      const snapshot = await getPlatformSnapshot();
      return NextResponse.json({ result, snapshot });
    }

    if (action === 'DELETE_CONFIG') {
      const auth = requireRoles(req, ['admin']);
      if (auth.errorResponse || !auth.session) return auth.errorResponse!;

      const parsed = deleteConfigPayloadSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: 'কনফিগারেশন মুছে ফেলার তথ্য সঠিক নয়।',
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      const data = parsed.data;
      const result = await deleteAdminConfigItem({
        ...data,
        actorUid: data.actorUid || auth.session.email,
        actorName: data.actorName || auth.session.nameBn,
      });
      const snapshot = await getPlatformSnapshot();
      return NextResponse.json({ result, snapshot });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error: unknown) {
    console.error('POST /api/platform error:', error);
    const message =
      error instanceof Error
        ? error.message
        : 'অপারেশনটি সম্পন্ন করতে সমস্যা হয়েছে।';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

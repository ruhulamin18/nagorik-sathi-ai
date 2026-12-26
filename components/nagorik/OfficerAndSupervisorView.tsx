'use client';

import React from 'react';
import type { PlatformSnapshot, ActiveRole } from './types';
import OfficerDashboardView from '@/components/officer/OfficerDashboardView';
import SupervisorDashboardView from '@/components/supervisor/SupervisorDashboardView';

interface OfficerAndSupervisorViewProps {
  mode: 'officer' | 'supervisor';
  snapshot: PlatformSnapshot;
  activeRole: ActiveRole;
  onRoleChange?: (role: ActiveRole) => void;
  onSnapshotUpdated: (snapshot: PlatformSnapshot) => void;
  onOpenCaseTracker: (caseNumber: string) => void;
}

export default function OfficerAndSupervisorView({
  mode,
  ...props
}: OfficerAndSupervisorViewProps) {
  if (mode === 'officer') {
    return <OfficerDashboardView {...props} />;
  }
  return <SupervisorDashboardView {...props} />;
}

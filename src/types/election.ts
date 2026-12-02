import type { ElectionStatusCode, ResultCalculationOutput } from '../lib/election-logic';

export interface ElectionData {
  id: number;
  title: string;
  period: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  manualStatus: 'auto' | 'open' | 'closed';
  isActive: boolean;
  ruleType: 'majority_gt_50' | 'majority_gte_50_plus_1' | 'custom_threshold';
  approvalThresholdPercent: number;
  minQuorumPercent: number;
  ruleDescription: string;
  statusCode: ElectionStatusCode;
  statusLabel: string;
}

export interface ProgramItem {
  title: string;
  description: string;
}

export interface CandidateData {
  id: number;
  electionId: number;
  ballotNumber: string;
  presidentName: string;
  presidentNim: string;
  presidentFaculty: string;
  presidentBio: string;
  vicePresidentName: string;
  vicePresidentNim: string;
  vicePresidentFaculty: string;
  vicePresidentBio: string;
  photoUrl: string;
  vision: string;
  mission: string[];
  programs: ProgramItem[];
}

export interface PublicElectionPayload {
  election: ElectionData;
  candidate: CandidateData | null;
  summary: {
    totalRegistered: number;
    totalVoted: number;
    participationPercent: number;
    resultsVisible: boolean;
    publicResults: ResultCalculationOutput | null;
  };
}

export interface VoterProfile {
  id?: number;
  nim: string;
  name: string;
  faculty: string;
  studyProgram: string;
  cohort: string;
  email?: string | null;
  hasVoted?: boolean;
  votedAt?: string | null;
  isEligible?: boolean;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'super_admin' | 'panitia';
  isActive?: boolean;
  createdAt?: string;
}

export interface ActivityLogItem {
  id: number;
  actorUserId: number | null;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  details: string;
  ipAddress: string | null;
  createdAt: string;
}

export interface AdminDashboardPayload {
  election: ElectionData;
  candidate: CandidateData | null;
  results: ResultCalculationOutput;
  facultyTurnout: Array<{ faculty: string; total: number; voted: number }>;
  hourlyTurnout: Array<{ hour: string; total: number }>;
  recentLogs: ActivityLogItem[];
}

export type ElectionStatusCode = 'BELUM_DIBUKA' | 'SEDANG_BERLANGSUNG' | 'TELAH_DITUTUP';

export type RuleType = 'majority_gt_50' | 'majority_gte_50_plus_1' | 'custom_threshold';

export interface ElectionScheduleInput {
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endDate: string; // YYYY-MM-DD
  endTime: string; // HH:mm
  manualStatus: string; // 'auto' | 'open' | 'closed'
  isActive: boolean;
}

export interface ElectionRuleInput {
  ruleType: string;
  approvalThresholdPercent: number;
  minQuorumPercent: number;
  ruleDescription: string;
}

export interface ResultCalculationInput {
  totalRegistered: number;
  totalVoted: number;
  agreeVotes: number;
  disagreeVotes: number;
  election: ElectionRuleInput;
}

export interface ResultCalculationOutput {
  totalRegistered: number;
  totalVoted: number;
  notVoted: number;
  agreeVotes: number;
  disagreeVotes: number;
  totalValidVotes: number;
  agreePercent: number;
  disagreePercent: number;
  participationPercent: number;
  quorumMet: boolean;
  outcome: 'DITERIMA' | 'DITOLAK' | 'QUORUM_BELUM_TERPENUHI' | 'BELUM_ADA_SUARA';
  outcomeLabel: string;
  outcomeExplanation: string;
}

export function parseLocalDateTime(dateStr: string, timeStr: string): Date {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : '2026-01-01';
  const safeTime = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '00:00';
  return new Date(`${safeDate}T${safeTime}:00`);
}

export function computeElectionStatus(
  election: ElectionScheduleInput,
  now: Date = new Date(),
): ElectionStatusCode {
  if (!election.isActive || election.manualStatus === 'closed') {
    return 'TELAH_DITUTUP';
  }
  if (election.manualStatus === 'open') {
    return 'SEDANG_BERLANGSUNG';
  }

  const start = parseLocalDateTime(election.startDate, election.startTime);
  const end = parseLocalDateTime(election.endDate, election.endTime);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'BELUM_DIBUKA';
  }

  if (now.getTime() < start.getTime()) {
    return 'BELUM_DIBUKA';
  }
  if (now.getTime() > end.getTime()) {
    return 'TELAH_DITUTUP';
  }
  return 'SEDANG_BERLANGSUNG';
}

export function formatStatusLabel(status: ElectionStatusCode): string {
  switch (status) {
    case 'BELUM_DIBUKA':
      return 'Belum Dibuka';
    case 'SEDANG_BERLANGSUNG':
      return 'Sedang Berlangsung';
    case 'TELAH_DITUTUP':
      return 'Telah Ditutup';
  }
}

export function roundPercent(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateReferendumResults(
  input: ResultCalculationInput,
): ResultCalculationOutput {
  const totalRegistered = Math.max(0, Math.floor(input.totalRegistered));
  const totalVoted = Math.max(0, Math.floor(input.totalVoted));
  const agreeVotes = Math.max(0, Math.floor(input.agreeVotes));
  const disagreeVotes = Math.max(0, Math.floor(input.disagreeVotes));

  const notVoted = Math.max(0, totalRegistered - totalVoted);
  const totalValidVotes = agreeVotes + disagreeVotes;

  const agreePercent =
    totalValidVotes > 0 ? roundPercent((agreeVotes / totalValidVotes) * 100) : 0;
  const disagreePercent =
    totalValidVotes > 0 ? roundPercent((disagreeVotes / totalValidVotes) * 100) : 0;
  const participationPercent =
    totalRegistered > 0 ? roundPercent((totalVoted / totalRegistered) * 100) : 0;

  const minQuorum = Math.max(0, Math.min(100, input.election.minQuorumPercent || 0));
  const quorumMet = participationPercent >= minQuorum;

  if (totalValidVotes === 0) {
    return {
      totalRegistered,
      totalVoted,
      notVoted,
      agreeVotes,
      disagreeVotes,
      totalValidVotes,
      agreePercent,
      disagreePercent,
      participationPercent,
      quorumMet,
      outcome: 'BELUM_ADA_SUARA',
      outcomeLabel: 'Belum Ada Suara Masuk',
      outcomeExplanation:
        'Belum terdapat suara sah yang masuk sehingga penetapan hasil belum dapat dilakukan.',
    };
  }

  if (!quorumMet) {
    return {
      totalRegistered,
      totalVoted,
      notVoted,
      agreeVotes,
      disagreeVotes,
      totalValidVotes,
      agreePercent,
      disagreePercent,
      participationPercent,
      quorumMet: false,
      outcome: 'QUORUM_BELUM_TERPENUHI',
      outcomeLabel: 'Kuorum Partisipasi Belum Terpenuhi',
      outcomeExplanation: `Partisipasi saat ini ${participationPercent}% dari syarat minimal kuorum panitia sebesar ${minQuorum}%.`,
    };
  }

  let accepted = false;
  const ruleType = input.election.ruleType;
  const threshold = Math.max(1, Math.min(100, input.election.approvalThresholdPercent || 50));

  if (ruleType === 'majority_gte_50_plus_1') {
    const requiredVotes = Math.floor(totalValidVotes / 2) + 1;
    accepted = agreeVotes >= requiredVotes;
  } else if (ruleType === 'custom_threshold') {
    accepted = agreePercent >= threshold;
  } else {
    // majority_gt_50: suara SETUJU harus lebih dari 50% (> 50%) dari total suara sah
    accepted = agreePercent > 50;
  }

  return {
    totalRegistered,
    totalVoted,
    notVoted,
    agreeVotes,
    disagreeVotes,
    totalValidVotes,
    agreePercent,
    disagreePercent,
    participationPercent,
    quorumMet: true,
    outcome: accepted ? 'DITERIMA' : 'DITOLAK',
    outcomeLabel: accepted
      ? 'Pasangan Calon Diterima (Disetujui)'
      : 'Pasangan Calon Ditolak (Tidak Disetujui)',
    outcomeExplanation: accepted
      ? `Suara SETUJU (${agreePercent}%) memenuhi ketentuan penetapan panitia (${input.election.ruleDescription}).`
      : `Suara SETUJU (${agreePercent}%) belum memenuhi ketentuan penetapan panitia (${input.election.ruleDescription}).`,
  };
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateReferendumResults,
  computeElectionStatus,
  sanitizeImageUrl,
} from './election-logic';

test('computeElectionStatus respects manual override and schedule window', () => {
  const base = {
    startDate: '2026-12-01',
    startTime: '08:00',
    endDate: '2026-12-05',
    endTime: '17:00',
    manualStatus: 'auto',
    isActive: true,
  };

  assert.equal(
    computeElectionStatus(base, new Date('2026-12-01T07:59:00')),
    'BELUM_DIBUKA',
  );
  assert.equal(
    computeElectionStatus(base, new Date('2026-12-02T12:00:00')),
    'SEDANG_BERLANGSUNG',
  );
  assert.equal(
    computeElectionStatus(base, new Date('2026-12-05T17:01:00')),
    'TELAH_DITUTUP',
  );
  assert.equal(
    computeElectionStatus({ ...base, manualStatus: 'open' }, new Date('2026-11-01T00:00:00')),
    'SEDANG_BERLANGSUNG',
  );
  assert.equal(
    computeElectionStatus({ ...base, manualStatus: 'closed' }, new Date('2026-12-02T12:00:00')),
    'TELAH_DITUTUP',
  );
  assert.equal(
    computeElectionStatus({ ...base, isActive: false }, new Date('2026-12-02T12:00:00')),
    'TELAH_DITUTUP',
  );
});

test('calculateReferendumResults computes exact percentages and majority_gt_50 rule', () => {
  const res = calculateReferendumResults({
    totalRegistered: 100,
    totalVoted: 80,
    agreeVotes: 55,
    disagreeVotes: 25,
    election: {
      ruleType: 'majority_gt_50',
      approvalThresholdPercent: 50,
      minQuorumPercent: 50,
      ruleDescription: 'Suara SETUJU > 50% dengan kuorum 50%',
    },
  });

  assert.equal(res.notVoted, 20);
  assert.equal(res.totalValidVotes, 80);
  assert.equal(res.agreePercent, 68.75);
  assert.equal(res.disagreePercent, 31.25);
  assert.equal(res.participationPercent, 80);
  assert.equal(res.quorumMet, true);
  assert.equal(res.outcome, 'DITERIMA');
});

test('calculateReferendumResults rejects 50-50 tie under majority_gt_50 and handles quorum', () => {
  const tie = calculateReferendumResults({
    totalRegistered: 100,
    totalVoted: 60,
    agreeVotes: 30,
    disagreeVotes: 30,
    election: {
      ruleType: 'majority_gt_50',
      approvalThresholdPercent: 50,
      minQuorumPercent: 50,
      ruleDescription: 'Suara SETUJU > 50%',
    },
  });
  assert.equal(tie.agreePercent, 50);
  assert.equal(tie.outcome, 'DITOLAK');

  const lowQuorum = calculateReferendumResults({
    totalRegistered: 100,
    totalVoted: 30,
    agreeVotes: 28,
    disagreeVotes: 2,
    election: {
      ruleType: 'majority_gt_50',
      approvalThresholdPercent: 50,
      minQuorumPercent: 50,
      ruleDescription: 'Minimal kuorum 50%',
    },
  });
  assert.equal(lowQuorum.quorumMet, false);
  assert.equal(lowQuorum.outcome, 'QUORUM_BELUM_TERPENUHI');
});

test('calculateReferendumResults supports custom threshold and 50%+1 rules', () => {
  const customPass = calculateReferendumResults({
    totalRegistered: 100,
    totalVoted: 100,
    agreeVotes: 60,
    disagreeVotes: 40,
    election: {
      ruleType: 'custom_threshold',
      approvalThresholdPercent: 60,
      minQuorumPercent: 0,
      ruleDescription: 'Minimal 60% suara SETUJU',
    },
  });
  assert.equal(customPass.outcome, 'DITERIMA');

  const halfPlusOne = calculateReferendumResults({
    totalRegistered: 10,
    totalVoted: 10,
    agreeVotes: 6,
    disagreeVotes: 4,
    election: {
      ruleType: 'majority_gte_50_plus_1',
      approvalThresholdPercent: 50,
      minQuorumPercent: 0,
      ruleDescription: '50% + 1 suara sah',
    },
  });
  assert.equal(halfPlusOne.outcome, 'DITERIMA');
});

test('sanitizeImageUrl blocks javascript: and allows safe paths', () => {
  assert.equal(sanitizeImageUrl('javascript:alert(1)'), '');
  assert.equal(
    sanitizeImageUrl('/src/assets/images/paslon.jpg'),
    '/src/assets/images/paslon.jpg',
  );
  assert.equal(
    sanitizeImageUrl('https://komputama.ac.id/logo.png'),
    'https://komputama.ac.id/logo.png',
  );
});

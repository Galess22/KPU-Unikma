import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// 1. users: data akun pengguna dan administrator
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('admin'), // 'super_admin' | 'panitia'
  passwordHash: text('password_hash'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. voters: data mahasiswa yang memiliki hak pilih
export const voters = pgTable('voters', {
  id: serial('id').primaryKey(),
  nim: text('nim').notNull().unique(),
  name: text('name').notNull(),
  faculty: text('faculty').notNull(),
  studyProgram: text('study_program').notNull(),
  cohort: text('cohort').notNull(),
  email: text('email'),
  verificationHash: text('verification_hash').notNull(),
  hasVoted: boolean('has_voted').notNull().default(false),
  votedAt: timestamp('voted_at'),
  isEligible: boolean('is_eligible').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. elections: data periode pemilihan dan pengaturan
export const elections = pgTable('elections', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  period: text('period').notNull(),
  description: text('description').notNull(),
  startDate: text('start_date').notNull(), // YYYY-MM-DD
  startTime: text('start_time').notNull(), // HH:mm
  endDate: text('end_date').notNull(), // YYYY-MM-DD
  endTime: text('end_time').notNull(), // HH:mm
  manualStatus: text('manual_status').notNull().default('auto'), // 'auto' | 'open' | 'closed'
  isActive: boolean('is_active').notNull().default(true),
  ruleType: text('rule_type').notNull().default('majority_gt_50'), // 'majority_gt_50' | 'majority_gte_50_plus_1' | 'custom_threshold'
  approvalThresholdPercent: integer('approval_threshold_percent').notNull().default(50),
  minQuorumPercent: integer('min_quorum_percent').notNull().default(0),
  ruleDescription: text('rule_description').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. candidates: data pasangan calon (hanya 1 paslon untuk pemilihan referendum)
export const candidates = pgTable('candidates', {
  id: serial('id').primaryKey(),
  electionId: integer('election_id')
    .references(() => elections.id, { onDelete: 'cascade' })
    .notNull(),
  ballotNumber: text('ballot_number').notNull().default('01'),
  presidentName: text('president_name').notNull(),
  presidentNim: text('president_nim').notNull(),
  presidentFaculty: text('president_faculty').notNull(),
  presidentBio: text('president_bio').notNull(),
  vicePresidentName: text('vice_president_name').notNull(),
  vicePresidentNim: text('vice_president_nim').notNull(),
  vicePresidentFaculty: text('vice_president_faculty').notNull(),
  vicePresidentBio: text('vice_president_bio').notNull(),
  photoUrl: text('photo_url').notNull(),
  vision: text('vision').notNull(),
  mission: text('mission').notNull(), // JSON string array
  programs: text('programs').notNull(), // JSON string array of { title, description }
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 5. voting_tokens: token sekali pakai untuk memastikan satu pemilih hanya dapat memberikan satu suara
export const votingTokens = pgTable('voting_tokens', {
  id: serial('id').primaryKey(),
  electionId: integer('election_id')
    .references(() => elections.id, { onDelete: 'cascade' })
    .notNull(),
  voterId: integer('voter_id')
    .references(() => voters.id, { onDelete: 'cascade' })
    .notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  isUsed: boolean('is_used').notNull().default(false),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
  usedAt: timestamp('used_at'),
});

// 6. ballots: data suara SETUJU atau TIDAK_SETUJU tanpa menyimpan identitas pemilih
export const ballots = pgTable('ballots', {
  id: serial('id').primaryKey(),
  electionId: integer('election_id')
    .references(() => elections.id, { onDelete: 'cascade' })
    .notNull(),
  choice: text('choice').notNull(), // 'SETUJU' | 'TIDAK_SETUJU'
  castAt: timestamp('cast_at').defaultNow().notNull(),
});

// 7. activity_logs: catatan aktivitas administrator
export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
  actorName: text('actor_name').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  details: text('details').notNull(),
  ipAddress: text('ip_address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const electionsRelations = relations(elections, ({ many }) => ({
  candidates: many(candidates),
  votingTokens: many(votingTokens),
  ballots: many(ballots),
}));

export const candidatesRelations = relations(candidates, ({ one }) => ({
  election: one(elections, {
    fields: [candidates.electionId],
    references: [elections.id],
  }),
}));

export const votersRelations = relations(voters, ({ many }) => ({
  votingTokens: many(votingTokens),
}));

export const votingTokensRelations = relations(votingTokens, ({ one }) => ({
  election: one(elections, {
    fields: [votingTokens.electionId],
    references: [elections.id],
  }),
  voter: one(voters, {
    fields: [votingTokens.voterId],
    references: [voters.id],
  }),
}));

export const ballotsRelations = relations(ballots, ({ one }) => ({
  election: one(elections, {
    fields: [ballots.electionId],
    references: [elections.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  actor: one(users, {
    fields: [activityLogs.actorUserId],
    references: [users.id],
  }),
}));

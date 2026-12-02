import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  activityLogs,
  ballots,
  candidates,
  elections,
  users,
  voters,
  votingTokens,
} from './src/db/schema.ts';
import {
  calculateReferendumResults,
  computeElectionStatus,
  formatStatusLabel,
  sanitizeImageUrl,
} from './src/lib/election-logic.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  generateRawToken,
  hashSecret,
  hashToken,
  type SessionPayload,
  signSessionToken,
  verifySecret,
  verifySessionToken,
} from './src/server/crypto.ts';
import { ensureSeedData } from './src/server/seed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));

// CSRF & Origin protection for mutating API routes
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let originMatchesHost = false;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      originMatchesHost = originHost === host;
    } catch {
      originMatchesHost = false;
    }
  }
  if (!hasCustomHeader && !originMatchesHost) {
    return res.status(403).json({ error: 'Permintaan ditolak oleh proteksi CSRF.' });
  }
  return next();
});

interface AuthReq extends Request {
  session?: SessionPayload;
}

async function requireVoter(req: AuthReq, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Sesi pemilih tidak ditemukan. Silakan login kembali.' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload || payload.role !== 'voter' || !payload.voterId) {
    return res.status(401).json({ error: 'Sesi pemilih tidak valid atau telah berakhir.' });
  }
  req.session = payload;
  return next();
}

async function requireAdmin(req: AuthReq, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Otorisasi administrator diperlukan.' });
  }
  const token = authHeader.slice('Bearer '.length).trim();

  // 1. Check signed server session token first
  const payload = verifySessionToken(token);
  if (payload && (payload.role === 'super_admin' || payload.role === 'panitia')) {
    req.session = payload;
    return next();
  }

  // 2. Otherwise verify Firebase ID Token
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    if (!email) {
      return res.status(403).json({ error: 'Akun Google tidak memiliki alamat email yang valid.' });
    }
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    let adminUser = existing[0];
    if (!adminUser) {
      const [{ value: userCount }] = await db.select({ value: count() }).from(users);
      // Allow first Google user to become super_admin automatically, or require pre-registration
      if (Number(userCount) === 0) {
        const [created] = await db
          .insert(users)
          .values({
            uid: decoded.uid,
            email,
            name: decoded.name || email.split('@')[0],
            role: 'super_admin',
            isActive: true,
          })
          .returning();
        adminUser = created;
      } else {
        return res.status(403).json({
          error: 'Email Google Anda belum terdaftar sebagai Panitia Pemilihan.',
        });
      }
    }
    if (!adminUser.isActive) {
      return res.status(403).json({ error: 'Akun administrator dinonaktifkan.' });
    }
    req.session = {
      sub: adminUser.uid,
      role: adminUser.role === 'panitia' ? 'panitia' : 'super_admin',
      name: adminUser.name,
      email: adminUser.email,
      userId: adminUser.id,
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Token otorisasi administrator tidak valid.' });
  }
}

async function logAdminActivity(
  req: AuthReq,
  action: string,
  targetType: string,
  details: string,
) {
  try {
    await db.insert(activityLogs).values({
      actorUserId: req.session?.userId ?? null,
      actorName: req.session?.name || 'Administrator',
      actorRole: req.session?.role || 'admin',
      action,
      targetType,
      details,
      ipAddress: req.ip || 'unknown',
    });
  } catch (err) {
    console.error('Failed to write activity log:', err);
  }
}

async function getActiveElectionAndCandidate() {
  await ensureSeedData();
  const [election] = await db.select().from(elections).orderBy(elections.id).limit(1);
  if (!election) {
    throw new Error('Data pemilihan tidak tersedia.');
  }
  const [candidate] = await db
    .select()
    .from(candidates)
    .where(eq(candidates.electionId, election.id))
    .orderBy(candidates.id)
    .limit(1);

  return { election, candidate };
}

function formatCandidate(c: typeof candidates.$inferSelect | undefined) {
  if (!c) return null;
  let mission: string[] = [];
  let programs: Array<{ title: string; description: string }> = [];
  try {
    mission = JSON.parse(c.mission);
  } catch {
    mission = c.mission.split('\n').filter(Boolean);
  }
  try {
    programs = JSON.parse(c.programs);
  } catch {
    programs = [];
  }
  return {
    id: c.id,
    electionId: c.electionId,
    ballotNumber: c.ballotNumber,
    presidentName: c.presidentName,
    presidentNim: c.presidentNim,
    presidentFaculty: c.presidentFaculty,
    presidentBio: c.presidentBio,
    vicePresidentName: c.vicePresidentName,
    vicePresidentNim: c.vicePresidentNim,
    vicePresidentFaculty: c.vicePresidentFaculty,
    vicePresidentBio: c.vicePresidentBio,
    photoUrl: sanitizeImageUrl(c.photoUrl) || '/src/assets/images/paslon_portrait_pair_1796195344527.jpg',
    vision: c.vision,
    mission,
    programs,
    updatedAt: c.updatedAt,
  };
}

async function getElectionAggregates(electionId: number) {
  const [{ value: totalRegistered }] = await db
    .select({ value: count() })
    .from(voters)
    .where(eq(voters.isEligible, true));

  const [{ value: totalVoted }] = await db
    .select({ value: count() })
    .from(voters)
    .where(and(eq(voters.isEligible, true), eq(voters.hasVoted, true)));

  const [{ value: agreeVotes }] = await db
    .select({ value: count() })
    .from(ballots)
    .where(and(eq(ballots.electionId, electionId), eq(ballots.choice, 'SETUJU')));

  const [{ value: disagreeVotes }] = await db
    .select({ value: count() })
    .from(ballots)
    .where(and(eq(ballots.electionId, electionId), eq(ballots.choice, 'TIDAK_SETUJU')));

  return {
    totalRegistered: Number(totalRegistered),
    totalVoted: Number(totalVoted),
    agreeVotes: Number(agreeVotes),
    disagreeVotes: Number(disagreeVotes),
  };
}

// ======================= PUBLIC ENDPOINTS =======================

app.get('/api/public/election', async (_req: Request, res: Response) => {
  try {
    const { election, candidate } = await getActiveElectionAndCandidate();
    const statusCode = computeElectionStatus(election, new Date());
    const aggregates = await getElectionAggregates(election.id);
    const results = calculateReferendumResults({
      ...aggregates,
      election,
    });

    res.json({
      election: {
        ...election,
        statusCode,
        statusLabel: formatStatusLabel(statusCode),
      },
      candidate: formatCandidate(candidate),
      summary: {
        totalRegistered: results.totalRegistered,
        totalVoted: results.totalVoted,
        participationPercent: results.participationPercent,
        // Only reveal vote tally on public endpoint when election is closed or if public results requested cleanly
        resultsVisible: statusCode === 'TELAH_DITUTUP',
        publicResults: statusCode === 'TELAH_DITUTUP' ? results : null,
      },
    });
  } catch (err) {
    console.error('GET /api/public/election error:', err);
    res.status(500).json({ error: 'Gagal memuat informasi pemilihan.' });
  }
});

// ======================= VOTER AUTH & VOTING =======================

const voterLoginSchema = z.object({
  nim: z.string().trim().min(4, 'NIM wajib diisi').max(30),
  verificationCode: z.string().trim().min(4, 'Kode verifikasi wajib diisi').max(100),
});

app.post('/api/voter/login', async (req: Request, res: Response) => {
  try {
    const parsed = voterLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Input login tidak valid.' });
    }
    const { nim, verificationCode } = parsed.data;
    const { election } = await getActiveElectionAndCandidate();
    const statusCode = computeElectionStatus(election, new Date());

    const found = await db.select().from(voters).where(eq(voters.nim, nim)).limit(1);
    const voter = found[0];
    if (!voter) {
      return res.status(404).json({
        code: 'NOT_REGISTERED',
        error: 'NIM Anda tidak terdaftar sebagai pemilih dalam Daftar Pemilih Tetap (DPT).',
      });
    }
    if (!voter.isEligible) {
      return res.status(403).json({
        code: 'NOT_ELIGIBLE',
        error: 'Status hak pilih Anda sedang dinonaktifkan oleh Panitia Pemilihan.',
      });
    }
    if (voter.hasVoted) {
      return res.status(409).json({
        code: 'ALREADY_VOTED',
        error: 'Anda telah menggunakan hak pilih Anda. Setiap mahasiswa hanya dapat memberikan satu suara.',
      });
    }
    if (!verifySecret(verificationCode, voter.verificationHash)) {
      return res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        error: 'Password atau kode verifikasi tidak sesuai.',
      });
    }
    if (statusCode === 'BELUM_DIBUKA') {
      return res.status(403).json({
        code: 'ELECTION_NOT_OPEN',
        error: 'Pemungutan suara belum dibuka. Silakan login kembali sesuai jadwal yang ditentukan.',
      });
    }
    if (statusCode === 'TELAH_DITUTUP') {
      return res.status(403).json({
        code: 'ELECTION_CLOSED',
        error: 'Periode pemungutan suara telah ditutup.',
      });
    }

    // Issue single-use voting token record
    const rawVotingToken = generateRawToken();
    await db.insert(votingTokens).values({
      electionId: election.id,
      voterId: voter.id,
      tokenHash: hashToken(rawVotingToken),
      isUsed: false,
    });

    const sessionToken = signSessionToken({
      sub: `voter:${voter.nim}`,
      role: 'voter',
      name: voter.name,
      nim: voter.nim,
      voterId: voter.id,
    });

    res.json({
      token: sessionToken,
      votingToken: rawVotingToken,
      voter: {
        nim: voter.nim,
        name: voter.name,
        faculty: voter.faculty,
        studyProgram: voter.studyProgram,
        cohort: voter.cohort,
      },
    });
  } catch (err) {
    console.error('POST /api/voter/login error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan sistem saat verifikasi pemilih.' });
  }
});

app.get('/api/voter/me', requireVoter, async (req: AuthReq, res: Response) => {
  try {
    const voterId = req.session!.voterId!;
    const [voter] = await db
      .select({
        id: voters.id,
        nim: voters.nim,
        name: voters.name,
        faculty: voters.faculty,
        studyProgram: voters.studyProgram,
        cohort: voters.cohort,
        hasVoted: voters.hasVoted,
      })
      .from(voters)
      .where(eq(voters.id, voterId))
      .limit(1);

    if (!voter) {
      return res.status(404).json({ error: 'Data pemilih tidak ditemukan.' });
    }
    const { election, candidate } = await getActiveElectionAndCandidate();
    const statusCode = computeElectionStatus(election, new Date());

    res.json({
      voter,
      election: {
        ...election,
        statusCode,
        statusLabel: formatStatusLabel(statusCode),
      },
      candidate: formatCandidate(candidate),
    });
  } catch (err) {
    console.error('GET /api/voter/me error:', err);
    res.status(500).json({ error: 'Gagal memuat sesi pemilih.' });
  }
});

const castVoteSchema = z.object({
  choice: z.enum(['SETUJU', 'TIDAK_SETUJU']),
  votingToken: z.string().min(16).max(200),
});

app.post('/api/voter/vote', requireVoter, async (req: AuthReq, res: Response) => {
  try {
    const parsed = castVoteSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Pilihan suara tidak valid.' });
    }
    const { choice, votingToken } = parsed.data;
    const voterId = req.session!.voterId!;
    const tokenHashValue = hashToken(votingToken);

    const { election } = await getActiveElectionAndCandidate();
    const statusCode = computeElectionStatus(election, new Date());
    if (statusCode !== 'SEDANG_BERLANGSUNG') {
      return res.status(403).json({
        error: 'Pemungutan suara sedang tidak berlangsung. Suara tidak dapat disimpan.',
      });
    }

    const result = await db.transaction(async (tx) => {
      // 1. Atomic check & update voter row to prevent double-voting race conditions
      const updatedVoter = await tx
        .update(voters)
        .set({ hasVoted: true, votedAt: new Date() })
        .where(
          and(
            eq(voters.id, voterId),
            eq(voters.hasVoted, false),
            eq(voters.isEligible, true),
          ),
        )
        .returning({ id: voters.id });

      if (updatedVoter.length === 0) {
        return { conflict: true as const, reason: 'Hak pilih sudah digunakan sebelumnya.' };
      }

      // 2. Mark single-use voting token as used
      const updatedToken = await tx
        .update(votingTokens)
        .set({ isUsed: true, usedAt: new Date() })
        .where(
          and(
            eq(votingTokens.voterId, voterId),
            eq(votingTokens.tokenHash, tokenHashValue),
            eq(votingTokens.isUsed, false),
          ),
        )
        .returning({ id: votingTokens.id });

      if (updatedToken.length === 0) {
        throw new Error('INVALID_VOTING_TOKEN');
      }

      // 3. Insert completely anonymous ballot with zero voter identifier
      await tx.insert(ballots).values({
        electionId: election.id,
        choice,
      });

      return { conflict: false as const };
    });

    if (result.conflict) {
      return res.status(409).json({ error: result.reason });
    }

    res.json({
      success: true,
      message: 'Terima kasih, suara Anda berhasil direkam.',
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'INVALID_VOTING_TOKEN') {
      return res.status(403).json({ error: 'Token suara sekali pakai tidak valid atau sudah digunakan.' });
    }
    console.error('POST /api/voter/vote error:', err);
    res.status(500).json({ error: 'Gagal menyimpan suara Anda.' });
  }
});

// ======================= ADMIN AUTH =======================

app.get('/api/admin/auth/status', async (_req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const allUsers = await db.select({ id: users.id, passwordHash: users.passwordHash }).from(users);
    const hasPasswordAdmin = allUsers.some((u) => Boolean(u.passwordHash));
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
    res.json({
      needsBootstrap: !hasPasswordAdmin && !hasEnvPasscode,
      hasEnvPasscode,
    });
  } catch (err) {
    console.error('GET /api/admin/auth/status error:', err);
    res.status(500).json({ error: 'Gagal memeriksa status autentikasi admin.' });
  }
});

const bootstrapSchema = z.object({
  name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter').max(80),
  email: z.string().trim().email('Format email tidak valid').max(120),
  password: z.string().min(8, 'Password minimal 8 karakter').max(128),
});

app.post('/api/admin/auth/bootstrap', async (req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
    if (hasEnvPasscode) {
      return res.status(403).json({ error: 'Setup awal dinonaktifkan karena ADMIN_PASSCODE sudah dikonfigurasi.' });
    }
    const parsed = bootstrapSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data tidak valid.' });
    }
    const { name, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const adminUser = await db.transaction(async (tx) => {
      const existingAdmins = await tx
        .select({ id: users.id, passwordHash: users.passwordHash })
        .from(users);
      if (existingAdmins.some((u) => Boolean(u.passwordHash))) {
        return null;
      }

      const existingByEmail = await tx
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      const passwordHash = hashSecret(password);

      if (existingByEmail[0]) {
        const [updated] = await tx
          .update(users)
          .set({ name, passwordHash, role: 'super_admin', isActive: true })
          .where(eq(users.id, existingByEmail[0].id))
          .returning();
        return updated;
      }

      const [created] = await tx
        .insert(users)
        .values({
          uid: `local-admin-${Date.now()}`,
          email: normalizedEmail,
          name,
          role: 'super_admin',
          passwordHash,
          isActive: true,
        })
        .returning();
      return created;
    });

    if (!adminUser) {
      return res.status(409).json({ error: 'Akun administrator sudah diaktifkan sebelumnya.' });
    }

    const token = signSessionToken({
      sub: adminUser.uid,
      role: 'super_admin',
      name: adminUser.name,
      email: adminUser.email,
      userId: adminUser.id,
    });

    await db.insert(activityLogs).values({
      actorUserId: adminUser.id,
      actorName: adminUser.name,
      actorRole: adminUser.role,
      action: 'AKTIVASI_ADMIN_PERTAMA',
      targetType: 'user',
      details: `Administrator ${adminUser.email} mengaktifkan kredensial panel panitia.`,
      ipAddress: req.ip || 'unknown',
    });

    res.json({
      token,
      user: {
        id: adminUser.id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      },
    });
  } catch (err) {
    console.error('POST /api/admin/auth/bootstrap error:', err);
    res.status(500).json({ error: 'Gagal mengaktifkan akun administrator.' });
  }
});

const adminLoginSchema = z.object({
  email: z.string().trim().email('Email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

app.post('/api/admin/auth/login', async (req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Input login tidak valid.' });
    }
    const email = parsed.data.email.toLowerCase();
    const password = parsed.data.password;

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && password === envPasscode) {
      const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
      let user = existing[0];
      if (!user) {
        const [created] = await db
          .insert(users)
          .values({
            uid: `env-admin-${Date.now()}`,
            email,
            name: 'Ketua Panitia KPUM',
            role: 'super_admin',
            isActive: true,
          })
          .returning();
        user = created;
      }
      const token = signSessionToken({
        sub: user.uid,
        role: 'super_admin',
        name: user.name,
        email: user.email,
        userId: user.id,
      });
      await db.insert(activityLogs).values({
        actorUserId: user.id,
        actorName: user.name,
        actorRole: user.role,
        action: 'LOGIN_ADMIN',
        targetType: 'auth',
        details: `Administrator ${user.email} masuk ke dashboard panitia.`,
        ipAddress: req.ip || 'unknown',
      });
      return res.json({
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      });
    }

    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const adminUser = found[0];
    if (!adminUser || !adminUser.passwordHash || !verifySecret(password, adminUser.passwordHash)) {
      return res.status(401).json({ error: 'Email atau password administrator tidak sesuai.' });
    }
    if (!adminUser.isActive) {
      return res.status(403).json({ error: 'Akun administrator ini sedang dinonaktifkan.' });
    }

    const token = signSessionToken({
      sub: adminUser.uid,
      role: adminUser.role === 'panitia' ? 'panitia' : 'super_admin',
      name: adminUser.name,
      email: adminUser.email,
      userId: adminUser.id,
    });

    await db.insert(activityLogs).values({
      actorUserId: adminUser.id,
      actorName: adminUser.name,
      actorRole: adminUser.role,
      action: 'LOGIN_ADMIN',
      targetType: 'auth',
      details: `Administrator ${adminUser.email} masuk ke dashboard panitia.`,
      ipAddress: req.ip || 'unknown',
    });

    res.json({
      token,
      user: {
        id: adminUser.id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      },
    });
  } catch (err) {
    console.error('POST /api/admin/auth/login error:', err);
    res.status(500).json({ error: 'Gagal memverifikasi login administrator.' });
  }
});

app.post('/api/admin/auth/firebase', async (req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken : '';
    if (!idToken) {
      return res.status(400).json({ error: 'Token Firebase diperlukan.' });
    }
    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = (decoded.email || '').toLowerCase();
    if (!email) {
      return res.status(403).json({ error: 'Akun Google tidak memiliki email.' });
    }

    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    let adminUser = existing[0];
    if (!adminUser) {
      const [{ value: userCount }] = await db.select({ value: count() }).from(users);
      if (Number(userCount) === 0) {
        const [created] = await db
          .insert(users)
          .values({
            uid: decoded.uid,
            email,
            name: decoded.name || email.split('@')[0],
            role: 'super_admin',
            isActive: true,
          })
          .returning();
        adminUser = created;
      } else {
        return res.status(403).json({
          error: 'Email Google ini belum ditambahkan sebagai Panitia oleh Super Admin.',
        });
      }
    }

    if (!adminUser.isActive) {
      return res.status(403).json({ error: 'Akun administrator dinonaktifkan.' });
    }

    await db.insert(activityLogs).values({
      actorUserId: adminUser.id,
      actorName: adminUser.name,
      actorRole: adminUser.role,
      action: 'LOGIN_GOOGLE_ADMIN',
      targetType: 'auth',
      details: `Administrator ${adminUser.email} login menggunakan Google Sign-In.`,
      ipAddress: req.ip || 'unknown',
    });

    res.json({
      user: {
        id: adminUser.id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      },
    });
  } catch (err) {
    console.error('POST /api/admin/auth/firebase error:', err);
    res.status(401).json({ error: 'Verifikasi Google Sign-In gagal.' });
  }
});

// ======================= ADMIN DASHBOARD & DATA =======================

app.get('/api/admin/dashboard', requireAdmin, async (_req: AuthReq, res: Response) => {
  try {
    const { election, candidate } = await getActiveElectionAndCandidate();
    const statusCode = computeElectionStatus(election, new Date());
    const aggregates = await getElectionAggregates(election.id);
    const results = calculateReferendumResults({ ...aggregates, election });

    // Participation per faculty (never reveals SETUJU/TIDAK_SETUJU per faculty)
    const allVoters = await db
      .select({
        faculty: voters.faculty,
        hasVoted: voters.hasVoted,
        isEligible: voters.isEligible,
      })
      .from(voters)
      .where(eq(voters.isEligible, true));

    const facultyMap = new Map<string, { faculty: string; total: number; voted: number }>();
    for (const v of allVoters) {
      const entry = facultyMap.get(v.faculty) || { faculty: v.faculty, total: 0, voted: 0 };
      entry.total += 1;
      if (v.hasVoted) entry.voted += 1;
      facultyMap.set(v.faculty, entry);
    }

    // Anonymous timeline of ballot timestamps (hour buckets)
    const ballotTimes = await db
      .select({ castAt: ballots.castAt })
      .from(ballots)
      .where(eq(ballots.electionId, election.id));

    const hourlyCounts = new Map<string, number>();
    for (const b of ballotTimes) {
      const d = new Date(b.castAt);
      const label = `${String(d.getHours()).padStart(2, '0')}:00`;
      hourlyCounts.set(label, (hourlyCounts.get(label) || 0) + 1);
    }

    const recentLogs = await db
      .select()
      .from(activityLogs)
      .orderBy(desc(activityLogs.createdAt))
      .limit(6);

    res.json({
      election: {
        ...election,
        statusCode,
        statusLabel: formatStatusLabel(statusCode),
      },
      candidate: formatCandidate(candidate),
      results,
      facultyTurnout: Array.from(facultyMap.values()),
      hourlyTurnout: Array.from(hourlyCounts.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([hour, total]) => ({ hour, total })),
      recentLogs,
    });
  } catch (err) {
    console.error('GET /api/admin/dashboard error:', err);
    res.status(500).json({ error: 'Gagal memuat statistik dashboard.' });
  }
});

// Voters CRUD
app.get('/api/admin/voters', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    await ensureSeedData();
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const filter = typeof req.query.filter === 'string' ? req.query.filter : 'all';

    const conditions = [];
    if (search) {
      conditions.push(
        or(
          ilike(voters.nim, `%${search}%`),
          ilike(voters.name, `%${search}%`),
          ilike(voters.faculty, `%${search}%`),
          ilike(voters.studyProgram, `%${search}%`),
        ),
      );
    }
    if (filter === 'voted') {
      conditions.push(eq(voters.hasVoted, true));
    } else if (filter === 'not_voted') {
      conditions.push(eq(voters.hasVoted, false));
    }

    const rows = await db
      .select({
        id: voters.id,
        nim: voters.nim,
        name: voters.name,
        faculty: voters.faculty,
        studyProgram: voters.studyProgram,
        cohort: voters.cohort,
        email: voters.email,
        hasVoted: voters.hasVoted,
        votedAt: voters.votedAt,
        isEligible: voters.isEligible,
        createdAt: voters.createdAt,
      })
      .from(voters)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(voters.nim);

    res.json({ voters: rows });
  } catch (err) {
    console.error('GET /api/admin/voters error:', err);
    res.status(500).json({ error: 'Gagal memuat data pemilih.' });
  }
});

const voterCreateSchema = z.object({
  nim: z.string().trim().min(4, 'NIM minimal 4 karakter').max(30),
  name: z.string().trim().min(2, 'Nama wajib diisi').max(120),
  faculty: z.string().trim().min(2, 'Fakultas wajib diisi').max(120),
  studyProgram: z.string().trim().min(2, 'Program studi wajib diisi').max(120),
  cohort: z.string().trim().min(4, 'Angkatan wajib diisi').max(10),
  email: z.string().trim().email('Format email tidak valid').optional().or(z.literal('')),
  verificationCode: z.string().trim().min(4, 'Kode verifikasi minimal 4 karakter').max(100),
  isEligible: z.boolean().optional(),
});

app.post('/api/admin/voters', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    const parsed = voterCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data pemilih tidak valid.' });
    }
    const data = parsed.data;

    const existing = await db.select({ id: voters.id }).from(voters).where(eq(voters.nim, data.nim)).limit(1);
    if (existing[0]) {
      return res.status(409).json({ error: `NIM ${data.nim} sudah terdaftar dalam DPT.` });
    }

    const [created] = await db
      .insert(voters)
      .values({
        nim: data.nim,
        name: data.name,
        faculty: data.faculty,
        studyProgram: data.studyProgram,
        cohort: data.cohort,
        email: data.email || null,
        verificationHash: hashSecret(data.verificationCode),
        isEligible: data.isEligible ?? true,
      })
      .returning({
        id: voters.id,
        nim: voters.nim,
        name: voters.name,
        faculty: voters.faculty,
        studyProgram: voters.studyProgram,
        cohort: voters.cohort,
        email: voters.email,
        hasVoted: voters.hasVoted,
        isEligible: voters.isEligible,
      });

    await logAdminActivity(
      req,
      'TAMBAH_PEMILIH',
      'voter',
      `Menambahkan pemilih NIM ${created.nim} (${created.name}) ke DPT.`,
    );

    res.status(201).json({ voter: created });
  } catch (err) {
    console.error('POST /api/admin/voters error:', err);
    res.status(500).json({ error: 'Gagal menambahkan data pemilih.' });
  }
});

const voterBulkImportSchema = z.object({
  rows: z.array(voterCreateSchema).min(1).max(500),
});

app.post('/api/admin/voters/import', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    const parsed = voterBulkImportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Format impor pemilih tidak valid.' });
    }
    let inserted = 0;
    let skipped = 0;

    for (const row of parsed.data.rows) {
      const existing = await db.select({ id: voters.id }).from(voters).where(eq(voters.nim, row.nim)).limit(1);
      if (existing[0]) {
        skipped += 1;
        continue;
      }
      await db.insert(voters).values({
        nim: row.nim,
        name: row.name,
        faculty: row.faculty,
        studyProgram: row.studyProgram,
        cohort: row.cohort,
        email: row.email || null,
        verificationHash: hashSecret(row.verificationCode),
        isEligible: row.isEligible ?? true,
      });
      inserted += 1;
    }

    await logAdminActivity(
      req,
      'IMPOR_PEMILIH_MASSAL',
      'voter',
      `Mengimpor ${inserted} pemilih baru (${skipped} dilewati karena duplikat NIM).`,
    );

    res.json({ inserted, skipped });
  } catch (err) {
    console.error('POST /api/admin/voters/import error:', err);
    res.status(500).json({ error: 'Gagal mengimpor data pemilih.' });
  }
});

const voterUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  faculty: z.string().trim().min(2).max(120),
  studyProgram: z.string().trim().min(2).max(120),
  cohort: z.string().trim().min(4).max(10),
  email: z.string().trim().email().optional().or(z.literal('')),
  isEligible: z.boolean(),
  newVerificationCode: z.string().trim().min(4).max(100).optional().or(z.literal('')),
});

app.put('/api/admin/voters/:id', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID pemilih tidak valid.' });
    }
    const parsed = voterUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data pemilih tidak valid.' });
    }
    const data = parsed.data;

    const existing = await db.select().from(voters).where(eq(voters.id, id)).limit(1);
    if (!existing[0]) {
      return res.status(404).json({ error: 'Pemilih tidak ditemukan.' });
    }

    const updateFields: Partial<typeof voters.$inferInsert> = {
      name: data.name,
      faculty: data.faculty,
      studyProgram: data.studyProgram,
      cohort: data.cohort,
      email: data.email || null,
      isEligible: data.isEligible,
    };
    if (data.newVerificationCode && data.newVerificationCode.length >= 4) {
      updateFields.verificationHash = hashSecret(data.newVerificationCode);
    }

    const [updated] = await db
      .update(voters)
      .set(updateFields)
      .where(eq(voters.id, id))
      .returning({
        id: voters.id,
        nim: voters.nim,
        name: voters.name,
        faculty: voters.faculty,
        studyProgram: voters.studyProgram,
        cohort: voters.cohort,
        email: voters.email,
        hasVoted: voters.hasVoted,
        isEligible: voters.isEligible,
      });

    await logAdminActivity(
      req,
      'UBAH_DATA_PEMILIH',
      'voter',
      `Memperbarui data pemilih NIM ${updated.nim} (${updated.name}).`,
    );

    res.json({ voter: updated });
  } catch (err) {
    console.error('PUT /api/admin/voters/:id error:', err);
    res.status(500).json({ error: 'Gagal memperbarui data pemilih.' });
  }
});

app.delete('/api/admin/voters/:id', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID pemilih tidak valid.' });
    }
    const existing = await db.select().from(voters).where(eq(voters.id, id)).limit(1);
    if (!existing[0]) {
      return res.status(404).json({ error: 'Data pemilih tidak ditemukan.' });
    }
    if (existing[0].hasVoted) {
      return res.status(409).json({
        error: 'Pemilih yang telah memberikan suara tidak dapat dihapus demi integritas audit DPT.',
      });
    }

    await db.delete(voters).where(eq(voters.id, id));
    await logAdminActivity(
      req,
      'HAPUS_PEMILIH',
      'voter',
      `Menghapus pemilih NIM ${existing[0].nim} (${existing[0].name}) dari DPT.`,
    );

    res.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/admin/voters/:id error:', err);
    res.status(500).json({ error: 'Gagal menghapus pemilih.' });
  }
});

// Candidate management (Single Paslon 01)
app.get('/api/admin/candidate', requireAdmin, async (_req: AuthReq, res: Response) => {
  try {
    const { candidate } = await getActiveElectionAndCandidate();
    res.json({ candidate: formatCandidate(candidate) });
  } catch (err) {
    console.error('GET /api/admin/candidate error:', err);
    res.status(500).json({ error: 'Gagal memuat data pasangan calon.' });
  }
});

const candidateUpdateSchema = z.object({
  ballotNumber: z.string().trim().min(1).max(10).default('01'),
  presidentName: z.string().trim().min(2).max(120),
  presidentNim: z.string().trim().min(4).max(30),
  presidentFaculty: z.string().trim().min(2).max(150),
  presidentBio: z.string().trim().min(5).max(800),
  vicePresidentName: z.string().trim().min(2).max(120),
  vicePresidentNim: z.string().trim().min(4).max(30),
  vicePresidentFaculty: z.string().trim().min(2).max(150),
  vicePresidentBio: z.string().trim().min(5).max(800),
  photoUrl: z.string().trim().min(1).max(3_500_000),
  vision: z.string().trim().min(5).max(2000),
  mission: z.array(z.string().trim().min(2).max(600)).min(1).max(20),
  programs: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(160),
        description: z.string().trim().min(4).max(800),
      }),
    )
    .min(1)
    .max(20),
});

app.put('/api/admin/candidate', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    const parsed = candidateUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data pasangan calon tidak valid.' });
    }
    const data = parsed.data;
    const safePhotoUrl = sanitizeImageUrl(data.photoUrl);
    if (!safePhotoUrl) {
      return res.status(400).json({ error: 'Format URL atau gambar foto pasangan calon tidak valid.' });
    }

    const { election, candidate } = await getActiveElectionAndCandidate();

    let saved;
    if (candidate) {
      const [updated] = await db
        .update(candidates)
        .set({
          ballotNumber: data.ballotNumber,
          presidentName: data.presidentName,
          presidentNim: data.presidentNim,
          presidentFaculty: data.presidentFaculty,
          presidentBio: data.presidentBio,
          vicePresidentName: data.vicePresidentName,
          vicePresidentNim: data.vicePresidentNim,
          vicePresidentFaculty: data.vicePresidentFaculty,
          vicePresidentBio: data.vicePresidentBio,
          photoUrl: safePhotoUrl,
          vision: data.vision,
          mission: JSON.stringify(data.mission),
          programs: JSON.stringify(data.programs),
          updatedAt: new Date(),
        })
        .where(eq(candidates.id, candidate.id))
        .returning();
      saved = updated;
    } else {
      const [created] = await db
        .insert(candidates)
        .values({
          electionId: election.id,
          ballotNumber: data.ballotNumber,
          presidentName: data.presidentName,
          presidentNim: data.presidentNim,
          presidentFaculty: data.presidentFaculty,
          presidentBio: data.presidentBio,
          vicePresidentName: data.vicePresidentName,
          vicePresidentNim: data.vicePresidentNim,
          vicePresidentFaculty: data.vicePresidentFaculty,
          vicePresidentBio: data.vicePresidentBio,
          photoUrl: safePhotoUrl,
          vision: data.vision,
          mission: JSON.stringify(data.mission),
          programs: JSON.stringify(data.programs),
        })
        .returning();
      saved = created;
    }

    await logAdminActivity(
      req,
      'PERBARUI_PASLON',
      'candidate',
      `Memperbarui profil, visi, misi, dan program kerja Paslon ${saved.ballotNumber} (${saved.presidentName} & ${saved.vicePresidentName}).`,
    );

    res.json({ candidate: formatCandidate(saved) });
  } catch (err) {
    console.error('PUT /api/admin/candidate error:', err);
    res.status(500).json({ error: 'Gagal menyimpan data pasangan calon.' });
  }
});

// Election Settings
app.get('/api/admin/election', requireAdmin, async (_req: AuthReq, res: Response) => {
  try {
    const { election } = await getActiveElectionAndCandidate();
    const statusCode = computeElectionStatus(election, new Date());
    res.json({
      election: {
        ...election,
        statusCode,
        statusLabel: formatStatusLabel(statusCode),
      },
    });
  } catch (err) {
    console.error('GET /api/admin/election error:', err);
    res.status(500).json({ error: 'Gagal memuat pengaturan pemilihan.' });
  }
});

const electionUpdateSchema = z.object({
  title: z.string().trim().min(5).max(200),
  period: z.string().trim().min(4).max(40),
  description: z.string().trim().min(10).max(1000),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  manualStatus: z.enum(['auto', 'open', 'closed']),
  isActive: z.boolean(),
  ruleType: z.enum(['majority_gt_50', 'majority_gte_50_plus_1', 'custom_threshold']),
  approvalThresholdPercent: z.number().int().min(1).max(100),
  minQuorumPercent: z.number().int().min(0).max(100),
  ruleDescription: z.string().trim().min(5).max(500),
});

app.put('/api/admin/election', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    const parsed = electionUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pengaturan pemilihan tidak valid.' });
    }
    const data = parsed.data;
    const { election } = await getActiveElectionAndCandidate();

    const [updated] = await db
      .update(elections)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(elections.id, election.id))
      .returning();

    const statusCode = computeElectionStatus(updated, new Date());

    await logAdminActivity(
      req,
      'UBAH_PENGATURAN_PEMILIHAN',
      'election',
      `Mengubah pengaturan pemilihan periode ${updated.period} (status: ${formatStatusLabel(statusCode)}, aturan: ${updated.ruleType}).`,
    );

    res.json({
      election: {
        ...updated,
        statusCode,
        statusLabel: formatStatusLabel(statusCode),
      },
    });
  } catch (err) {
    console.error('PUT /api/admin/election error:', err);
    res.status(500).json({ error: 'Gagal menyimpan pengaturan pemilihan.' });
  }
});

// Activity logs
app.get('/api/admin/logs', requireAdmin, async (_req: AuthReq, res: Response) => {
  try {
    await ensureSeedData();
    const logs = await db
      .select()
      .from(activityLogs)
      .orderBy(desc(activityLogs.createdAt))
      .limit(200);
    res.json({ logs });
  } catch (err) {
    console.error('GET /api/admin/logs error:', err);
    res.status(500).json({ error: 'Gagal memuat log aktivitas.' });
  }
});

// Account & Panitia Admin Management
app.get('/api/admin/account', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    const admins = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(users.id);

    res.json({
      currentUser: {
        id: req.session?.userId,
        name: req.session?.name,
        email: req.session?.email,
        role: req.session?.role,
      },
      admins,
    });
  } catch (err) {
    console.error('GET /api/admin/account error:', err);
    res.status(500).json({ error: 'Gagal memuat pengaturan akun.' });
  }
});

const accountUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional().or(z.literal('')),
});

app.put('/api/admin/account', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    const parsed = accountUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data akun tidak valid.' });
    }
    const userId = req.session?.userId;
    if (!userId) {
      return res.status(400).json({ error: 'Akun tidak tertaut ke record database.' });
    }
    const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existing) {
      return res.status(404).json({ error: 'Akun administrator tidak ditemukan.' });
    }

    const updateValues: Partial<typeof users.$inferInsert> = {
      name: parsed.data.name,
    };

    if (parsed.data.newPassword && parsed.data.newPassword.length >= 8) {
      if (existing.passwordHash) {
        if (!parsed.data.currentPassword || !verifySecret(parsed.data.currentPassword, existing.passwordHash)) {
          return res.status(401).json({ error: 'Password saat ini tidak sesuai.' });
        }
      }
      updateValues.passwordHash = hashSecret(parsed.data.newPassword);
    }

    const [updated] = await db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, userId))
      .returning({ id: users.id, name: users.name, email: users.email, role: users.role });

    await logAdminActivity(req, 'UBAH_AKUN_ADMIN', 'user', `Memperbarui profil akun ${updated.email}.`);
    res.json({ user: updated });
  } catch (err) {
    console.error('PUT /api/admin/account error:', err);
    res.status(500).json({ error: 'Gagal memperbarui akun administrator.' });
  }
});

const addAdminSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  role: z.enum(['super_admin', 'panitia']),
  password: z.string().min(8).max(128).optional().or(z.literal('')),
});

app.post('/api/admin/admins', requireAdmin, async (req: AuthReq, res: Response) => {
  try {
    if (req.session?.role !== 'super_admin') {
      return res.status(403).json({ error: 'Hanya Super Admin yang dapat menambahkan akun panitia baru.' });
    }
    const parsed = addAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data panitia tidak valid.' });
    }
    const email = parsed.data.email.toLowerCase();
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing[0]) {
      return res.status(409).json({ error: 'Email tersebut sudah terdaftar sebagai administrator.' });
    }

    const [created] = await db
      .insert(users)
      .values({
        uid: `admin-${Date.now()}`,
        email,
        name: parsed.data.name,
        role: parsed.data.role,
        passwordHash: parsed.data.password ? hashSecret(parsed.data.password) : null,
        isActive: true,
      })
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      });

    await logAdminActivity(
      req,
      'TAMBAH_PANITIA',
      'user',
      `Menambahkan ${created.email} dengan peran ${created.role}.`,
    );

    res.status(201).json({ admin: created });
  } catch (err) {
    console.error('POST /api/admin/admins error:', err);
    res.status(500).json({ error: 'Gagal menambahkan akun panitia.' });
  }
});

// Explicitly log export events for audit trail
app.post('/api/admin/reports/log-export', requireAdmin, async (req: AuthReq, res: Response) => {
  const format = req.body?.format === 'PDF' ? 'PDF' : 'Excel';
  await logAdminActivity(
    req,
    'EKSPOR_LAPORAN',
    'report',
    `Mengekspor laporan rekapitulasi hasil pemilihan dalam format ${format}.`,
  );
  res.json({ success: true });
});

// Keep explicit SQL health check optional (not called on startup)
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await db.execute(sql`SELECT 1`);
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

// ======================= VITE / STATIC SERVING =======================

app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

async function startServer() {
  const distDir = path.resolve(__dirname, 'dist');
  const isDevRuntime =
    process.env.NODE_ENV === 'development' ||
    process.env.npm_lifecycle_event === 'dev' ||
    process.env.DISABLE_HMR === 'true';
  const isProd =
    (process.env.NODE_ENV === 'production' || !isDevRuntime) && fs.existsSync(distDir);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`E-Voting BEM Universitas Komputama server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});

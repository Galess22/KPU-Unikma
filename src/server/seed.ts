import { count } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { activityLogs, ballots, candidates, elections, voters } from '../db/schema.ts';
import { hashSecret } from './crypto.ts';

let seedPromise: Promise<void> | null = null;
let seeded = false;

export async function ensureSeedData(): Promise<void> {
  if (seeded) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const [{ value: electionCount }] = await db.select({ value: count() }).from(elections);
      if (Number(electionCount) > 0) {
        seeded = true;
        return;
      }

      const now = new Date();
      const startDateObj = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const endDateObj = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      const toDateStr = (d: Date) => d.toISOString().slice(0, 10);

      const [election] = await db
        .insert(elections)
        .values({
          title: 'Pemilihan Raya Presiden & Wakil Presiden BEM Universitas Komputama',
          period: '2026/2027',
          description:
            'Pemungutan suara elektronik resmi berbasis persetujuan (referendum calon tunggal) bagi seluruh mahasiswa aktif Universitas Komputama untuk menetapkan kepemimpinan BEM periode 2026/2027.',
          startDate: toDateStr(startDateObj),
          startTime: '08:00',
          endDate: toDateStr(endDateObj),
          endTime: '23:59',
          manualStatus: 'auto',
          isActive: true,
          ruleType: 'majority_gt_50',
          approvalThresholdPercent: 50,
          minQuorumPercent: 20,
          ruleDescription:
            'AD/ART KM Universitas Komputama Pasal 18: Pasangan calon tunggal dinyatakan diterima apabila memperoleh suara SETUJU lebih dari 50% dari total suara sah dengan partisipasi minimal 20% DPT.',
        })
        .returning();

      await db.insert(candidates).values({
        electionId: election.id,
        ballotNumber: '01',
        presidentName: 'Bagas Pratama',
        presidentNim: '2022101004',
        presidentFaculty: 'Fakultas Ilmu Komputer · Teknik Informatika',
        presidentBio:
          'Ketua Himpunan Mahasiswa Teknik Informatika 2024/2025, Koordinator Inovasi Digital Kampus, dan penerima hibah PKM-K Kemendikbudristek.',
        vicePresidentName: 'Nadia Kusuma Wardani',
        vicePresidentNim: '2022102011',
        vicePresidentFaculty: 'Fakultas Ilmu Komputer · Sistem Informasi',
        vicePresidentBio:
          'Sekretaris Jenderal Dewan Perwakilan Mahasiswa 2024/2025, Duta Literasi Kampus Universitas Komputama, serta penggerak program inkubasi karier mahasiswa.',
        photoUrl: '/src/assets/images/paslon_portrait_pair_1796195344527.jpg',
        vision:
          'Mewujudkan BEM Universitas Komputama yang kolaboratif, responsif terhadap aspirasi mahasiswa, serta berdaya saing digital di tingkat nasional.',
        mission: JSON.stringify([
          'Membangun kanal advokasi mahasiswa yang transparan, cepat tanggap, dan terukur untuk kesejahteraan akademik maupun UKT.',
          'Mengakselerasi ekosistem riset, kompetisi teknologi, dan sertifikasi industri bagi seluruh organisasi kemahasiswaan.',
          'Memperkuat tata kelola keuangan dan program kerja BEM berbasis keterbukaan informasi publik kampus.',
          'Menghadirkan kolaborasi lintas fakultas dalam pengembangan kewirausahaan muda dan pengabdian masyarakat berbasis teknologi.',
        ]),
        programs: JSON.stringify([
          {
            title: 'Komputama Aspirasi Hub',
            description:
              'Portal layanan pengaduan akademik, fasilitas kampus, dan advokasi UKT dengan pelacakan status penyelesaian secara terbuka.',
          },
          {
            title: 'Inkubator Talenta & Kompetisi Nasional',
            description:
              'Pendampingan intensif mahasiswa untuk PKM, Gemastik, hackathon, serta sertifikasi kompetensi cloud dan rekayasa perangkat lunak.',
          },
          {
            title: 'Transparansi Anggaran BEM Terbuka',
            description:
              'Publikasi berkala realisasi anggaran dan capaian program kerja setiap triwulan agar dapat diaudit bersama mahasiswa.',
          },
          {
            title: 'Komputama Career & Startup Bridge',
            description:
              'Kemitraan magang terstruktur bersama industri teknologi nasional serta festival karier tahunan di kampus.',
          },
        ]),
      });

      const demoCodeHash = hashSecret('UNIKOM2026');

      const sampleVoters = [
        {
          nim: '2023101001',
          name: 'Raka Mahendra',
          faculty: 'Fakultas Ilmu Komputer',
          studyProgram: 'Teknik Informatika',
          cohort: '2023',
          email: 'raka.mahendra@komputama.ac.id',
          hasVoted: false,
        },
        {
          nim: '2023101002',
          name: 'Siti Nurhaliza Putri',
          faculty: 'Fakultas Ilmu Komputer',
          studyProgram: 'Sistem Informasi',
          cohort: '2023',
          email: 'siti.putri@komputama.ac.id',
          hasVoted: false,
        },
        {
          nim: '2023101003',
          name: 'Dimas Aditya Wijaya',
          faculty: 'Fakultas Teknik & Rekayasa',
          studyProgram: 'Teknik Komputer',
          cohort: '2023',
          email: 'dimas.wijaya@komputama.ac.id',
          hasVoted: false,
        },
        {
          nim: '2024101004',
          name: 'Alya Zahra Ramadhani',
          faculty: 'Fakultas Ekonomi & Bisnis Digital',
          studyProgram: 'Bisnis Digital',
          cohort: '2024',
          email: 'alya.ramadhani@komputama.ac.id',
          hasVoted: false,
        },
        {
          nim: '2024101005',
          name: 'Fajar Nugroho',
          faculty: 'Fakultas Ilmu Komputer',
          studyProgram: 'Teknik Informatika',
          cohort: '2024',
          email: 'fajar.nugroho@komputama.ac.id',
          hasVoted: false,
        },
        {
          nim: '2024101006',
          name: 'Clarissa Tanoto',
          faculty: 'Fakultas Desain & Komunikasi',
          studyProgram: 'Desain Komunikasi Visual',
          cohort: '2024',
          email: 'clarissa.tanoto@komputama.ac.id',
          hasVoted: false,
        },
        {
          nim: '2025101007',
          name: 'Hendra Gunawan',
          faculty: 'Fakultas Ekonomi & Bisnis Digital',
          studyProgram: 'Manajemen Informatika',
          cohort: '2025',
          email: 'hendra.gunawan@komputama.ac.id',
          hasVoted: false,
        },
        {
          nim: '2022101008',
          name: 'Putri Ayu Lestari',
          faculty: 'Fakultas Ilmu Komputer',
          studyProgram: 'Sistem Informasi',
          cohort: '2022',
          email: 'putri.lestari@komputama.ac.id',
          hasVoted: true,
        },
        {
          nim: '2022101009',
          name: 'Reza Pahlevi',
          faculty: 'Fakultas Teknik & Rekayasa',
          studyProgram: 'Teknik Elektro',
          cohort: '2022',
          email: 'reza.pahlevi@komputama.ac.id',
          hasVoted: true,
        },
        {
          nim: '2023101010',
          name: 'Nabila Khairunnisa',
          faculty: 'Fakultas Ekonomi & Bisnis Digital',
          studyProgram: 'Bisnis Digital',
          cohort: '2023',
          email: 'nabila.khairunnisa@komputama.ac.id',
          hasVoted: true,
        },
        {
          nim: '2023101011',
          name: 'Yoga Pratama',
          faculty: 'Fakultas Desain & Komunikasi',
          studyProgram: 'Desain Komunikasi Visual',
          cohort: '2023',
          email: 'yoga.pratama@komputama.ac.id',
          hasVoted: true,
        },
        {
          nim: '2024101012',
          name: 'Tari Anggraini',
          faculty: 'Fakultas Ilmu Komputer',
          studyProgram: 'Teknik Informatika',
          cohort: '2024',
          email: 'tari.anggraini@komputama.ac.id',
          hasVoted: true,
        },
      ];

      await db.insert(voters).values(
        sampleVoters.map((v) => ({
          ...v,
          verificationHash: demoCodeHash,
          votedAt: v.hasVoted ? new Date(now.getTime() - 3600 * 1000) : null,
          isEligible: true,
        })),
      );

      // 5 anonymous ballots matching the 5 voters who have already voted (completely unlinked!)
      const seededChoices: Array<'SETUJU' | 'TIDAK_SETUJU'> = [
        'SETUJU',
        'SETUJU',
        'SETUJU',
        'TIDAK_SETUJU',
        'SETUJU',
      ];
      await db.insert(ballots).values(
        seededChoices.map((choice, idx) => ({
          electionId: election.id,
          choice,
          castAt: new Date(now.getTime() - (5 - idx) * 1800 * 1000),
        })),
      );

      await db.insert(activityLogs).values({
        actorUserId: null,
        actorName: 'Sistem KPUM Universitas Komputama',
        actorRole: 'system',
        action: 'INISIALISASI_PEMILIHAN',
        targetType: 'election',
        details: 'Periode pemilihan 2026/2027 dan daftar pemilih awal (12 mahasiswa) telah diinisialisasi.',
        ipAddress: '127.0.0.1',
      });

      seeded = true;
    } catch (error) {
      seedPromise = null;
      throw error;
    }
  })();

  return seedPromise;
}

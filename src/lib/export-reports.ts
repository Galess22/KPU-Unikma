import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ResultCalculationOutput } from './election-logic';
import type { CandidateData, ElectionData } from '../types/election';

export function exportResultsToExcel(
  election: ElectionData,
  candidate: CandidateData | null,
  results: ResultCalculationOutput,
  facultyTurnout: Array<{ faculty: string; total: number; voted: number }>,
) {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ['LAPORAN REKAPITULASI HASIL E-VOTING BEM UNIVERSITAS KOMPUTAMA'],
    ['Judul Pemilihan', election.title],
    ['Periode', election.period],
    ['Jadwal Pelaksanaan', `${election.startDate} ${election.startTime} - ${election.endDate} ${election.endTime}`],
    ['Pasangan Calon (01)', candidate ? `${candidate.presidentName} & ${candidate.vicePresidentName}` : '-'],
    ['Status Penetapan', results.outcomeLabel],
    ['Dasar Ketentuan', election.ruleDescription],
    [],
    ['Keterangan', 'Hasil'],
    ['Total Pemilih Terdaftar', results.totalRegistered],
    ['Total Partisipasi', results.totalVoted],
    ['Suara Setuju', results.agreeVotes],
    ['Suara Tidak Setuju', results.disagreeVotes],
    ['Tidak Menggunakan Hak Pilih', results.notVoted],
    ['Total Suara Sah', results.totalValidVotes],
    ['Persentase Suara Setuju (%)', `${results.agreePercent}%`],
    ['Persentase Suara Tidak Setuju (%)', `${results.disagreePercent}%`],
    ['Persentase Partisipasi (%)', `${results.participationPercent}%`],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 36 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Rekapitulasi Hasil');

  const facultyRows = [
    ['Fakultas', 'Terdaftar (DPT)', 'Sudah Memilih', 'Belum Memilih', 'Partisipasi (%)'],
    ...facultyTurnout.map((f) => [
      f.faculty,
      f.total,
      f.voted,
      Math.max(0, f.total - f.voted),
      f.total > 0 ? `${Math.round((f.voted / f.total) * 10000) / 100}%` : '0%',
    ]),
  ];
  const wsFaculty = XLSX.utils.aoa_to_sheet(facultyRows);
  wsFaculty['!cols'] = [{ wch: 34 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsFaculty, 'Partisipasi Fakultas');

  const safePeriod = election.period.replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(wb, `Hasil_EVoting_BEM_Komputama_${safePeriod}.xlsx`);
}

export function exportResultsToPdf(
  election: ElectionData,
  candidate: CandidateData | null,
  results: ResultCalculationOutput,
  facultyTurnout: Array<{ faculty: string; total: number; voted: number }>,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 41, 74);
  doc.rect(0, 0, 210, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('KOMISI PEMILIHAN UMUM MAHASISWA (KPUM)', 14, 14);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('BERITA ACARA & REKAPITULASI E-VOTING BEM UNIVERSITAS KOMPUTAMA', 14, 21);
  doc.setFontSize(9);
  doc.text(`Periode ${election.period} · Dicetak pada ${new Date().toLocaleString('id-ID')}`, 14, 28);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Informasi Pemilihan & Pasangan Calon Tunggal', 14, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Pemilihan: ${election.title}`, 14, 51);
  doc.text(
    `Jadwal: ${election.startDate} (${election.startTime}) s.d. ${election.endDate} (${election.endTime})`,
    14,
    57,
  );
  if (candidate) {
    doc.text(
      `Paslon ${candidate.ballotNumber}: ${candidate.presidentName} (Calon Presiden) & ${candidate.vicePresidentName} (Calon Wakil Presiden)`,
      14,
      63,
    );
  }

  autoTable(doc, {
    startY: 70,
    head: [['Keterangan', 'Hasil']],
    body: [
      ['Total Pemilih Terdaftar', String(results.totalRegistered)],
      ['Total Partisipasi', String(results.totalVoted)],
      ['Suara Setuju', `${results.agreeVotes} (${results.agreePercent}%)`],
      ['Suara Tidak Setuju', `${results.disagreeVotes} (${results.disagreePercent}%)`],
      ['Tidak Menggunakan Hak Pilih', String(results.notVoted)],
      ['Persentase Partisipasi', `${results.participationPercent}%`],
      ['Status Penetapan Hasil', results.outcomeLabel],
    ],
    headStyles: { fillColor: [15, 41, 74], textColor: 255 },
    styles: { fontSize: 9.5, cellPadding: 3 },
  });

  const afterFirstTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 145;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Partisipasi Pemilih per Fakultas (Tanpa Identitas Suara)', 14, afterFirstTable + 10);

  autoTable(doc, {
    startY: afterFirstTable + 14,
    head: [['Fakultas', 'Terdaftar', 'Sudah Memilih', 'Belum Memilih', 'Partisipasi']],
    body: facultyTurnout.map((f) => [
      f.faculty,
      String(f.total),
      String(f.voted),
      String(Math.max(0, f.total - f.voted)),
      f.total > 0 ? `${Math.round((f.voted / f.total) * 10000) / 100}%` : '0%',
    ]),
    headStyles: { fillColor: [234, 88, 12], textColor: 255 },
    styles: { fontSize: 9, cellPadding: 2.5 },
  });

  const afterSecondTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const splitRule = doc.splitTextToSize(`Ketentuan Penetapan: ${election.ruleDescription}`, 182);
  doc.text(splitRule, 14, afterSecondTable + 10);

  const safePeriod = election.period.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Berita_Acara_EVoting_BEM_Komputama_${safePeriod}.pdf`);
}

export type UserRole = 'admin' | 'guru' | 'pending';

export interface SchoolSettings {
  schoolName: string;
  npsn: string;
  address: string;
  city: string;
  headmasterName: string;
  headmasterNip: string;
  academicYear: string;
  semester: '1' | '2';
  defaultKkm: number;
  updatedAt?: unknown;
  updatedBy: string;
}

export interface TeacherInvite {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'guru';
  nip: string;
  subjectNote: string;
  createdAt?: unknown;
  createdBy: string;
}

export interface TeacherProfile {
  uid: string;
  email: string;
  name: string;
  role: 'admin' | 'guru';
  nip: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassRoom {
  id: string;
  name: string;
  level: string;
  homeroomTeacherName: string;
  homeroomTeacherNip: string;
  academicYear: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdBy: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  group: 'A' | 'B' | 'C';
  kkm: number;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdBy: string;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
  classId: string;
  className: string;
  guardianName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdBy: string;
}

export interface ReportCard {
  id: string;
  studentId: string;
  classId: string;
  academicYear: string;
  semester: '1' | '2';
  sickDays: number;
  permitDays: number;
  absentDays: number;
  homeroomNote: string;
  extracurricular: string;
  status: 'draft' | 'final';
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedBy: string;
}

export interface GradeEntry {
  id: string;
  reportId: string;
  studentId: string;
  classId: string;
  subjectId: string;
  academicYear: string;
  semester: '1' | '2';
  formatif: number;
  sumatif: number;
  uas: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  description: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedBy: string;
}

export const SUBJECT_GROUP_LABELS: Record<'A' | 'B' | 'C', string> = {
  A: 'Kelompok A (Mata Pelajaran Umum)',
  B: 'Kelompok B (Mata Pelajaran Pilihan / Kejuruan)',
  C: 'Kelompok C (Muatan Lokal)',
};

export function sanitizeIdSegment(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_\-]/g, '-');
}

export function buildReportId(
  studentId: string,
  academicYear: string,
  semester: '1' | '2',
): string {
  const yearKey = sanitizeIdSegment(academicYear);
  return `${sanitizeIdSegment(studentId)}_${yearKey}_S${semester}`;
}

export function buildGradeId(reportId: string, subjectId: string): string {
  return `${sanitizeIdSegment(reportId)}_${sanitizeIdSegment(subjectId)}`;
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function calculateFinalScore(
  formatif: number,
  sumatif: number,
  uas: number,
): number {
  const f = clampScore(formatif);
  const s = clampScore(sumatif);
  const u = clampScore(uas);
  return Math.round(f * 0.3 + s * 0.3 + u * 0.4);
}

export function calculatePredicate(
  score: number,
  kkm: number,
): 'A' | 'B' | 'C' | 'D' {
  const s = clampScore(score);
  const k = clampScore(kkm);
  if (s >= 90) return 'A';
  if (s >= Math.max(k + 7, 80)) return 'B';
  if (s >= k) return 'C';
  return 'D';
}

export function generateCompetencyDescription(
  subjectName: string,
  predicate: 'A' | 'B' | 'C' | 'D',
): string {
  const mapel = subjectName.trim() || 'mata pelajaran ini';
  switch (predicate) {
    case 'A':
      return `Menunjukkan penguasaan materi yang sangat baik pada mata pelajaran ${mapel} serta konsisten menerapkan konsep dalam pemecahan masalah.`;
    case 'B':
      return `Menunjukkan penguasaan materi yang baik pada mata pelajaran ${mapel} dan mampu menyelesaikan tugas kompetensi inti dengan tepat.`;
    case 'C':
      return `Cukup menguasai kompetensi dasar pada mata pelajaran ${mapel}, namun perlu pendampingan latihan pada beberapa topik lanjutan.`;
    case 'D':
      return `Perlu bimbingan intensif dan remedial untuk mencapai ketuntasan minimal pada mata pelajaran ${mapel}.`;
  }
}

export function clampText(text: string, maxLength: number): string {
  return text.trim().slice(0, maxLength);
}

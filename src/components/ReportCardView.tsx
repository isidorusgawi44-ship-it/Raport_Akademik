import { useEffect, useMemo, useState } from 'react';
import { Check, Lock, Printer, Save } from 'lucide-react';
import {
  getReportCard,
  listGradesForStudent,
  saveReportCard,
} from '../services/academicService';
import {
  ClassRoom,
  GradeEntry,
  ReportCard,
  SchoolSettings,
  Student,
  SUBJECT_GROUP_LABELS,
  Subject,
} from '../types/academic';

interface ReportCardViewProps {
  uid: string;
  isAdmin: boolean;
  settings: SchoolSettings;
  classes: ClassRoom[];
  subjects: Subject[];
  students: Student[];
  initialClassId?: string;
  initialStudentId?: string;
}

export function ReportCardView({
  uid,
  isAdmin,
  settings,
  classes,
  subjects,
  students,
  initialClassId,
  initialStudentId,
}: ReportCardViewProps) {
  const [selectedClassId, setSelectedClassId] = useState(
    initialClassId || classes[0]?.id || '',
  );
  const [selectedStudentId, setSelectedStudentId] = useState(
    initialStudentId || '',
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === selectedClassId)
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    [students, selectedClassId],
  );

  useEffect(() => {
    if (initialClassId && classes.some((c) => c.id === initialClassId)) {
      setSelectedClassId(initialClassId);
    } else if (!selectedClassId && classes[0]) {
      setSelectedClassId(classes[0].id);
    }
  }, [initialClassId, classes, selectedClassId]);

  useEffect(() => {
    if (
      initialStudentId &&
      classStudents.some((s) => s.id === initialStudentId)
    ) {
      setSelectedStudentId(initialStudentId);
    } else if (!classStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(classStudents[0]?.id || '');
    }
  }, [initialStudentId, classStudents, selectedStudentId]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId],
  );

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || null,
    [classes, selectedClassId],
  );

  const [grades, setGrades] = useState<GradeEntry[]>([]);
  const [reportDoc, setReportDoc] = useState<ReportCard | null>(null);
  const [sickDays, setSickDays] = useState(0);
  const [permitDays, setPermitDays] = useState(0);
  const [absentDays, setAbsentDays] = useState(0);
  const [extracurricular, setExtracurricular] = useState('');
  const [homeroomNote, setHomeroomNote] = useState('');
  const [status, setStatus] = useState<'draft' | 'final'>('draft');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!selectedStudentId) {
        setGrades([]);
        setReportDoc(null);
        return;
      }
      setLoading(true);
      setSavedOk(false);
      try {
        const [studentGrades, card] = await Promise.all([
          listGradesForStudent(
            selectedStudentId,
            settings.academicYear,
            settings.semester,
          ),
          getReportCard(
            selectedStudentId,
            settings.academicYear,
            settings.semester,
          ),
        ]);
        if (cancelled) return;
        setGrades(studentGrades);
        setReportDoc(card);
        if (card) {
          setSickDays(card.sickDays);
          setPermitDays(card.permitDays);
          setAbsentDays(card.absentDays);
          setExtracurricular(card.extracurricular);
          setHomeroomNote(card.homeroomNote);
          setStatus(card.status);
        } else {
          setSickDays(0);
          setPermitDays(0);
          setAbsentDays(0);
          setExtracurricular('');
          setHomeroomNote('');
          setStatus('draft');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedStudentId, settings.academicYear, settings.semester]);

  const gradeBySubject = useMemo(() => {
    const map = new Map<string, GradeEntry>();
    for (const g of grades) {
      map.set(g.subjectId, g);
    }
    return map;
  }, [grades]);

  const groupedSubjects = useMemo(() => {
    const groups: Array<{ group: 'A' | 'B' | 'C'; items: Subject[] }> = [
      { group: 'A', items: [] },
      { group: 'B', items: [] },
      { group: 'C', items: [] },
    ];
    for (const sub of subjects) {
      const target = groups.find((g) => g.group === sub.group);
      if (target) target.items.push(sub);
    }
    return groups.filter((g) => g.items.length > 0);
  }, [subjects]);

  const averageScore = useMemo(() => {
    if (grades.length === 0) return '-';
    const total = grades.reduce((acc, g) => acc + g.finalScore, 0);
    return (total / grades.length).toFixed(1);
  }, [grades]);

  const isLockedForTeacher = reportDoc?.status === 'final' && !isAdmin;

  const handleSaveReportCard = async () => {
    if (!activeStudent || !activeClass || isLockedForTeacher) return;
    setSaving(true);
    setSavedOk(false);
    try {
      const saved = await saveReportCard(
        uid,
        {
          studentId: activeStudent.id,
          classId: activeClass.id,
          academicYear: settings.academicYear,
          semester: settings.semester,
          sickDays: Number(sickDays),
          permitDays: Number(permitDays),
          absentDays: Number(absentDays),
          homeroomNote,
          extracurricular,
          status,
        },
        Boolean(reportDoc),
      );
      setReportDoc(saved);
      setSavedOk(true);
    } finally {
      setSaving(false);
    }
  };

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Control Toolbar (Hidden on Print) */}
      <div className="no-print space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Cetak Raport Akademik
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Lengkapi absensi dan catatan wali kelas, lalu cetak raport resmi
              dalam format A4.
            </p>
          </div>
          <button
            type="button"
            disabled={!activeStudent}
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Cetak Raport (A4)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-slate-200 rounded-xl p-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Pilih Kelas
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {classes.length === 0 && (
                <option value="">Belum ada kelas</option>
              )}
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} — {cls.homeroomTeacherName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Pilih Siswa
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {classStudents.length === 0 && (
                <option value="">Belum ada siswa di kelas ini</option>
              )}
              {classStudents.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.nis} — {st.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Homeroom Teacher Editor */}
        {activeStudent && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Absensi &amp; Catatan Wali Kelas
                </h2>
                <p className="text-xs text-slate-500">
                  Data untuk {activeStudent.name} ({activeClass?.name})
                </p>
              </div>
              {isLockedForTeacher && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                  <Lock className="w-3.5 h-3.5" />
                  Terkunci (Final)
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sakit (hari)
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  disabled={isLockedForTeacher}
                  value={sickDays}
                  onChange={(e) => setSickDays(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Izin (hari)
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  disabled={isLockedForTeacher}
                  value={permitDays}
                  onChange={(e) => setPermitDays(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tanpa Keterangan
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  disabled={isLockedForTeacher}
                  value={absentDays}
                  onChange={(e) => setAbsentDays(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Status Rapor
                </label>
                <select
                  disabled={isLockedForTeacher}
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as 'draft' | 'final')
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                >
                  <option value="draft">Draft (Bisa Diedit)</option>
                  <option value="final">Final (Siap Cetak)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ekstrakurikuler
                </label>
                <input
                  type="text"
                  maxLength={400}
                  disabled={isLockedForTeacher}
                  placeholder="Contoh: Pramuka (Sangat Baik), Paskibra (Baik)"
                  value={extracurricular}
                  onChange={(e) => setExtracurricular(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Wali Kelas
                </label>
                <input
                  type="text"
                  maxLength={600}
                  disabled={isLockedForTeacher}
                  placeholder="Pertahankan semangat belajar dan kedisiplinan di semester berikutnya."
                  value={homeroomNote}
                  onChange={(e) => setHomeroomNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              {savedOk && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <Check className="w-3.5 h-3.5" />
                  Catatan raport disimpan
                </span>
              )}
              <button
                type="button"
                disabled={saving || isLockedForTeacher}
                onClick={handleSaveReportCard}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Menyimpan...' : 'Simpan Catatan & Absensi'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Printable Official A4 Report Card */}
      {!activeStudent || !activeClass ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-600 no-print">
          Pilih kelas dan siswa untuk menampilkan pratinjau Raport Akademik.
        </div>
      ) : loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500 no-print">
          Memuat data raport siswa...
        </div>
      ) : (
        <div className="print-only-container bg-white border border-slate-200 rounded-xl p-8 md:p-10 max-w-4xl mx-auto text-slate-900 space-y-6">
          {/* School Kop Surat */}
          <div className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Laporan Hasil Belajar Peserta Didik (Raport Akademik)
            </div>
            <h2 className="text-xl font-bold uppercase tracking-tight text-slate-900">
              {settings.schoolName}
            </h2>
            <p className="text-xs text-slate-600">
              NPSN: {settings.npsn || '-'} · {settings.address}
            </p>
          </div>

          {/* Student Identity Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 text-xs">
            <div className="flex min-w-0">
              <span className="w-36 text-slate-600 shrink-0">Nama Peserta Didik</span>
              <span className="font-semibold text-slate-900 min-w-0 break-words [overflow-wrap:anywhere]">
                : {activeStudent.name}
              </span>
            </div>
            <div className="flex min-w-0">
              <span className="w-32 text-slate-600 shrink-0">Kelas</span>
              <span className="font-semibold text-slate-900 min-w-0 break-words [overflow-wrap:anywhere]">
                : {activeClass.name}
              </span>
            </div>
            <div className="flex min-w-0">
              <span className="w-36 text-slate-600 shrink-0">NIS / NISN</span>
              <span className="font-mono tabular-nums text-slate-900 min-w-0 break-words [overflow-wrap:anywhere]">
                : {activeStudent.nis} / {activeStudent.nisn || '-'}
              </span>
            </div>
            <div className="flex min-w-0">
              <span className="w-32 text-slate-600 shrink-0">Tahun Ajaran</span>
              <span className="font-mono tabular-nums text-slate-900 min-w-0 break-words [overflow-wrap:anywhere]">
                : {settings.academicYear}
              </span>
            </div>
            <div className="flex min-w-0">
              <span className="w-36 text-slate-600 shrink-0">Orang Tua / Wali</span>
              <span className="text-slate-900 min-w-0 break-words [overflow-wrap:anywhere]">
                : {activeStudent.guardianName || '-'}
              </span>
            </div>
            <div className="flex min-w-0">
              <span className="w-32 text-slate-600 shrink-0">Semester</span>
              <span className="text-slate-900 min-w-0 break-words [overflow-wrap:anywhere]">
                : {settings.semester === '1' ? '1 (Ganjil)' : '2 (Genap)'}
              </span>
            </div>
          </div>

          {/* Grades Table */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-900">
              A. Capaian Hasil Belajar
            </h3>
            <table className="w-full max-w-full table-fixed border-collapse border border-slate-400 text-xs">
              <colgroup>
                <col className="w-[6%]" />
                <col className="w-[25%]" />
                <col className="w-[8%]" />
                <col className="w-[9%]" />
                <col className="w-[10%]" />
                <col className="w-[42%]" />
              </colgroup>
              <thead>
                <tr className="bg-slate-100 text-slate-900 font-semibold">
                  <th className="border border-slate-400 py-2 px-1.5 text-center break-words [overflow-wrap:anywhere]">
                    No
                  </th>
                  <th className="border border-slate-400 py-2 px-2.5 text-left break-words [overflow-wrap:anywhere]">
                    Mata Pelajaran
                  </th>
                  <th className="border border-slate-400 py-2 px-1.5 text-center break-words [overflow-wrap:anywhere]">
                    KKM
                  </th>
                  <th className="border border-slate-400 py-2 px-1.5 text-center break-words [overflow-wrap:anywhere]">
                    Nilai
                  </th>
                  <th className="border border-slate-400 py-2 px-1.5 text-center break-words [overflow-wrap:anywhere]">
                    Predikat
                  </th>
                  <th className="border border-slate-400 py-2 px-2.5 text-left break-words [overflow-wrap:anywhere]">
                    Capaian Kompetensi
                  </th>
                </tr>
              </thead>
              <tbody>
                {groupedSubjects.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="border border-slate-400 py-6 text-center text-slate-500"
                    >
                      Belum ada mata pelajaran terdaftar.
                    </td>
                  </tr>
                ) : (
                  groupedSubjects.map((grp) => (
                    <FragmentGroup
                      key={grp.group}
                      groupLabel={SUBJECT_GROUP_LABELS[grp.group]}
                      items={grp.items}
                      gradeBySubject={gradeBySubject}
                    />
                  ))
                )}
                <tr className="bg-slate-50 font-semibold">
                  <td
                    colSpan={3}
                    className="border border-slate-400 py-2 px-3 text-right"
                  >
                    Rata-rata Nilai Akademik
                  </td>
                  <td className="border border-slate-400 py-2 px-2 text-center font-mono tabular-nums">
                    {averageScore}
                  </td>
                  <td
                    colSpan={2}
                    className="border border-slate-400 py-2 px-3 text-slate-600 font-normal"
                  >
                    {grades.length} dari {subjects.length} mata pelajaran dinilai
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Extracurricular & Attendance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 print-avoid-break">
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                B. Ekstrakurikuler
              </h3>
              <div className="border border-slate-400 p-3 text-xs min-h-[76px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                {extracurricular.trim() || 'Tidak ada catatan ekstrakurikuler.'}
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                C. Ketidakhadiran
              </h3>
              <table className="w-full border-collapse border border-slate-400 text-xs">
                <tbody>
                  <tr>
                    <td className="border border-slate-400 py-1.5 px-3">
                      Sakit
                    </td>
                    <td className="border border-slate-400 py-1.5 px-3 w-24 text-right font-mono tabular-nums">
                      {sickDays} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 py-1.5 px-3">
                      Izin
                    </td>
                    <td className="border border-slate-400 py-1.5 px-3 text-right font-mono tabular-nums">
                      {permitDays} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 py-1.5 px-3">
                      Tanpa Keterangan
                    </td>
                    <td className="border border-slate-400 py-1.5 px-3 text-right font-mono tabular-nums">
                      {absentDays} hari
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Homeroom Note */}
          <div className="space-y-1.5 print-avoid-break">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-900">
              D. Catatan Wali Kelas
            </h3>
            <div className="border border-slate-400 p-3 text-xs min-h-[56px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {homeroomNote.trim() ||
                'Terus tingkatkan ketekunan belajar dan jaga sikap disiplin di sekolah maupun di rumah.'}
            </div>
          </div>

          {/* Signatures */}
          <div className="pt-4 grid grid-cols-3 gap-6 text-xs print-avoid-break">
            <div className="text-center space-y-16">
              <div>
                <div className="text-slate-600">Mengetahui,</div>
                <div className="font-medium">Orang Tua / Wali</div>
              </div>
              <div className="border-b border-slate-800 w-40 mx-auto pt-1">
                {activeStudent.guardianName || ''}
              </div>
            </div>

            <div className="text-center space-y-16">
              <div>
                <div className="text-slate-600">&nbsp;</div>
                <div className="font-medium">Wali Kelas {activeClass.name}</div>
              </div>
              <div>
                <div className="font-semibold underline">
                  {activeClass.homeroomTeacherName}
                </div>
                <div className="font-mono text-[11px] text-slate-600">
                  NIP. {activeClass.homeroomTeacherNip || '-'}
                </div>
              </div>
            </div>

            <div className="text-center space-y-16">
              <div>
                <div className="text-slate-600">
                  {settings.city}, {todayFormatted}
                </div>
                <div className="font-medium">Kepala Sekolah</div>
              </div>
              <div>
                <div className="font-semibold underline">
                  {settings.headmasterName}
                </div>
                <div className="font-mono text-[11px] text-slate-600">
                  NIP. {settings.headmasterNip || '-'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FragmentGroup({
  groupLabel,
  items,
  gradeBySubject,
}: {
  groupLabel: string;
  items: Subject[];
  gradeBySubject: Map<string, GradeEntry>;
}) {
  return (
    <>
      <tr className="bg-slate-50 font-semibold text-slate-800">
        <td colSpan={6} className="border border-slate-400 py-1.5 px-3">
          {groupLabel}
        </td>
      </tr>
      {items.map((sub, idx) => {
        const entry = gradeBySubject.get(sub.id);
        return (
          <tr key={sub.id} className="print-avoid-break">
            <td className="border border-slate-400 py-2 px-1.5 text-center align-top font-mono tabular-nums break-words [overflow-wrap:anywhere]">
              {idx + 1}
            </td>
            <td className="border border-slate-400 py-2 px-2.5 align-top font-medium whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {sub.name}
            </td>
            <td className="border border-slate-400 py-2 px-1.5 text-center align-top font-mono tabular-nums break-words [overflow-wrap:anywhere]">
              {sub.kkm}
            </td>
            <td className="border border-slate-400 py-2 px-1.5 text-center align-top font-mono tabular-nums font-semibold break-words [overflow-wrap:anywhere]">
              {entry ? entry.finalScore : '-'}
            </td>
            <td className="border border-slate-400 py-2 px-1.5 text-center align-top font-mono font-semibold break-words [overflow-wrap:anywhere]">
              {entry ? entry.predicate : '-'}
            </td>
            <td className="border border-slate-400 py-2 px-2.5 align-top leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {entry?.description || 'Nilai belum diisi oleh guru pengampu.'}
            </td>
          </tr>
        );
      })}
    </>
  );
}

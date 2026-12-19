import { useEffect, useMemo, useState } from 'react';
import { Check, Save, Sparkles } from 'lucide-react';
import {
  listGradesForClassSubject,
  saveGradeBatch,
} from '../services/academicService';
import {
  calculateFinalScore,
  calculatePredicate,
  clampScore,
  ClassRoom,
  generateCompetencyDescription,
  GradeEntry,
  SchoolSettings,
  Student,
  Subject,
} from '../types/academic';

interface GradeInputViewProps {
  uid: string;
  settings: SchoolSettings;
  classes: ClassRoom[];
  subjects: Subject[];
  students: Student[];
  initialClassId?: string;
}

interface EditableGradeRow {
  studentId: string;
  nis: string;
  studentName: string;
  formatif: number;
  sumatif: number;
  uas: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  description: string;
  existsAlready: boolean;
  dirty: boolean;
}

export function GradeInputView({
  uid,
  settings,
  classes,
  subjects,
  students,
  initialClassId,
}: GradeInputViewProps) {
  const [selectedClassId, setSelectedClassId] = useState(
    initialClassId || classes[0]?.id || '',
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    subjects[0]?.id || '',
  );
  const [rows, setRows] = useState<EditableGradeRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (initialClassId && classes.some((c) => c.id === initialClassId)) {
      setSelectedClassId(initialClassId);
    } else if (!selectedClassId && classes[0]) {
      setSelectedClassId(classes[0].id);
    }
  }, [initialClassId, classes, selectedClassId]);

  useEffect(() => {
    if (!selectedSubjectId && subjects[0]) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId]);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) || null,
    [subjects, selectedSubjectId],
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === selectedClassId)
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    [students, selectedClassId],
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!selectedClassId || !selectedSubjectId || !activeSubject) {
        setRows([]);
        return;
      }
      setLoading(true);
      setSavedFeedback(false);
      try {
        const existingGrades = await listGradesForClassSubject(
          selectedClassId,
          selectedSubjectId,
          settings.academicYear,
          settings.semester,
        );
        if (cancelled) return;
        const map = new Map<string, GradeEntry>();
        for (const g of existingGrades) {
          map.set(g.studentId, g);
        }

        const nextRows: EditableGradeRow[] = classStudents.map((st) => {
          const found = map.get(st.id);
          if (found) {
            return {
              studentId: st.id,
              nis: st.nis,
              studentName: st.name,
              formatif: found.formatif,
              sumatif: found.sumatif,
              uas: found.uas,
              finalScore: found.finalScore,
              predicate: found.predicate,
              description: found.description,
              existsAlready: true,
              dirty: false,
            };
          }
          const initialFinal = 0;
          return {
            studentId: st.id,
            nis: st.nis,
            studentName: st.name,
            formatif: 0,
            sumatif: 0,
            uas: 0,
            finalScore: initialFinal,
            predicate: calculatePredicate(initialFinal, activeSubject.kkm),
            description: '',
            existsAlready: false,
            dirty: false,
          };
        });
        setRows(nextRows);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [
    selectedClassId,
    selectedSubjectId,
    settings.academicYear,
    settings.semester,
    classStudents,
    activeSubject,
  ]);

  const updateRowScore = (
    studentId: string,
    field: 'formatif' | 'sumatif' | 'uas',
    rawVal: string,
  ) => {
    if (!activeSubject) return;
    const val = clampScore(rawVal === '' ? 0 : Number(rawVal));
    setSavedFeedback(false);
    setRows((prev) =>
      prev.map((row) => {
        if (row.studentId !== studentId) return row;
        const updated = { ...row, [field]: val, dirty: true };
        const finalScore = calculateFinalScore(
          updated.formatif,
          updated.sumatif,
          updated.uas,
        );
        const predicate = calculatePredicate(finalScore, activeSubject.kkm);
        return {
          ...updated,
          finalScore,
          predicate,
        };
      }),
    );
  };

  const updateRowDescription = (studentId: string, description: string) => {
    setSavedFeedback(false);
    setRows((prev) =>
      prev.map((row) =>
        row.studentId === studentId ? { ...row, description, dirty: true } : row,
      ),
    );
  };

  const handleAutoDescriptions = () => {
    if (!activeSubject) return;
    setSavedFeedback(false);
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        description: generateCompetencyDescription(
          activeSubject.name,
          row.predicate,
        ),
        dirty: true,
      })),
    );
  };

  const dirtyCount = rows.filter((r) => r.dirty).length;

  const handleSaveAll = async () => {
    if (!selectedClassId || !selectedSubjectId) return;
    const toSave = rows.filter((r) => r.dirty);
    if (toSave.length === 0) return;

    setSaving(true);
    try {
      await saveGradeBatch(
        uid,
        toSave.map((r) => ({
          studentId: r.studentId,
          classId: selectedClassId,
          subjectId: selectedSubjectId,
          academicYear: settings.academicYear,
          semester: settings.semester,
          formatif: r.formatif,
          sumatif: r.sumatif,
          uas: r.uas,
          finalScore: r.finalScore,
          predicate: r.predicate,
          description:
            r.description ||
            generateCompetencyDescription(
              activeSubject?.name || '',
              r.predicate,
            ),
          existsAlready: r.existsAlready,
        })),
      );
      setRows((prev) =>
        prev.map((r) => (r.dirty ? { ...r, existsAlready: true, dirty: false } : r)),
      );
      setSavedFeedback(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Input Nilai Akademik
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Bobot otomatis: Formatif 30% · Sumatif 30% · UAS 40% · KKM Mapel{' '}
            <span className="font-mono tabular-nums font-medium text-slate-700">
              {activeSubject ? activeSubject.kkm : settings.defaultKkm}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={handleAutoDescriptions}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Isi Deskripsi Otomatis
          </button>
          <button
            type="button"
            disabled={saving || dirtyCount === 0}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {savedFeedback && dirtyCount === 0 ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {saving
              ? 'Menyimpan...'
              : dirtyCount > 0
                ? `Simpan Nilai (${dirtyCount})`
                : savedFeedback
                  ? 'Tersimpan'
                  : 'Simpan Nilai'}
          </button>
        </div>
      </div>

      {/* Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Pilih Kelas
          </label>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
          >
            {classes.length === 0 && <option value="">Belum ada kelas</option>}
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} — {cls.homeroomTeacherName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Pilih Mata Pelajaran
          </label>
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
          >
            {subjects.length === 0 && (
              <option value="">Belum ada mata pelajaran</option>
            )}
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                [{sub.code}] {sub.name} (KKM {sub.kkm})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grade Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-10 bg-slate-100 rounded animate-pulse"
              />
            ))}
          </div>
        ) : classes.length === 0 || subjects.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            Lengkapi data Kelas dan Mata Pelajaran terlebih dahulu sebelum
            mengisi nilai.
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            Belum ada siswa di kelas ini. Tambahkan siswa di menu{' '}
            <strong className="font-semibold text-slate-900">Data Siswa</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 w-24">NIS</th>
                  <th className="py-3 px-4 min-w-[180px]">Nama Siswa</th>
                  <th className="py-3 px-3 w-24 text-right">Formatif</th>
                  <th className="py-3 px-3 w-24 text-right">Sumatif</th>
                  <th className="py-3 px-3 w-24 text-right">UAS</th>
                  <th className="py-3 px-3 w-24 text-right">Akhir</th>
                  <th className="py-3 px-3 w-20 text-center">Predikat</th>
                  <th className="py-3 px-4 min-w-[260px]">
                    Capaian Kompetensi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {rows.map((row) => {
                  const belowKkm =
                    activeSubject && row.finalScore < activeSubject.kkm;
                  return (
                    <tr
                      key={row.studentId}
                      className={`transition-colors ${
                        row.dirty ? 'bg-blue-50/30' : 'hover:bg-slate-50/60'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-500">
                        {row.nis}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {row.studentName}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={row.formatif}
                          onChange={(e) =>
                            updateRowScore(
                              row.studentId,
                              'formatif',
                              e.target.value,
                            )
                          }
                          className="w-20 px-2 py-1.5 text-sm text-right font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-900"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={row.sumatif}
                          onChange={(e) =>
                            updateRowScore(
                              row.studentId,
                              'sumatif',
                              e.target.value,
                            )
                          }
                          className="w-20 px-2 py-1.5 text-sm text-right font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-900"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={row.uas}
                          onChange={(e) =>
                            updateRowScore(
                              row.studentId,
                              'uas',
                              e.target.value,
                            )
                          }
                          className="w-20 px-2 py-1.5 text-sm text-right font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-900"
                        />
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold ${
                          belowKkm ? 'text-red-700' : 'text-slate-900'
                        }`}
                      >
                        {row.finalScore}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-800">
                        {row.predicate}
                        {belowKkm && (
                          <span className="block text-[10px] font-sans font-normal text-red-700">
                            Remedial
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-4">
                        <input
                          type="text"
                          maxLength={500}
                          placeholder="Deskripsi capaian kompetensi..."
                          value={row.description}
                          onChange={(e) =>
                            updateRowDescription(row.studentId, e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-900"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

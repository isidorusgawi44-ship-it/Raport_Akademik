import { ArrowRight, DatabaseZap } from 'lucide-react';
import { ClassRoom, SchoolSettings, Student, Subject } from '../types/academic';

export type NavTab =
  | 'overview'
  | 'grades'
  | 'students'
  | 'master'
  | 'report'
  | 'settings';

interface OverviewViewProps {
  settings: SchoolSettings;
  classes: ClassRoom[];
  subjects: Subject[];
  students: Student[];
  isAdmin: boolean;
  seeding: boolean;
  onSeedDemo: () => Promise<void>;
  onNavigate: (tab: NavTab, classId?: string) => void;
}

export function OverviewView({
  settings,
  classes,
  subjects,
  students,
  isAdmin,
  seeding,
  onSeedDemo,
  onNavigate,
}: OverviewViewProps) {
  const studentsByClass = classes.map((cls) => ({
    ...cls,
    count: students.filter((s) => s.classId === cls.id).length,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            {settings.schoolName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            NPSN {settings.npsn || '-'} · Tahun Ajaran {settings.academicYear} ·
            Semester {settings.semester === '1' ? 'Ganjil' : 'Genap'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isAdmin && classes.length === 0 && subjects.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedDemo}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <DatabaseZap className="w-3.5 h-3.5" />
              {seeding ? 'Memuat...' : 'Muat Data Contoh'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('grades')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Mulai Input Nilai
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4-column stat strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Total Rombongan Belajar
          </div>
          <div className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {classes.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Kelas aktif</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Total Peserta Didik
          </div>
          <div className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {students.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Siswa terdaftar</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Mata Pelajaran
          </div>
          <div className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {subjects.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Kelompok A · B · C
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">KKM Acuan</div>
          <div className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {settings.defaultKkm}
          </div>
          <div className="text-xs text-slate-500 mt-1">Skala 0 – 100</div>
        </div>
      </div>

      {/* Class Overview Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Daftar Kelas &amp; Wali Kelas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih kelas untuk langsung mengisi nilai mata pelajaran atau
              mencetak raport siswa.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('master')}
            className="text-xs font-medium text-blue-900 hover:underline cursor-pointer whitespace-nowrap"
          >
            Kelola Kelas
          </button>
        </div>

        {studentsByClass.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Belum ada data kelas yang terdaftar pada tahun ajaran ini.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('master')}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                Tambah Kelas Pertama
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Kelas</th>
                  <th className="py-3 px-4">Tingkat</th>
                  <th className="py-3 px-4">Wali Kelas</th>
                  <th className="py-3 px-4 text-right">Jumlah Siswa</th>
                  <th className="py-3 px-6 text-right">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {studentsByClass.map((cls) => (
                  <tr
                    key={cls.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-6 font-medium text-slate-900">
                      {cls.name}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{cls.level}</td>
                    <td className="py-3 px-4 text-slate-700">
                      <div>{cls.homeroomTeacherName}</div>
                      {cls.homeroomTeacherNip && (
                        <div className="text-xs text-slate-400 font-mono tabular-nums">
                          NIP {cls.homeroomTeacherNip}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {cls.count}
                    </td>
                    <td className="py-3 px-6 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate('grades', cls.id)}
                        className="text-xs font-medium text-blue-900 hover:underline cursor-pointer"
                      >
                        Input Nilai
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('report', cls.id)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
                      >
                        Cetak Raport
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

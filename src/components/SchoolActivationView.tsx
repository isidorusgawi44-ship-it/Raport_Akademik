import { useState, FormEvent } from 'react';
import { Building2, CheckCircle2 } from 'lucide-react';
import { SchoolSettings } from '../types/academic';

interface SchoolActivationViewProps {
  onActivate: (
    settings: Omit<SchoolSettings, 'updatedAt' | 'updatedBy'>,
    loadDemoData: boolean,
  ) => Promise<void>;
  isAdmin: boolean;
  onSignOut: () => Promise<void>;
}

export function SchoolActivationView({
  onActivate,
  isAdmin,
  onSignOut,
}: SchoolActivationViewProps) {
  const [schoolName, setSchoolName] = useState('SMA Negeri 1 Nusantara');
  const [npsn, setNpsn] = useState('20109988');
  const [city, setCity] = useState('Jakarta');
  const [address, setAddress] = useState(
    'Jl. Pendidikan No. 12, Kec. Menteng',
  );
  const [headmasterName, setHeadmasterName] = useState(
    'Drs. Bambang Suryono, M.Pd.',
  );
  const [headmasterNip, setHeadmasterNip] = useState('196908141994031005');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [semester, setSemester] = useState<'1' | '2'>('1');
  const [defaultKkm, setDefaultKkm] = useState(75);
  const [loadDemo, setLoadDemo] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 space-y-4">
          <h1 className="text-lg font-semibold text-slate-900">
            Sekolah Belum Diaktivasi
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Pengaturan awal identitas sekolah dan tahun ajaran belum selesai
            diisi oleh Administrator. Silakan hubungi Administrator Anda.
          </p>
          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!/^[0-9]{4}\/[0-9]{4}$/.test(academicYear.trim())) {
      setErrorMsg('Format Tahun Ajaran harus YYYY/YYYY, contoh: 2025/2026.');
      return;
    }
    setSubmitting(true);
    try {
      await onActivate(
        {
          schoolName,
          npsn,
          address,
          city,
          headmasterName,
          headmasterNip,
          academicYear: academicYear.trim(),
          semester,
          defaultKkm: Number(defaultKkm),
        },
        loadDemo,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan aktivasi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6 flex items-center justify-center">
      <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-5">
          <div className="p-2.5 rounded-lg bg-blue-50 text-blue-900 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-slate-900">
              Aktivasi Awal Sistem Raport Akademik
            </h1>
            <p className="text-sm text-slate-600">
              Lengkapi identitas sekolah dan periode tahun ajaran aktif sebelum
              mulai mengelola data siswa dan nilai.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Satuan Pendidikan / Sekolah
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                NPSN (Angka)
              </label>
              <input
                type="text"
                maxLength={20}
                value={npsn}
                onChange={(e) =>
                  setNpsn(e.target.value.replace(/[^0-9]/g, ''))
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kota / Kabupaten (untuk tanggal rapor)
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Alamat Lengkap Sekolah
              </label>
              <input
                type="text"
                maxLength={240}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Kepala Sekolah
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={headmasterName}
                onChange={(e) => setHeadmasterName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                NIP Kepala Sekolah
              </label>
              <input
                type="text"
                maxLength={30}
                value={headmasterNip}
                onChange={(e) => setHeadmasterNip(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tahun Ajaran Aktif
              </label>
              <input
                type="text"
                required
                placeholder="2025/2026"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value as '1' | '2')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                >
                  <option value="1">1 (Ganjil)</option>
                  <option value="2">2 (Genap)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  KKM Standar
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={defaultKkm}
                  onChange={(e) => setDefaultKkm(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                />
              </div>
            </div>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={loadDemo}
              onChange={(e) => setLoadDemo(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-900 focus:ring-blue-900"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              <strong className="font-semibold text-slate-900">
                Muat data awal contoh
              </strong>{' '}
              — otomatis menambahkan 2 kelas (X-A, XI-A), 5 mata pelajaran, dan
              3 siswa contoh agar siap diuji. Data contoh bisa diubah atau
              dihapus kapan saja.
            </span>
          </label>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Keluar akun
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Menyimpan...' : 'Aktifkan Sistem Raport'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

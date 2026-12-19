import { BookOpenCheck, LogIn, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { User } from 'firebase/auth';
import { UserRole } from '../types/academic';

interface LoginScreenProps {
  user: User | null;
  role: UserRole;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRefreshRole: () => Promise<void>;
}

export function LoginScreen({
  user,
  role,
  authError,
  onSignIn,
  onSignOut,
  onRefreshRole,
}: LoginScreenProps) {
  if (user && role === 'pending') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex p-2.5 rounded-lg bg-amber-50 text-amber-700">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-semibold text-slate-900">
              Menunggu Aktivasi Akses Guru
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Akun Google Anda sudah terhubung, namun email ini belum
              didaftarkan oleh Administrator sekolah.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1 text-sm">
            <div className="text-xs text-slate-500">Email terverifikasi</div>
            <div className="font-mono text-slate-900 break-all">
              {user.email || '-'}
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Minta Administrator untuk menambahkan email di atas melalui menu{' '}
            <strong className="font-medium text-slate-700">
              Pengaturan &amp; Guru
            </strong>
            , lalu klik tombol periksa ulang di bawah.
          </p>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onRefreshRole}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Periksa Akses
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="md:col-span-7 p-8 md:p-10 flex flex-col justify-between space-y-8 border-b md:border-b-0 md:border-r border-slate-200">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2.5 text-blue-900">
              <BookOpenCheck className="w-6 h-6" />
              <span className="text-base font-semibold tracking-tight">
                Raport Akademik
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-semibold text-slate-900 tracking-tight leading-snug text-balance">
              Sistem Pengelolaan Nilai &amp; Rapor Sekolah Terpadu
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-md">
              Kelola data siswa, kelas, mata pelajaran, rekap nilai formatif dan
              sumatif, kehadiran wali kelas, hingga cetak raport resmi ukuran A4
              dalam satu ruang kerja.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Penilaian</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                Formatif · UAS
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Rapor Resmi</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                Siap Cetak A4
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Hak Akses</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                Admin · Guru
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 p-8 md:p-10 flex flex-col justify-center bg-slate-50/60 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-slate-900">
              Masuk ke Ruang Kerja
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Gunakan akun Google resmi Administrator atau Guru yang telah
              terdaftar.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={onSignIn}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Masuk dengan Google
          </button>

          <p className="text-xs text-slate-500 leading-relaxed">
            Koneksi data terenkripsi langsung ke database sekolah tanpa perlu
            konfigurasi manual server.
          </p>
        </div>
      </div>
    </div>
  );
}

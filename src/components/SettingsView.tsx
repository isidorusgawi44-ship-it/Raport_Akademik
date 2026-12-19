import { FormEvent, useEffect, useState } from 'react';
import { Check, Plus, Trash2, UserPlus } from 'lucide-react';
import {
  deleteTeacherInvite,
  listActiveTeachers,
  listTeacherInvites,
  saveSchoolSettings,
  saveTeacherInvite,
} from '../services/academicService';
import {
  SchoolSettings,
  TeacherInvite,
  TeacherProfile,
} from '../types/academic';

interface SettingsViewProps {
  uid: string;
  isAdmin: boolean;
  settings: SchoolSettings;
  onSettingsUpdated: () => Promise<void>;
}

export function SettingsView({
  uid,
  isAdmin,
  settings,
  onSettingsUpdated,
}: SettingsViewProps) {
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [npsn, setNpsn] = useState(settings.npsn);
  const [city, setCity] = useState(settings.city);
  const [address, setAddress] = useState(settings.address);
  const [headmasterName, setHeadmasterName] = useState(settings.headmasterName);
  const [headmasterNip, setHeadmasterNip] = useState(settings.headmasterNip);
  const [academicYear, setAcademicYear] = useState(settings.academicYear);
  const [semester, setSemester] = useState<'1' | '2'>(settings.semester);
  const [defaultKkm, setDefaultKkm] = useState(settings.defaultKkm);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [settingsErr, setSettingsErr] = useState<string | null>(null);

  // Teacher invite state
  const [invites, setInvites] = useState<TeacherInvite[]>([]);
  const [activeTeachers, setActiveTeachers] = useState<TeacherProfile[]>([]);
  const [invEmail, setInvEmail] = useState('');
  const [invName, setInvName] = useState('');
  const [invNip, setInvNip] = useState('');
  const [invRole, setInvRole] = useState<'guru' | 'admin'>('guru');
  const [invNote, setInvNote] = useState('');
  const [savingInvite, setSavingInvite] = useState(false);
  const [inviteErr, setInviteErr] = useState<string | null>(null);

  useEffect(() => {
    setSchoolName(settings.schoolName);
    setNpsn(settings.npsn);
    setCity(settings.city);
    setAddress(settings.address);
    setHeadmasterName(settings.headmasterName);
    setHeadmasterNip(settings.headmasterNip);
    setAcademicYear(settings.academicYear);
    setSemester(settings.semester);
    setDefaultKkm(settings.defaultKkm);
  }, [settings]);

  const loadTeachers = async () => {
    if (!isAdmin) return;
    const [inv, act] = await Promise.all([
      listTeacherInvites(),
      listActiveTeachers(),
    ]);
    setInvites(inv);
    setActiveTeachers(act);
  };

  useEffect(() => {
    loadTeachers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsErr(null);
    setSavedOk(false);
    if (!/^[0-9]{4}\/[0-9]{4}$/.test(academicYear.trim())) {
      setSettingsErr('Format Tahun Ajaran harus YYYY/YYYY, contoh 2025/2026.');
      return;
    }
    setSavingSettings(true);
    try {
      await saveSchoolSettings(
        uid,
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
        false,
      );
      await onSettingsUpdated();
      setSavedOk(true);
    } catch (err) {
      setSettingsErr(
        err instanceof Error ? err.message : 'Gagal memperbarui pengaturan.',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddInvite = async (e: FormEvent) => {
    e.preventDefault();
    setInviteErr(null);
    const emailClean = invEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
      setInviteErr('Masukkan alamat email Google yang valid.');
      return;
    }
    setSavingInvite(true);
    try {
      const exists = invites.some((i) => i.email === emailClean);
      await saveTeacherInvite(
        uid,
        {
          email: emailClean,
          name: invName,
          role: invRole,
          nip: invNip,
          subjectNote: invNote,
        },
        exists,
      );
      setInvEmail('');
      setInvName('');
      setInvNip('');
      setInvNote('');
      await loadTeachers();
    } catch (err) {
      setInviteErr(
        err instanceof Error ? err.message : 'Gagal menyimpan undangan guru.',
      );
    } finally {
      setSavingInvite(false);
    }
  };

  const handleRemoveInvite = async (email: string) => {
    await deleteTeacherInvite(email);
    await loadTeachers();
  };

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h1 className="text-lg font-semibold text-slate-900">
          Profil Sekolah Aktif
        </h1>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Nama Sekolah</dt>
            <dd className="font-medium text-slate-900 mt-0.5">
              {settings.schoolName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">NPSN</dt>
            <dd className="font-mono tabular-nums text-slate-900 mt-0.5">
              {settings.npsn || '-'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Kepala Sekolah</dt>
            <dd className="text-slate-900 mt-0.5">{settings.headmasterName}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Periode Aktif</dt>
            <dd className="text-slate-900 mt-0.5">
              {settings.academicYear} · Semester{' '}
              {settings.semester === '1' ? 'Ganjil' : 'Genap'}
            </dd>
          </div>
        </dl>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* School Settings */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4">
          <h1 className="text-lg font-semibold text-slate-900">
            Pengaturan Identitas Sekolah &amp; Semester
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Perubahan di sini langsung memengaruhi kop surat raport dan periode
            penilaian aktif.
          </p>
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Sekolah
              </label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NPSN
              </label>
              <input
                type="text"
                value={npsn}
                onChange={(e) =>
                  setNpsn(e.target.value.replace(/[^0-9]/g, ''))
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kota / Kabupaten
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Sekolah
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kepala Sekolah
              </label>
              <input
                type="text"
                required
                value={headmasterName}
                onChange={(e) => setHeadmasterName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP Kepala Sekolah
              </label>
              <input
                type="text"
                value={headmasterNip}
                onChange={(e) => setHeadmasterNip(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tahun Ajaran
              </label>
              <input
                type="text"
                required
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value as '1' | '2')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="1">1 (Ganjil)</option>
                  <option value="2">2 (Genap)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  KKM Default
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={defaultKkm}
                  onChange={(e) => setDefaultKkm(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {settingsErr && (
            <div className="text-xs text-red-600">{settingsErr}</div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            {savedOk && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="w-3.5 h-3.5" />
                Pengaturan tersimpan
              </span>
            )}
            <button
              type="submit"
              disabled={savingSettings}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>
      </div>

      {/* Teacher Invites */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4 flex items-start gap-3">
          <UserPlus className="w-5 h-5 text-blue-900 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Kelola Akses Guru &amp; Wali Kelas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftarkan email akun Google guru agar mereka dapat langsung masuk
              untuk mengisi nilai dan mencatat absensi raport.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddInvite}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Email Google Guru
            </label>
            <input
              type="email"
              required
              placeholder="guru@sekolah.sch.id"
              value={invEmail}
              onChange={(e) => setInvEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              placeholder="Nama & gelar"
              value={invName}
              onChange={(e) => setInvName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              NIP
            </label>
            <input
              type="text"
              placeholder="Opsional"
              value={invNip}
              onChange={(e) => setInvNip(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Peran
            </label>
            <select
              value={invRole}
              onChange={(e) => setInvRole(e.target.value as 'guru' | 'admin')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="guru">Guru</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingInvite}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Daftarkan
            </button>
          </div>
        </form>

        {inviteErr && <div className="text-xs text-red-600">{inviteErr}</div>}

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Email</th>
                <th className="py-2.5 px-4">Nama</th>
                <th className="py-2.5 px-4">NIP</th>
                <th className="py-2.5 px-4">Peran</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {invites.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-6 text-center text-xs text-slate-500"
                  >
                    Belum ada undangan guru tambahan.
                  </td>
                </tr>
              ) : (
                invites.map((inv) => {
                  const isActive = activeTeachers.some(
                    (t) => t.email === inv.email,
                  );
                  return (
                    <tr key={inv.id}>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-700">
                        {inv.email}
                      </td>
                      <td className="py-2.5 px-4 text-slate-900">{inv.name}</td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-500">
                        {inv.nip || '-'}
                      </td>
                      <td className="py-2.5 px-4 text-xs capitalize text-slate-700">
                        {inv.role}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {isActive ? 'Aktif' : 'Menunggu login'}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveInvite(inv.email)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label={`Hapus ${inv.email}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

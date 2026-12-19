import { FormEvent, useMemo, useState } from 'react';
import { FileText, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  createStudent,
  deleteStudent,
  updateStudent,
} from '../services/academicService';
import { ClassRoom, Student } from '../types/academic';

interface StudentsViewProps {
  uid: string;
  isAdmin: boolean;
  classes: ClassRoom[];
  students: Student[];
  onRefresh: () => Promise<void>;
  onOpenReport: (studentId: string, classId: string) => void;
}

export function StudentsView({
  uid,
  isAdmin,
  classes,
  students,
  onRefresh,
  onOpenReport,
}: StudentsViewProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [nis, setNis] = useState('');
  const [nisn, setNisn] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'L' | 'P'>('L');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [guardianName, setGuardianName] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClassId !== 'all' && s.classId !== selectedClassId) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q)
      );
    });
  }, [students, selectedClassId, searchQuery]);

  const openNewModal = () => {
    setEditingStudent(null);
    setNis('');
    setNisn('');
    setName('');
    setGender('L');
    setClassId(
      selectedClassId !== 'all' ? selectedClassId : classes[0]?.id || '',
    );
    setGuardianName('');
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (st: Student) => {
    setEditingStudent(st);
    setNis(st.nis);
    setNisn(st.nisn);
    setName(st.name);
    setGender(st.gender);
    setClassId(st.classId);
    setGuardianName(st.guardianName);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const chosenClass = classes.find((c) => c.id === classId);
    if (!chosenClass) {
      setErrorMsg('Pilih kelas yang valid terlebih dahulu.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        nis,
        nisn,
        name,
        gender,
        classId: chosenClass.id,
        className: chosenClass.name,
        guardianName,
      };
      if (editingStudent) {
        await updateStudent(editingStudent.id, payload);
      } else {
        await createStudent(uid, payload);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan data siswa.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (st: Student) => {
    setSaving(true);
    try {
      await deleteStudent(st.id);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Data Peserta Didik
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Daftar induk siswa beserta penempatan kelas dan data orang tua/wali.
          </p>
        </div>

        <button
          type="button"
          disabled={classes.length === 0}
          onClick={openNewModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Siswa
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari nama siswa, NIS, atau NISN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
          />
        </div>
        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg sm:w-56 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
        >
          <option value="all">Semua Kelas ({students.length})</option>
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              Kelas {cls.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {classes.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            Tambahkan data Kelas terlebih dahulu di menu{' '}
            <strong className="font-semibold text-slate-900">
              Kelas &amp; Mapel
            </strong>{' '}
            sebelum mendaftarkan siswa.
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm text-slate-600">
              {students.length === 0
                ? 'Belum ada data siswa yang ditambahkan.'
                : 'Tidak ada siswa yang sesuai dengan filter pencarian.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6 w-28">NIS</th>
                  <th className="py-3 px-4 w-32">NISN</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4 w-16">L/P</th>
                  <th className="py-3 px-4 w-24">Kelas</th>
                  <th className="py-3 px-4">Orang Tua / Wali</th>
                  <th className="py-3 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStudents.map((st) => (
                  <tr
                    key={st.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-6 font-mono tabular-nums text-xs text-slate-700">
                      {st.nis}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500">
                      {st.nisn || '-'}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {st.name}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{st.gender}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {st.className}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {st.guardianName || '-'}
                    </td>
                    <td className="py-3 px-6 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => onOpenReport(st.id, st.classId)}
                        title="Lihat Raport"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline mr-2 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Raport
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(st)}
                        aria-label={`Ubah ${st.name}`}
                        className="p-1.5 text-slate-500 hover:text-blue-900 rounded cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDelete(st)}
                          aria-label={`Hapus ${st.name}`}
                          className="p-1.5 text-slate-500 hover:text-red-600 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                {editingStudent ? 'Ubah Data Siswa' : 'Tambah Siswa Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NIS
                  </label>
                  <input
                    type="text"
                    required
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NISN
                  </label>
                  <input
                    type="text"
                    value={nisn}
                    onChange={(e) => setNisn(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'L' | 'P')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kelas
                  </label>
                  <select
                    required
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="" disabled>
                      Pilih kelas
                    </option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Orang Tua / Wali
                </label>
                <input
                  type="text"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {errorMsg && (
                <div className="text-xs text-red-600">{errorMsg}</div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

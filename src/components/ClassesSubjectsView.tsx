import { FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  createClassRoom,
  createSubject,
  deleteClassRoom,
  deleteSubject,
  updateClassRoom,
  updateSubject,
} from '../services/academicService';
import {
  ClassRoom,
  SchoolSettings,
  SUBJECT_GROUP_LABELS,
  Subject,
} from '../types/academic';

interface ClassesSubjectsViewProps {
  uid: string;
  isAdmin: boolean;
  settings: SchoolSettings;
  classes: ClassRoom[];
  subjects: Subject[];
  onRefresh: () => Promise<void>;
}

export function ClassesSubjectsView({
  uid,
  isAdmin,
  settings,
  classes,
  subjects,
  onRefresh,
}: ClassesSubjectsViewProps) {
  const [subTab, setSubTab] = useState<'classes' | 'subjects'>('classes');

  // Class modal state
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [clsName, setClsName] = useState('');
  const [clsLevel, setClsLevel] = useState('Kelas X');
  const [clsHomeroom, setClsHomeroom] = useState('');
  const [clsHomeroomNip, setClsHomeroomNip] = useState('');
  const [clsYear, setClsYear] = useState(settings.academicYear);

  // Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subGroup, setSubGroup] = useState<'A' | 'B' | 'C'>('A');
  const [subKkm, setSubKkm] = useState(settings.defaultKkm);
  const [subOrder, setSubOrder] = useState(1);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openNewClass = () => {
    setEditingClass(null);
    setClsName('');
    setClsLevel('Kelas X');
    setClsHomeroom('');
    setClsHomeroomNip('');
    setClsYear(settings.academicYear);
    setErrorMsg(null);
    setClassModalOpen(true);
  };

  const openEditClass = (cls: ClassRoom) => {
    setEditingClass(cls);
    setClsName(cls.name);
    setClsLevel(cls.level);
    setClsHomeroom(cls.homeroomTeacherName);
    setClsHomeroomNip(cls.homeroomTeacherNip);
    setClsYear(cls.academicYear);
    setErrorMsg(null);
    setClassModalOpen(true);
  };

  const handleSaveClass = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!/^[0-9]{4}\/[0-9]{4}$/.test(clsYear.trim())) {
      setErrorMsg('Tahun ajaran harus berformat YYYY/YYYY, contoh 2025/2026.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: clsName,
        level: clsLevel,
        homeroomTeacherName: clsHomeroom,
        homeroomTeacherNip: clsHomeroomNip,
        academicYear: clsYear.trim(),
      };
      if (editingClass) {
        await updateClassRoom(editingClass.id, payload);
      } else {
        await createClassRoom(uid, payload);
      }
      setClassModalOpen(false);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan kelas.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClass = async (cls: ClassRoom) => {
    setSaving(true);
    try {
      await deleteClassRoom(cls.id);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const openNewSubject = () => {
    setEditingSubject(null);
    setSubCode('');
    setSubName('');
    setSubGroup('A');
    setSubKkm(settings.defaultKkm);
    setSubOrder(subjects.length + 1);
    setErrorMsg(null);
    setSubjectModalOpen(true);
  };

  const openEditSubject = (sub: Subject) => {
    setEditingSubject(sub);
    setSubCode(sub.code);
    setSubName(sub.name);
    setSubGroup(sub.group);
    setSubKkm(sub.kkm);
    setSubOrder(sub.order);
    setErrorMsg(null);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const payload = {
        code: subCode,
        name: subName,
        group: subGroup,
        kkm: Number(subKkm),
        order: Number(subOrder),
      };
      if (editingSubject) {
        await updateSubject(editingSubject.id, payload);
      } else {
        await createSubject(uid, payload);
      }
      setSubjectModalOpen(false);
      await onRefresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan mata pelajaran.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubject = async (sub: Subject) => {
    setSaving(true);
    try {
      await deleteSubject(sub.id);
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
            Kelas &amp; Mata Pelajaran
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Kelola rombongan belajar, wali kelas, serta daftar mata pelajaran
            beserta KKM.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('classes')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'classes'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Data Kelas ({classes.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('subjects')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'subjects'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mata Pelajaran ({subjects.length})
            </button>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={subTab === 'classes' ? openNewClass : openNewSubject}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {subTab === 'classes' ? 'Tambah Kelas' : 'Tambah Mapel'}
            </button>
          )}
        </div>
      </div>

      {!isAdmin && (
        <div className="p-3.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
          Anda masuk sebagai Guru. Penambahan atau perubahan master Kelas dan
          Mata Pelajaran hanya dapat dilakukan oleh Administrator.
        </div>
      )}

      {subTab === 'classes' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {classes.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm text-slate-600">
                Belum ada kelas terdaftar.
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openNewClass}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  Tambah Kelas
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Nama Kelas</th>
                    <th className="py-3 px-4">Tingkat</th>
                    <th className="py-3 px-4">Wali Kelas</th>
                    <th className="py-3 px-4">NIP Wali Kelas</th>
                    <th className="py-3 px-4">Tahun Ajaran</th>
                    {isAdmin && <th className="py-3 px-6 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {classes.map((cls) => (
                    <tr
                      key={cls.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-6 font-medium text-slate-900">
                        {cls.name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{cls.level}</td>
                      <td className="py-3 px-4 text-slate-800">
                        {cls.homeroomTeacherName}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500">
                        {cls.homeroomTeacherNip || '-'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                        {cls.academicYear}
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-6 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditClass(cls)}
                            aria-label={`Ubah ${cls.name}`}
                            className="p-1.5 text-slate-500 hover:text-blue-900 rounded cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDeleteClass(cls)}
                            aria-label={`Hapus ${cls.name}`}
                            className="p-1.5 text-slate-500 hover:text-red-600 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {subjects.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm text-slate-600">
                Belum ada mata pelajaran terdaftar.
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openNewSubject}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  Tambah Mata Pelajaran
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6 w-20">Urutan</th>
                    <th className="py-3 px-4 w-28">Kode</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4">Kelompok</th>
                    <th className="py-3 px-4 text-right w-24">KKM</th>
                    {isAdmin && <th className="py-3 px-6 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {subjects.map((sub) => (
                    <tr
                      key={sub.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-6 font-mono tabular-nums text-slate-500">
                        {sub.order}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-medium text-slate-700">
                        {sub.code}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {sub.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {SUBJECT_GROUP_LABELS[sub.group]}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {sub.kkm}
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-6 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditSubject(sub)}
                            aria-label={`Ubah ${sub.name}`}
                            className="p-1.5 text-slate-500 hover:text-blue-900 rounded cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDeleteSubject(sub)}
                            aria-label={`Hapus ${sub.name}`}
                            className="p-1.5 text-slate-500 hover:text-red-600 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Kelas */}
      {classModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                {editingClass ? 'Ubah Data Kelas' : 'Tambah Kelas Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setClassModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Kelas
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="X-A"
                    value={clsName}
                    onChange={(e) => setClsName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tingkat
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Kelas X"
                    value={clsLevel}
                    onChange={(e) => setClsLevel(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Wali Kelas
                </label>
                <input
                  type="text"
                  required
                  value={clsHomeroom}
                  onChange={(e) => setClsHomeroom(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NIP Wali Kelas
                  </label>
                  <input
                    type="text"
                    value={clsHomeroomNip}
                    onChange={(e) => setClsHomeroomNip(e.target.value)}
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
                    value={clsYear}
                    onChange={(e) => setClsYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              {errorMsg && (
                <div className="text-xs text-red-600">{errorMsg}</div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClassModalOpen(false)}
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

      {/* Modal Mata Pelajaran */}
      {subjectModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                {editingSubject
                  ? 'Ubah Mata Pelajaran'
                  : 'Tambah Mata Pelajaran'}
              </h2>
              <button
                type="button"
                onClick={() => setSubjectModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSubject} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kode
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="MTK"
                    value={subCode}
                    onChange={(e) => setSubCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Matematika"
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kelompok
                  </label>
                  <select
                    value={subGroup}
                    onChange={(e) =>
                      setSubGroup(e.target.value as 'A' | 'B' | 'C')
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="A">A (Umum)</option>
                    <option value="B">B (Pilihan)</option>
                    <option value="C">C (Mulok)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    KKM
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={subKkm}
                    onChange={(e) => setSubKkm(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Urutan
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    required
                    value={subOrder}
                    onChange={(e) => setSubOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              {errorMsg && (
                <div className="text-xs text-red-600">{errorMsg}</div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubjectModalOpen(false)}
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

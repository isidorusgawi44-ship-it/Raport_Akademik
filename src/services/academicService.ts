import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import {
  buildGradeId,
  buildReportId,
  clampScore,
  clampText,
  ClassRoom,
  GradeEntry,
  ReportCard,
  sanitizeIdSegment,
  SchoolSettings,
  Student,
  Subject,
  TeacherInvite,
  TeacherProfile,
} from '../types/academic';

const SETTINGS_DOC_PATH = 'settings/school';

export async function getSchoolSettings(): Promise<SchoolSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'school'));
    if (!snap.exists()) return null;
    return snap.data() as SchoolSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, SETTINGS_DOC_PATH);
  }
}

export async function saveSchoolSettings(
  uid: string,
  input: Omit<SchoolSettings, 'updatedAt' | 'updatedBy'>,
  isNew: boolean,
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      schoolName: clampText(input.schoolName, 120),
      npsn: clampText(input.npsn.replace(/[^0-9]/g, ''), 20),
      address: clampText(input.address, 240),
      city: clampText(input.city, 80),
      headmasterName: clampText(input.headmasterName, 100),
      headmasterNip: clampText(input.headmasterNip, 30),
      academicYear: clampText(input.academicYear, 20),
      semester: input.semester,
      defaultKkm: clampScore(input.defaultKkm),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    };
    const ref = doc(db, 'settings', 'school');
    if (isNew) {
      await setDoc(ref, payload);
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      SETTINGS_DOC_PATH,
    );
  }
}

export async function listClasses(): Promise<ClassRoom[]> {
  try {
    const q = query(collection(db, 'classes'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ClassRoom, 'id'>) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'classes');
  }
}

export async function createClassRoom(
  uid: string,
  input: Omit<ClassRoom, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
): Promise<string> {
  const id = `kls_${sanitizeIdSegment(input.name).toLowerCase()}_${Date.now().toString(36)}`;
  const path = `classes/${id}`;
  try {
    await setDoc(doc(db, 'classes', id), {
      name: clampText(input.name, 40),
      level: clampText(input.level, 20),
      homeroomTeacherName: clampText(input.homeroomTeacherName, 100),
      homeroomTeacherNip: clampText(input.homeroomTeacherNip, 30),
      academicYear: clampText(input.academicYear, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: uid,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClassRoom(
  id: string,
  input: Omit<ClassRoom, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
): Promise<void> {
  const path = `classes/${id}`;
  try {
    await updateDoc(doc(db, 'classes', id), {
      name: clampText(input.name, 40),
      level: clampText(input.level, 20),
      homeroomTeacherName: clampText(input.homeroomTeacherName, 100),
      homeroomTeacherNip: clampText(input.homeroomTeacherNip, 30),
      academicYear: clampText(input.academicYear, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClassRoom(id: string): Promise<void> {
  const path = `classes/${id}`;
  try {
    await deleteDoc(doc(db, 'classes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listSubjects(): Promise<Subject[]> {
  try {
    const q = query(collection(db, 'subjects'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Subject, 'id'>) }))
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'id'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subjects');
  }
}

export async function createSubject(
  uid: string,
  input: Omit<Subject, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
): Promise<string> {
  const id = `mapel_${sanitizeIdSegment(input.code).toLowerCase()}_${Date.now().toString(36)}`;
  const path = `subjects/${id}`;
  try {
    await setDoc(doc(db, 'subjects', id), {
      code: clampText(input.code.toUpperCase(), 20),
      name: clampText(input.name, 100),
      group: input.group,
      kkm: clampScore(input.kkm),
      order: Math.max(0, Math.min(999, Math.round(input.order))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: uid,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubject(
  id: string,
  input: Omit<Subject, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
): Promise<void> {
  const path = `subjects/${id}`;
  try {
    await updateDoc(doc(db, 'subjects', id), {
      code: clampText(input.code.toUpperCase(), 20),
      name: clampText(input.name, 100),
      group: input.group,
      kkm: clampScore(input.kkm),
      order: Math.max(0, Math.min(999, Math.round(input.order))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubject(id: string): Promise<void> {
  const path = `subjects/${id}`;
  try {
    await deleteDoc(doc(db, 'subjects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listStudents(classId?: string): Promise<Student[]> {
  try {
    const q = classId
      ? query(
          collection(db, 'students'),
          where('classId', '==', classId),
          limit(200),
        )
      : query(collection(db, 'students'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Student, 'id'>) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'students');
  }
}

export async function createStudent(
  uid: string,
  input: Omit<Student, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
): Promise<string> {
  const id = `siswa_${sanitizeIdSegment(input.nis).toLowerCase()}_${Date.now().toString(36)}`;
  const path = `students/${id}`;
  try {
    await setDoc(doc(db, 'students', id), {
      nis: clampText(input.nis, 20),
      nisn: clampText(input.nisn, 20),
      name: clampText(input.name, 120),
      gender: input.gender,
      classId: sanitizeIdSegment(input.classId),
      className: clampText(input.className, 40),
      guardianName: clampText(input.guardianName, 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: uid,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudent(
  id: string,
  input: Omit<Student, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
): Promise<void> {
  const path = `students/${id}`;
  try {
    await updateDoc(doc(db, 'students', id), {
      nis: clampText(input.nis, 20),
      nisn: clampText(input.nisn, 20),
      name: clampText(input.name, 120),
      gender: input.gender,
      classId: sanitizeIdSegment(input.classId),
      className: clampText(input.className, 40),
      guardianName: clampText(input.guardianName, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudent(id: string): Promise<void> {
  const path = `students/${id}`;
  try {
    await deleteDoc(doc(db, 'students', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listGradesForClassSubject(
  classId: string,
  subjectId: string,
  academicYear: string,
  semester: '1' | '2',
): Promise<GradeEntry[]> {
  try {
    const q = query(
      collection(db, 'grades'),
      where('classId', '==', classId),
      where('subjectId', '==', subjectId),
      where('academicYear', '==', academicYear),
      where('semester', '==', semester),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<GradeEntry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'grades');
  }
}

export async function listGradesForStudent(
  studentId: string,
  academicYear: string,
  semester: '1' | '2',
): Promise<GradeEntry[]> {
  try {
    const q = query(
      collection(db, 'grades'),
      where('studentId', '==', studentId),
      where('academicYear', '==', academicYear),
      where('semester', '==', semester),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<GradeEntry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'grades');
  }
}

export async function listGradesForClass(
  classId: string,
  academicYear: string,
  semester: '1' | '2',
): Promise<GradeEntry[]> {
  try {
    const q = query(
      collection(db, 'grades'),
      where('classId', '==', classId),
      where('academicYear', '==', academicYear),
      where('semester', '==', semester),
      limit(500),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<GradeEntry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'grades');
  }
}

export async function saveGradeBatch(
  uid: string,
  entries: Array<{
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
    existsAlready: boolean;
  }>,
): Promise<void> {
  if (entries.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const item of entries) {
      const reportId = buildReportId(
        item.studentId,
        item.academicYear,
        item.semester,
      );
      const gradeId = buildGradeId(reportId, item.subjectId);
      const ref = doc(db, 'grades', gradeId);

      if (item.existsAlready) {
        batch.update(ref, {
          classId: sanitizeIdSegment(item.classId),
          formatif: clampScore(item.formatif),
          sumatif: clampScore(item.sumatif),
          uas: clampScore(item.uas),
          finalScore: clampScore(item.finalScore),
          predicate: item.predicate,
          description: clampText(item.description, 500),
          updatedAt: serverTimestamp(),
          updatedBy: uid,
        });
      } else {
        batch.set(ref, {
          reportId,
          studentId: sanitizeIdSegment(item.studentId),
          classId: sanitizeIdSegment(item.classId),
          subjectId: sanitizeIdSegment(item.subjectId),
          academicYear: clampText(item.academicYear, 20),
          semester: item.semester,
          formatif: clampScore(item.formatif),
          sumatif: clampScore(item.sumatif),
          uas: clampScore(item.uas),
          finalScore: clampScore(item.finalScore),
          predicate: item.predicate,
          description: clampText(item.description, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: uid,
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'grades');
  }
}

export async function getReportCard(
  studentId: string,
  academicYear: string,
  semester: '1' | '2',
): Promise<ReportCard | null> {
  const reportId = buildReportId(studentId, academicYear, semester);
  const path = `report_cards/${reportId}`;
  try {
    const snap = await getDoc(doc(db, 'report_cards', reportId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<ReportCard, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveReportCard(
  uid: string,
  input: Omit<ReportCard, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
  existsAlready: boolean,
): Promise<ReportCard> {
  const reportId = buildReportId(
    input.studentId,
    input.academicYear,
    input.semester,
  );
  const path = `report_cards/${reportId}`;
  try {
    const ref = doc(db, 'report_cards', reportId);
    const common = {
      classId: sanitizeIdSegment(input.classId),
      sickDays: Math.max(0, Math.min(365, Math.round(input.sickDays))),
      permitDays: Math.max(0, Math.min(365, Math.round(input.permitDays))),
      absentDays: Math.max(0, Math.min(365, Math.round(input.absentDays))),
      homeroomNote: clampText(input.homeroomNote, 600),
      extracurricular: clampText(input.extracurricular, 400),
      status: input.status,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    };

    if (existsAlready) {
      await updateDoc(ref, common);
    } else {
      await setDoc(ref, {
        ...common,
        studentId: sanitizeIdSegment(input.studentId),
        academicYear: clampText(input.academicYear, 20),
        semester: input.semester,
        createdAt: serverTimestamp(),
      });
    }

    const updated = await getDoc(ref);
    return { id: updated.id, ...(updated.data() as Omit<ReportCard, 'id'>) };
  } catch (error) {
    handleFirestoreError(
      error,
      existsAlready ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function listTeacherInvites(): Promise<TeacherInvite[]> {
  try {
    const q = query(collection(db, 'teacher_invites'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TeacherInvite, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'teacher_invites');
  }
}

export async function listActiveTeachers(): Promise<TeacherProfile[]> {
  try {
    const q = query(collection(db, 'teachers'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TeacherProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'teachers');
  }
}

export async function saveTeacherInvite(
  uid: string,
  input: Omit<TeacherInvite, 'id' | 'createdAt' | 'createdBy'>,
  isExisting: boolean,
): Promise<void> {
  const emailKey = input.email.trim().toLowerCase();
  const path = `teacher_invites/${emailKey}`;
  try {
    const ref = doc(db, 'teacher_invites', emailKey);
    if (isExisting) {
      await updateDoc(ref, {
        name: clampText(input.name, 100),
        role: input.role,
        nip: clampText(input.nip, 30),
        subjectNote: clampText(input.subjectNote, 120),
      });
    } else {
      await setDoc(ref, {
        email: emailKey,
        name: clampText(input.name, 100),
        role: input.role,
        nip: clampText(input.nip, 30),
        subjectNote: clampText(input.subjectNote, 120),
        createdAt: serverTimestamp(),
        createdBy: uid,
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function deleteTeacherInvite(email: string): Promise<void> {
  const emailKey = email.trim().toLowerCase();
  const path = `teacher_invites/${emailKey}`;
  try {
    await deleteDoc(doc(db, 'teacher_invites', emailKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDemoAcademicData(
  uid: string,
  academicYear: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);

    const classes = [
      {
        id: 'demo_x_ipa_1',
        name: 'X-A',
        level: 'Kelas X',
        homeroomTeacherName: 'Dra. Siti Aminah, M.Pd.',
        homeroomTeacherNip: '197804122005012004',
      },
      {
        id: 'demo_xi_ipa_1',
        name: 'XI-A',
        level: 'Kelas XI',
        homeroomTeacherName: 'Ahmad Fauzi, S.Pd.',
        homeroomTeacherNip: '198509202010011009',
      },
    ];

    for (const c of classes) {
      batch.set(doc(db, 'classes', c.id), {
        name: c.name,
        level: c.level,
        homeroomTeacherName: c.homeroomTeacherName,
        homeroomTeacherNip: c.homeroomTeacherNip,
        academicYear,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: uid,
      });
    }

    const subjects: Array<{
      id: string;
      code: string;
      name: string;
      group: 'A' | 'B' | 'C';
      kkm: number;
      order: number;
    }> = [
      { id: 'demo_pai', code: 'PAI', name: 'Pendidikan Agama & Budi Pekerti', group: 'A', kkm: 75, order: 1 },
      { id: 'demo_bind', code: 'BIN', name: 'Bahasa Indonesia', group: 'A', kkm: 75, order: 2 },
      { id: 'demo_mat', code: 'MTK', name: 'Matematika', group: 'A', kkm: 75, order: 3 },
      { id: 'demo_ing', code: 'ING', name: 'Bahasa Inggris', group: 'A', kkm: 75, order: 4 },
      { id: 'demo_inf', code: 'INF', name: 'Informatika', group: 'B', kkm: 78, order: 5 },
    ];

    for (const s of subjects) {
      batch.set(doc(db, 'subjects', s.id), {
        code: s.code,
        name: s.name,
        group: s.group,
        kkm: s.kkm,
        order: s.order,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: uid,
      });
    }

    const students: Array<{
      id: string;
      nis: string;
      nisn: string;
      name: string;
      gender: 'L' | 'P';
      classId: string;
      className: string;
      guardianName: string;
    }> = [
      {
        id: 'demo_s_01',
        nis: '2025001',
        nisn: '0091234501',
        name: 'Aulia Rahmawati',
        gender: 'P',
        classId: 'demo_x_ipa_1',
        className: 'X-A',
        guardianName: 'Hendra Wijaya',
      },
      {
        id: 'demo_s_02',
        nis: '2025002',
        nisn: '0091234502',
        name: 'Bagus Pratama',
        gender: 'L',
        classId: 'demo_x_ipa_1',
        className: 'X-A',
        guardianName: 'Susilo Pratama',
      },
      {
        id: 'demo_s_03',
        nis: '2024014',
        nisn: '0081234514',
        name: 'Nadia Putri Lestari',
        gender: 'P',
        classId: 'demo_xi_ipa_1',
        className: 'XI-A',
        guardianName: 'Bambang Santoso',
      },
    ];

    for (const st of students) {
      batch.set(doc(db, 'students', st.id), {
        nis: st.nis,
        nisn: st.nisn,
        name: st.name,
        gender: st.gender,
        classId: st.classId,
        className: st.className,
        guardianName: st.guardianName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: uid,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'demo_seed');
  }
}

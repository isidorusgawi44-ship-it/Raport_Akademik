import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardEdit,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { ClassesSubjectsView } from './components/ClassesSubjectsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GradeInputView } from './components/GradeInputView';
import { LoginScreen } from './components/LoginScreen';
import { NavTab, OverviewView } from './components/OverviewView';
import { ReportCardView } from './components/ReportCardView';
import { SchoolActivationView } from './components/SchoolActivationView';
import { SettingsView } from './components/SettingsView';
import { StudentsView } from './components/StudentsView';
import { useAuthSession } from './hooks/useAuthSession';
import {
  getSchoolSettings,
  listClasses,
  listStudents,
  listSubjects,
  saveSchoolSettings,
  seedDemoAcademicData,
} from './services/academicService';
import {
  ClassRoom,
  SchoolSettings,
  Student,
  Subject,
} from './types/academic';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'grades', label: 'Input Nilai', icon: ClipboardEdit },
  { id: 'students', label: 'Data Siswa', icon: Users },
  { id: 'master', label: 'Kelas & Mapel', icon: FileSpreadsheet },
  { id: 'report', label: 'Cetak Raport', icon: Printer },
  { id: 'settings', label: 'Pengaturan & Guru', icon: Settings },
];

export function WorkspaceShell() {
  const { authReady, user, role, teacherProfile, authError, signIn, logOut, refreshRole } =
    useAuthSession();

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [focusedClassId, setFocusedClassId] = useState<string | undefined>(
    undefined,
  );
  const [focusedStudentId, setFocusedStudentId] = useState<string | undefined>(
    undefined,
  );

  const isAuthorized = Boolean(user && (role === 'admin' || role === 'guru'));
  const isAdmin = role === 'admin';

  const loadWorkspaceData = useCallback(async () => {
    if (!isAuthorized) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const schoolCfg = await getSchoolSettings();
      setSettings(schoolCfg);
      if (schoolCfg) {
        const [clsList, subList, stuList] = await Promise.all([
          listClasses(),
          listSubjects(),
          listStudents(),
        ]);
        setClasses(clsList);
        setSubjects(subList);
        setStudents(stuList);
      }
    } catch (err) {
      setDataError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat data akademik sekolah.',
      );
    } finally {
      setDataLoading(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (authReady && isAuthorized) {
      loadWorkspaceData();
    }
  }, [authReady, isAuthorized, loadWorkspaceData]);

  const handleActivateSchool = async (
    nextSettings: Omit<SchoolSettings, 'updatedAt' | 'updatedBy'>,
    loadDemoData: boolean,
  ) => {
    if (!user) return;
    await saveSchoolSettings(user.uid, nextSettings, true);
    if (loadDemoData) {
      await seedDemoAcademicData(user.uid, nextSettings.academicYear);
    }
    await loadWorkspaceData();
  };

  const handleSeedDemo = async () => {
    if (!user || !settings) return;
    setSeeding(true);
    try {
      await seedDemoAcademicData(user.uid, settings.academicYear);
      await loadWorkspaceData();
    } finally {
      setSeeding(false);
    }
  };

  const handleNavigate = (tab: NavTab, classId?: string) => {
    if (classId) setFocusedClassId(classId);
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleOpenStudentReport = (studentId: string, classId: string) => {
    setFocusedStudentId(studentId);
    setFocusedClassId(classId);
    setActiveTab('report');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm text-slate-500">Memuat sesi akun...</div>
      </div>
    );
  }

  if (!user || role === 'pending') {
    return (
      <LoginScreen
        user={user}
        role={role}
        authError={authError}
        onSignIn={signIn}
        onSignOut={logOut}
        onRefreshRole={refreshRole}
      />
    );
  }

  if (dataLoading && !settings) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm text-slate-500">
          Menyiapkan ruang kerja akademik...
        </div>
      </div>
    );
  }

  if (!settings) {
    return (
      <SchoolActivationView
        isAdmin={isAdmin}
        onActivate={handleActivateSchool}
        onSignOut={logOut}
      />
    );
  }

  const activeNavItem = NAV_ITEMS.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 bg-white border-r border-slate-200 shrink-0">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-slate-200">
          <BookOpen className="w-5 h-5 text-blue-900 shrink-0" />
          <span className="text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap">
            Raport Akademik
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-900'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs space-y-0.5">
            <div className="font-medium text-slate-900 truncate">
              {teacherProfile?.name || user.displayName || 'Pengguna'}
            </div>
            <div className="text-slate-500">
              {isAdmin ? 'Administrator' : 'Guru / Wali Kelas'} ·{' '}
              <span className="truncate">{settings.academicYear}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={logOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar Akun
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-semibold text-slate-900">
                Raport Akademik
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-blue-900'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={logOut}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar Akun
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500 hidden sm:inline">
                {settings.schoolName}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-medium text-slate-900 truncate">
                {activeNavItem?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0 whitespace-nowrap">
            <span className="hidden sm:inline font-mono tabular-nums">
              TA {settings.academicYear} · Sem {settings.semester}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {dataError && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 no-print">
              {dataError}
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewView
              settings={settings}
              classes={classes}
              subjects={subjects}
              students={students}
              isAdmin={isAdmin}
              seeding={seeding}
              onSeedDemo={handleSeedDemo}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'grades' && (
            <GradeInputView
              uid={user.uid}
              settings={settings}
              classes={classes}
              subjects={subjects}
              students={students}
              initialClassId={focusedClassId}
            />
          )}

          {activeTab === 'students' && (
            <StudentsView
              uid={user.uid}
              isAdmin={isAdmin}
              classes={classes}
              students={students}
              onRefresh={loadWorkspaceData}
              onOpenReport={handleOpenStudentReport}
            />
          )}

          {activeTab === 'master' && (
            <ClassesSubjectsView
              uid={user.uid}
              isAdmin={isAdmin}
              settings={settings}
              classes={classes}
              subjects={subjects}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeTab === 'report' && (
            <ReportCardView
              uid={user.uid}
              isAdmin={isAdmin}
              settings={settings}
              classes={classes}
              subjects={subjects}
              students={students}
              initialClassId={focusedClassId}
              initialStudentId={focusedStudentId}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              uid={user.uid}
              isAdmin={isAdmin}
              settings={settings}
              onSettingsUpdated={loadWorkspaceData}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <div className="w-screen h-screen overflow-hidden bg-slate-950">
        <iframe
          src="/assets/aistudio/index_50421d0f.html"
          title="Sistem Informasi Rapor Akademik | SKO Flobamorata Kupang"
          className="w-full h-full border-0 block"
        />
      </div>
    </ErrorBoundary>
  );
}

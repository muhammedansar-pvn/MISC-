'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import {
  LayoutDashboard,
  User,
  GraduationCap,
  BookOpen,
  FileText,
  Calendar,
  Award,
  CreditCard,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Clock,
  ShieldCheck,
  FileCheck,
  ClipboardList,
  CalendarCheck,
  CalendarDays,
  UserCheck,
  TrendingUp,
  Scale,
  Trophy,
} from 'lucide-react';

interface StudentLayoutClientProps {
  children: React.ReactNode;
}

export const StudentLayoutClient: React.FC<StudentLayoutClientProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname() || '';

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [openCategory, setOpenCategory] = useState<string | null>(

);

  // Real-time Dynamic Clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };
const toggleCategory = (title: string) => {
  setOpenCategory((prev) =>
    prev === title ? null : title
  );
};
  const navCategories = [
    {
      title: null,
      items: [
        { label: 'Dashboard', path: '/student', icon: LayoutDashboard, exact: true },
        { label: 'My Profile', path: '/student/profile', icon: User, exact: true },
      ],
    },
    {
      title: 'ACADEMICS',
      items: [
        { label: 'Academic Overview', path: '/student/academics', icon: GraduationCap },
        { label: 'Analytics & Progress', path: '/student/analytics', icon: TrendingUp },
        { label: 'Class Timetable', path: '/student/timetable', icon: Clock },
        { label: 'Attendance', path: '/student/attendance', icon: CalendarCheck },
        { label: 'Assignments', path: '/student/assignments', icon: Award },
        { label: 'Syllabus Explorer', path: '/student/syllabus', icon: BookOpen },
        { label: 'Academic Resources', path: '/student/resources', icon: FileText },
      ],
    },
    {
      title: 'STUDENT LIFE & GUIDANCE',
      items: [
        { label: 'My Mentor', path: '/student/mentor', icon: UserCheck },
        { label: 'Leave Requests', path: '/student/leave', icon: CalendarDays },
        { label: 'Progress & Development', path: '/student/progress', icon: TrendingUp },
        { label: 'Conduct & Discipline', path: '/student/discipline', icon: Scale },
        { label: 'Activities & Achievements', path: '/student/activities', icon: Trophy },
      ],
    },
    {
      title: 'EXAMINATIONS',
      items: [
        { label: 'Exam Registration', path: '/student/examinations/registration', icon: ClipboardList, exact: true },
        { label: 'Exam Schedules', path: '/student/examinations', icon: Calendar, exact: true },
        { label: 'Hall Tickets & Status', path: '/student/examinations/registrations', icon: FileCheck },
        { label: 'Exam Results', path: '/student/results', icon: Award },
        { label: 'Academic Transcript', path: '/student/transcript', icon: BookOpen },
      ],
    },
    {
      title: 'FINANCE',
      items: [
        { label: 'Payments & Fees', path: '/student/payments', icon: CreditCard },
      ],
    },
  ];

  const isLinkActive = (path: string, exact?: boolean) => {
    if (exact) {
      return pathname === path;
    }
    return pathname.startsWith(path);
  };

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <div className="misc-portal-theme min-h-screen bg-portal-page text-portal-foreground flex">
        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-white border-r border-portal-border transition-all duration-300 ease-in-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 ${
            sidebarCollapsed ? 'w-20' : 'w-64'
          }`}
        >
          {/* Brand Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-portal-border">
            <Link
              href="/student"
              className="flex items-center space-x-3 overflow-hidden"
              onClick={() => setSidebarOpen(false)}
            >
              <div className="w-10 h-10 rounded-xl bg-portal-page border border-portal-border flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5 text-portal-primary" />
              </div>
              {!sidebarCollapsed && (
                <div className="flex flex-col">
                  <span className="font-serif font-bold text-sm text-portal-foreground tracking-wide leading-tight truncate">
                    Markaz Sanaviyya
                  </span>
                  <span className="text-[10px] uppercase font-semibold text-portal-success tracking-wider">
                    Student Portal
                  </span>
                </div>
              )}
            </Link>

            {/* Mobile close */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-portal-foreground hover:bg-slate-100 lg:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
<div className="flex-1 overflow-y-auto py-4 px-3 space-y-4 scrollbar-thin scrollbar-thumb-slate-300">
  {navCategories.map((group, idx) => {
    const isOpen = group.title
  ? openCategory === group.title
  : true;

    const hasActiveLink = group.items.some((item) =>
      isLinkActive(item.path, item.exact)
    );

    return (
      <div key={idx} className="space-y-1">

        {/* Category Dropdown Header */}
        {group.title && !sidebarCollapsed && (
          <button
            onClick={() => toggleCategory(group.title!)}
            className={`w-full flex items-center justify-between px-3 py-2 text-[10px] font-bold uppercase tracking-wider transition-colors ${
              hasActiveLink
                ? 'text-portal-primary'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <span>{group.title}</span>

            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        )}

        {/* Category Items */}
        {(isOpen || sidebarCollapsed || !group.title) && (
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isLinkActive(item.path, item.exact);

              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setSidebarOpen(false)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? 'bg-portal-primary text-white border border-portal-primary font-semibold'
                      : 'text-slate-700 hover:bg-portal-page hover:text-portal-foreground'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-white' : 'text-slate-500'
                    }`}
                  />

                  {!sidebarCollapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  })}
</div>

          {/* Student Portal Status Footer */}
          <div className="p-3 border-t border-portal-border">
            {!sidebarCollapsed ? (
              <div className="bg-portal-page p-3 rounded-lg border border-portal-border flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-portal-page border border-portal-border flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-portal-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-portal-foreground truncate">Active Student</p>
                  <p className="text-[10px] text-portal-primary truncate">Verified Session</p>
                </div>
              </div>
            ) : (
              <div className="flex justify-center">
                <div className="w-8 h-8 rounded-full bg-portal-page border border-portal-border flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-portal-primary" />
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content Area */}
        <div
          className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
            sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
          }`}
        >
          {/* Top Bar Header */}
          <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-portal-border px-4 sm:px-6 flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="hidden lg:flex p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                aria-label="Toggle sidebar width"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="hidden md:flex items-center space-x-2 text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200">
                <Clock className="w-3.5 h-3.5 text-portal-primary" />
                <span className="font-mono" suppressHydrationWarning>
                  {currentTime.toLocaleDateString('en-GB', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
                  • {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
            </div>

            {/* Right User Bar */}
            <div className="flex items-center space-x-3">
              {/* Notification Bell */}
              <NotificationBell />

              {/* User Menu */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-3 p-1.5 rounded-lg hover:bg-slate-100 transition-all text-left"
                >
                  <div className="w-9 h-9 rounded-full bg-portal-page text-portal-primary font-bold text-sm flex items-center justify-center border border-portal-primary/20">
                    {user?.name ? user.name[0].toUpperCase() : 'S'}
                  </div>
                  <div className="hidden sm:flex flex-col">
                    <span className="text-xs font-bold text-portal-foreground leading-tight">
                      {user?.name || user?.username || 'Student'}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider">
                      {user?.role || 'STUDENT'}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </button>

                {userMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setUserMenuOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-40 animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-xs font-bold text-slate-900">{user?.name || user?.username}</p>
                        <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                      </div>
                      <Link
                        href="/student/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <User className="w-4 h-4 mr-2 text-slate-400" /> View Profile
                      </Link>
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4 mr-2" /> Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">{children}</div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default StudentLayoutClient;

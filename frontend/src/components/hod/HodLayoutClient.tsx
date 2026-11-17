'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  School,
  ClipboardCheck,
  BookOpen,
  FileText,
  CalendarDays,
  Wallet,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

const navigation = [
  { name: 'Dashboard', href: '/hod', icon: LayoutDashboard },
  { name: 'Students', href: '/hod/students', icon: Users },
  { name: 'Faculty', href: '/hod/faculty', icon: GraduationCap },
  { name: 'Classes', href: '/hod/classes', icon: School },
  { name: 'Attendance', href: '/hod/attendance', icon: ClipboardCheck },
  { name: 'Academics', href: '/hod/academics', icon: BookOpen },
  { name: 'Assignments', href: '/hod/assignments', icon: FileText },
  { name: 'Examinations', href: '/hod/examinations', icon: CalendarDays },
  { name: 'Results', href: '/hod/results', icon: ClipboardCheck },
  { name: 'Fee Status', href: '/hod/fees', icon: Wallet },
];

export default function HodLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="misc-portal-theme min-h-screen bg-portal-page text-portal-foreground">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-gray-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="border-b border-gray-100 px-6 py-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-portal-secondary">
            MISC Portal
          </p>
          <h1 className="mt-2 text-xl font-bold">Academic Oversight</h1>
          <p className="mt-1 text-sm text-gray-500">Head of Department</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/hod'
                ? pathname === '/hod'
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  active
                    ? 'bg-portal-primary text-white'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-portal-foreground'
                }`}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-gray-100 p-4">
          <div className="mb-3 truncate px-3">
            <p className="text-sm font-semibold">
              {user?.name || user?.username || 'HOD'}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Read-only access
            </p>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Toggle navigation"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <div>
              <p className="text-sm font-semibold">MISC Academic Portal</p>
              <p className="hidden text-xs text-gray-500 sm:block">
                Cross-department academic overview
              </p>
            </div>
          </div>

          <span className="rounded-full bg-portal-secondary/10 px-3 py-1.5 text-xs font-semibold text-portal-secondary">
            HOD
          </span>
        </header>

        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

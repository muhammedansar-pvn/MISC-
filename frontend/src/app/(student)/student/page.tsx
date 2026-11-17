'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { getStudentProfile } from '@/services/student.service';
import { getExamRegistrations, getExamResults } from '@/services/exam.service';
import { getPayments } from '@/services/payment.service';
import { getMyTimetable } from '@/services/timetable.service';
import { StudentProfile, ExamRegistration, ExamResult, PaymentRecord, TimetableEntry, DayOfWeek } from '@/types';
import {
  GraduationCap,
  Calendar,
  Award,
  CreditCard,
  User,
  BookOpen,
  ArrowRight,
  FileCheck,
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Sparkles,
  MapPin,
  CalendarCheck,
} from 'lucide-react';

export default function StudentDashboardPage() {
  const { user } = useAuth();

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [registrations, setRegistrations] = useState<ExamRegistration[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [timetableEntries, setTimetableEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        setLoading(true);
        setError(null);

        const [profileRes, regRes, resRes, payRes, timetableRes] = await Promise.allSettled([
          getStudentProfile(),
          getExamRegistrations(),
          getExamResults(),
          getPayments(),
          getMyTimetable(),
        ]);

        if (profileRes.status === 'fulfilled' && profileRes.value.success && profileRes.value.data) {
          setProfile(profileRes.value.data);
        }

        if (regRes.status === 'fulfilled' && regRes.value.success && Array.isArray(regRes.value.data)) {
          setRegistrations(regRes.value.data);
        }

        if (resRes.status === 'fulfilled' && resRes.value.success && Array.isArray(resRes.value.data)) {
          setResults(resRes.value.data);
        }

        if (payRes.status === 'fulfilled' && payRes.value.success && Array.isArray(payRes.value.data)) {
          setPayments(payRes.value.data);
        }

        if (
          timetableRes.status === 'fulfilled' &&
          timetableRes.value.success &&
          timetableRes.value.data?.entries &&
          Array.isArray(timetableRes.value.data.entries)
        ) {
          setTimetableEntries(timetableRes.value.data.entries);
        }
      } catch (err: any) {
        console.error('Error loading student dashboard:', err);
        setError('Failed to load some dashboard details. Please refresh or try again.');
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-40 bg-slate-200/70 animate-pulse rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200/70 animate-pulse rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-slate-200/70 animate-pulse rounded-xl" />
          <div className="h-64 bg-slate-200/70 animate-pulse rounded-xl" />
        </div>
      </div>
    );
  }

  const institution = (profile?.institutionId as any);
  const enrolledClass = (profile?.classId as any);
  const activeRegWithHallTicket = registrations.find(
    (r) => r.registrationStatus === 'HALL_TICKET_ISSUED'
  );
  const latestResult = results.length > 0 ? results[0] : null;

  const dayNames: DayOfWeek[] = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const todayDayOfWeek = dayNames[new Date().getDay()];
  const todaySessions = timetableEntries
    .filter((e) => e.dayOfWeek === todayDayOfWeek && e.status === 'ACTIVE')
    .sort((a, b) => a.periodNumber - b.periodNumber);

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const isPeriodNow = (start: string, end: string) => {
    try {
      const [sh, sm] = start.split(':').map(Number);
      const [eh, em] = end.split(':').map(Number);
      const sMin = sh * 60 + sm;
      const eMin = eh * 60 + em;
      return currentMinutes >= sMin && currentMinutes < eMin;
    } catch {
      return false;
    }
  };

  const todayAtt = (profile as any)?.todayAttendance;
  const attendanceStatus = todayAtt?.status || 'NOT_MARKED';

  const attendanceStyles: Record<string, { label: string; badge: string; iconBg: string; iconColor: string }> = {
    PRESENT: {
      label: 'Present',
      badge: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      iconBg: 'bg-emerald-50 text-emerald-700',
      iconColor: 'text-emerald-700',
    },
    LATE: {
      label: 'Late',
      badge: 'bg-amber-100 text-amber-800 border border-amber-200',
      iconBg: 'bg-amber-50 text-amber-700',
      iconColor: 'text-amber-700',
    },
    LEAVE: {
      label: 'On Leave',
      badge: 'bg-green-100 text-green-800 border border-green-200',
      iconBg: 'bg-green-50 text-green-700',
      iconColor: 'text-green-700',
    },
    ABSENT: {
      label: 'Absent',
      badge: 'bg-rose-100 text-rose-800 border border-rose-200',
      iconBg: 'bg-rose-50 text-rose-700',
      iconColor: 'text-rose-700',
    },
    NOT_MARKED: {
      label: 'Not Yet Marked',
      badge: 'bg-slate-100 text-slate-700 border border-slate-200',
      iconBg: 'bg-slate-100 text-slate-600',
      iconColor: 'text-slate-600',
    },
  };

  const currentAttStyle = attendanceStyles[attendanceStatus] || attendanceStyles.NOT_MARKED;
  const currentAttSubtitle = todayAtt?.totalMarked > 0
    ? `${todayAtt.presentCount + todayAtt.lateCount} of ${todayAtt.totalMarked} periods attended`
    : 'No periods marked yet today';

  return (
    <div className="space-y-8">
      {/* Student Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-portal-border text-portal-foreground p-6 sm:p-8 shadow-2xs">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-portal-page text-xs font-semibold text-portal-primary border border-portal-border">

              <span>Markaz Sanaviyya</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-serif tracking-tight">
              Welcome, {profile?.nameEnglish || user?.name || user?.username || 'Student'}!
            </h1>
            {profile?.nameArabic && (
              <p className="font-arabic text-lg text-emerald-700 leading-normal" dir="rtl">
                {profile.nameArabic}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-slate-600 pt-1">
              {profile?.registrationNumber && (
                <span className="flex items-center space-x-1 font-mono">
                  <span className="text-slate-400">Reg No:</span>
                  <span className="text-portal-foreground font-bold">{profile.registrationNumber}</span>
                </span>
              )}
              {(enrolledClass?.name || enrolledClass?.code || enrolledClass?.className) && (
                <span className="flex items-center space-x-1">
                  <span className="text-slate-400">Class:</span>
                  <span className="text-portal-foreground font-medium">
                    {enrolledClass.name || enrolledClass.className} {enrolledClass.code ? `(${enrolledClass.code})` : ''}
                  </span>
                </span>
              )}
              <span className="flex items-center space-x-1 truncate max-w-xs">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">Markaz Sanaviyya</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/student/profile"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-portal-page hover:bg-portal-page text-portal-foreground text-xs font-semibold border border-portal-border transition-all"
            >
              <User className="w-4 h-4 mr-2" /> View Profile
            </Link>
            <Link
              href="/student/results"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-portal-primary hover:bg-portal-secondary text-white text-xs font-semibold shadow-sm transition-all"
            >
              <Award className="w-4 h-4 mr-2" /> View Results
            </Link>
          </div>
        </div>

        {/* Decorative background geometry */}
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-radial from-white/5 to-transparent pointer-events-none" />
      </div>

      {/* Notice if Profile not yet linked */}
      {!profile && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold">Student Profile Association Pending</p>
            <p className="text-amber-800 text-xs mt-0.5">
              Your user account is verified as a STUDENT. However, your detailed student profile is awaiting assignment by Markaz Sanaviyya administration.
            </p>
          </div>
        </div>
      )}

      {/* Hall Ticket Announcement Banner (if available) */}
      {activeRegWithHallTicket && (
        <div className="p-4 sm:p-5 rounded-xl bg-portal-page text-portal-foreground border border-portal-border shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 border border-portal-border">
              <FileCheck className="w-5 h-5 text-portal-primary" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm sm:text-base">Hall Ticket Available</span>
                <span className="px-2 py-0.5 rounded-full bg-white text-[10px] uppercase tracking-wider font-bold text-portal-primary">
                  Ready
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Roll Number: <span className="font-mono font-bold text-portal-foreground">{activeRegWithHallTicket.rollNumber}</span> • Exam: {(activeRegWithHallTicket.examId as any)?.title || 'Scheduled Exam'}
              </p>
            </div>
          </div>
          <Link
            href="/student/examinations/registrations"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-portal-primary hover:bg-portal-secondary text-white font-bold text-xs transition-colors shrink-0"
          >
            View Hall Ticket <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Link>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
        <div className="bg-white p-5 rounded-xl border border-portal-border shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Class</span>
            <div className="w-8 h-8 rounded-lg bg-portal-page text-portal-primary flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-portal-foreground truncate">
            {enrolledClass?.name || enrolledClass?.code || enrolledClass?.className || 'Sanaviyya'}
          </div>
          <p className="text-xs text-slate-400">
            Admission Year: {profile?.admissionYear || 'Current'}
          </p>
        </div>

        {/* Today's Attendance Card Widget */}
        <Link
          href="/student/attendance"
          className="bg-white p-5 rounded-xl border border-portal-border hover:border-portal-primary shadow-2xs space-y-2 transition-all group block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today&apos;s Attendance</span>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${currentAttStyle.iconBg}`}>
              <CalendarCheck className={`w-4 h-4 ${currentAttStyle.iconColor}`} />
            </div>
          </div>
          <div className="flex items-center space-x-2 pt-0.5">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${currentAttStyle.badge}`}>
              {currentAttStyle.label}
            </span>
          </div>
          <p className="text-xs text-slate-400 group-hover:text-portal-primary transition-colors flex items-center justify-between">
            <span className="truncate">{currentAttSubtitle}</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </p>
        </Link>

        <div className="bg-white p-5 rounded-xl border border-portal-border shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Exam Registrations</span>
            <div className="w-8 h-8 rounded-lg bg-green-50 text-green-700 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-portal-foreground">{registrations.length}</div>
          <p className="text-xs text-slate-400">
            {activeRegWithHallTicket ? 'Hall ticket generated' : 'Registered for upcoming terms'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-portal-border shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Published Results</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-portal-foreground">{results.length}</div>
          <p className="text-xs text-slate-400">
            {latestResult ? `Latest Grade: ${latestResult.grade}` : 'No published exams yet'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-portal-border shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fee Transactions</span>
            <div className="w-8 h-8 rounded-lg bg-green-50 text-green-700 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-portal-foreground">{payments.length}</div>
          <p className="text-xs text-slate-400">
            {payments.filter((p) => p.status === 'SUCCESS').length} verified transactions
          </p>
        </div>
      </div>

      {/* Today's Timetable Widget */}
      <div className="bg-white rounded-xl border border-portal-border shadow-2xs overflow-hidden">
        <div className="px-6 py-4.5 border-b border-portal-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 to-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-green-50 border border-green-100 flex items-center justify-center text-portal-primary shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="font-bold text-portal-foreground font-serif text-base">Today&apos;s Timetable</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-green-100 text-portal-primary">
                  {todayDayOfWeek}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {todaySessions.length > 0
                  ? `${todaySessions.length} sessions scheduled for today`
                  : `No class sessions scheduled for ${todayDayOfWeek.toLowerCase()}`}
              </p>
            </div>
          </div>
          <Link
            href="/student/timetable"
            className="inline-flex items-center text-xs font-semibold text-portal-primary hover:text-portal-primary transition-colors"
          >
            <span>View Full Timetable</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        <div className="p-5">
          {todaySessions.length === 0 ? (
            <div className="text-center py-8 px-4">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold text-slate-700">No Classes Scheduled Today</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                There are no active timetable entries for {todayDayOfWeek.charAt(0) + todayDayOfWeek.slice(1).toLowerCase()}. You can view your full weekly schedule anytime.
              </p>
              <Link
                href="/student/timetable"
                className="mt-4 inline-flex items-center px-3.5 py-1.5 rounded-lg border border-slate-300 hover:border-slate-400 bg-white text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
              >
                Open Weekly Timetable
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {todaySessions.map((session) => {
                const activeNow = isPeriodNow(session.startTime, session.endTime);
                return (
                  <div
                    key={session._id}
                    className={`relative p-4 rounded-xl border transition-all ${
                      activeNow
                        ? 'border-portal-primary bg-green-50/40 ring-1 ring-portal-primary/30 shadow-xs'
                        : 'border-portal-border bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                          Period {session.periodNumber}
                        </span>
                        {activeNow && (
                          <span className="flex items-center space-x-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping inline-block" />
                            <span>Now</span>
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 font-mono">
                        {session.startTime} - {session.endTime}
                      </span>
                    </div>

                    {(() => {
                      const subject = session.subjectId as any;
                      const faculty = session.facultyId as any;
                      return (
                        <>
                          <h4 className="font-bold text-sm text-portal-foreground line-clamp-1">
                            {subject?.name || 'Subject'}
                          </h4>

                          {subject?.arabicName && (
                            <p className="font-arabic text-xs text-slate-600 line-clamp-1 mt-0.5" dir="rtl">
                              {subject.arabicName}
                            </p>
                          )}

                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                            <span className="truncate max-w-[130px]" title={faculty?.fullName || faculty?.nameEnglish || 'Faculty'}>
                              {faculty?.fullName || faculty?.nameEnglish || 'Teacher'}
                            </span>
                            {session.room && (
                              <span className="flex items-center text-[11px] text-slate-400 shrink-0 font-medium">
                                <MapPin className="w-3 h-3 mr-0.5 text-slate-400" />
                                {session.room}
                              </span>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold font-serif text-portal-foreground">Academic & Examination Services</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/student/timetable"
            className="group p-5 bg-white rounded-xl border border-portal-border hover:border-portal-primary hover:shadow-sm transition-all flex items-start space-x-4"
          >
            <div className="w-10 h-10 rounded-lg bg-green-50 text-portal-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-portal-foreground group-hover:text-portal-primary transition-colors">
                Class Timetable
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                View daily 7-period schedules, assigned teachers, subject hours, and rooms.
              </p>
            </div>
          </Link>

          <Link
            href="/student/academics"
            className="group p-5 bg-white rounded-xl border border-portal-border hover:border-portal-primary hover:shadow-sm transition-all flex items-start space-x-4"
          >
            <div className="w-10 h-10 rounded-lg bg-portal-page text-portal-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-portal-foreground group-hover:text-portal-primary transition-colors">
                Academic Overview
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                View enrolled course structure, academic calendar, and class curriculum.
              </p>
            </div>
          </Link>

          <Link
            href="/student/syllabus"
            className="group p-5 bg-white rounded-xl border border-portal-border hover:border-portal-primary hover:shadow-sm transition-all flex items-start space-x-4"
          >
            <div className="w-10 h-10 rounded-lg bg-green-50 text-green-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-portal-foreground group-hover:text-green-700 transition-colors">
                Syllabus Explorer
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Browse detailed syllabuses, unit topics, and learning objectives by subject.
              </p>
            </div>
          </Link>

          <Link
            href="/student/resources"
            className="group p-5 bg-white rounded-xl border border-portal-border hover:border-portal-primary hover:shadow-sm transition-all flex items-start space-x-4"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileCheck className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-portal-foreground group-hover:text-amber-700 transition-colors">
                Academic Resources
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Download guidelines, course materials, and published reference documents.
              </p>
            </div>
          </Link>

          <Link
            href="/student/examinations"
            className="group p-5 bg-white rounded-xl border border-portal-border hover:border-portal-primary hover:shadow-sm transition-all flex items-start space-x-4"
          >
            <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-portal-foreground group-hover:text-rose-700 transition-colors">
                Exam Schedules
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Check upcoming exam dates, session timings, and subject timetable.
              </p>
            </div>
          </Link>

          <Link
            href="/student/results"
            className="group p-5 bg-white rounded-xl border border-portal-border hover:border-portal-primary hover:shadow-sm transition-all flex items-start space-x-4"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Award className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-portal-foreground group-hover:text-emerald-700 transition-colors">
                Results & Marks
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Access official grades, marks obtained, percentages, and performance status.
              </p>
            </div>
          </Link>

          <Link
            href="/student/payments"
            className="group p-5 bg-white rounded-xl border border-portal-border hover:border-portal-primary hover:shadow-sm transition-all flex items-start space-x-4"
          >
            <div className="w-10 h-10 rounded-lg bg-green-50 text-green-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <CreditCard className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-portal-foreground group-hover:text-green-700 transition-colors">
                Payments & Receipts
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Review fee payment transactions, status, and verification receipts.
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* Two Column Section: Recent Results & Registrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Results */}
        <div className="bg-white rounded-xl border border-portal-border shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-portal-border flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Award className="w-4 h-4 text-portal-primary" />
              <h3 className="font-bold text-sm text-portal-foreground">Recent Examination Results</h3>
            </div>
            <Link
              href="/student/results"
              className="text-xs font-semibold text-portal-primary hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="p-5">
            {results.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No examination results published yet.
              </div>
            ) : (
              <div className="space-y-3">
                {results.slice(0, 3).map((res) => {
                  const exam = (res.examId as any);
                  const isPassed = res.resultStatus === 'PASSED' || res.resultStatus === 'PASS';
                  return (
                    <div
                      key={res._id}
                      className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-xs text-slate-900">{exam?.title || 'Examination'}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Score: {res.totalMarksObtained} / {res.totalMaxMarks} ({res.percentage}%)
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-md bg-white border border-slate-200">
                          {res.grade}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isPassed
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {res.resultStatus}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Examination Registrations */}
        <div className="bg-white rounded-xl border border-portal-border shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-portal-border flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileCheck className="w-4 h-4 text-portal-primary" />
              <h3 className="font-bold text-sm text-portal-foreground">Active Exam Registrations</h3>
            </div>
            <Link
              href="/student/examinations/registrations"
              className="text-xs font-semibold text-portal-primary hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="p-5">
            {registrations.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No active exam registrations on file.
              </div>
            ) : (
              <div className="space-y-3">
                {registrations.slice(0, 3).map((reg) => {
                  const exam = (reg.examId as any);
                  const isHallTicket = reg.registrationStatus === 'HALL_TICKET_ISSUED';
                  return (
                    <div
                      key={reg._id}
                      className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-xs text-slate-900">{exam?.title || 'Exam Registration'}</p>
                        <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                          Roll No: {reg.rollNumber || 'Assigned soon'}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isHallTicket
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {reg.registrationStatus || 'REGISTERED'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

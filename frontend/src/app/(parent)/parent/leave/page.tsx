'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Search,
  AlertCircle,
  FileText,
  UserCheck,
  Calendar,
  Plus,
  X,
  Send,
  Ban,
  Users,
  GraduationCap,
} from 'lucide-react';
import { getParentStudents, ParentStudent } from '@/services/parent.service';
import { getLeaves, applyLeave } from '@/services/leave.service';
import { LeaveApplication, LeaveStatus, LeaveType } from '@/types';
import LeaveCalendar from '@/components/leaves/LeaveCalendar';

export default function ParentLeavePage() {
  const [students, setStudents] = useState<ParentStudent[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('ALL');
  const [leaves, setLeaves] = useState<LeaveApplication[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<'CALENDAR' | 'LIST'>('CALENDAR');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LeaveStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Apply Leave Modal state
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [applyStudentId, setApplyStudentId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [leaveType, setLeaveType] = useState<LeaveType>('CASUAL');
  const [reason, setReason] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Initial load
  useEffect(() => {
    async function initData() {
      try {
        setLoading(true);
        setError(null);

        const studentsRes = await getParentStudents();
        const studentList = studentsRes.data?.students || (studentsRes as any).students || [];
        setStudents(studentList);

        if (studentList.length > 0) {
          setSelectedStudentId(studentList[0]._id);
          setApplyStudentId(studentList[0]._id);
        }

        const leavesRes = await getLeaves();
        if (leavesRes.success && Array.isArray(leavesRes.data)) {
          setLeaves(leavesRes.data);
        }
      } catch (err: any) {
        console.error('Failed to load parent leave data:', err);
        setError(err.response?.data?.message || err.message || 'Failed to load data.');
      } finally {
        setLoading(false);
      }
    }

    initData();
  }, []);

  async function reloadLeaves(isManual = false) {
    try {
      if (isManual) setRefreshing(true);
      setError(null);

      const params: any = {};
      if (selectedStudentId !== 'ALL') {
        params.studentId = selectedStudentId;
      }
      if (statusFilter !== 'ALL') {
        params.status = statusFilter;
      }

      const res = await getLeaves(params);
      if (res.success && Array.isArray(res.data)) {
        setLeaves(res.data);
      }
    } catch (err: any) {
      console.error('Failed to reload leaves:', err);
      setError(err?.message || 'Failed to refresh records.');
    } finally {
      setRefreshing(false);
    }
  }

  // Refetch when selected student changes
  useEffect(() => {
    if (students.length > 0) {
      reloadLeaves();
    }
  }, [selectedStudentId, statusFilter]);

  const selectedStudent = useMemo(() => {
    return students.find((s) => s._id === selectedStudentId);
  }, [students, selectedStudentId]);

  const filteredLeaves = useMemo(() => {
    return leaves.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const studentObj = typeof item.studentId === 'object' ? item.studentId : null;
      const studentName = studentObj?.nameEnglish || '';
      const regNo = studentObj?.registrationNumber || '';

      const matchesSearch =
        !q ||
        item.reason.toLowerCase().includes(q) ||
        studentName.toLowerCase().includes(q) ||
        regNo.toLowerCase().includes(q) ||
        (item.reviewRemarks && item.reviewRemarks.toLowerCase().includes(q));

      return matchesSearch;
    });
  }, [leaves, searchQuery]);

  const totalCount = leaves.length;
  const approvedCount = useMemo(() => leaves.filter((l) => l.status === 'APPROVED').length, [leaves]);
  const pendingCount = useMemo(() => leaves.filter((l) => l.status === 'PENDING').length, [leaves]);
  const rejectedCount = useMemo(() => leaves.filter((l) => l.status === 'REJECTED').length, [leaves]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return '--';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const calculateDays = (start: string, end: string) => {
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    if (isNaN(s) || isNaN(e)) return '';
    const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
    return diff > 0 ? `${diff} day${diff > 1 ? 's' : ''}` : '1 day';
  };

  const renderStatusBadge = (status: LeaveStatus) => {
    switch (status) {
      case 'APPROVED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" /> Approved
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3 mr-1 text-amber-600" /> Pending Review
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3 mr-1 text-rose-600" /> Rejected
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <Ban className="w-3 h-3 mr-1 text-slate-500" /> Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const handleOpenModal = (start?: string, end?: string) => {
    const today = new Date().toISOString().split('T')[0];
    const initialStart = start && start >= today ? start : today;
    const initialEnd = end && end >= initialStart ? end : initialStart;
    setStartDate(initialStart);
    setEndDate(initialEnd);
    setLeaveType('CASUAL');
    setReason('');
    setFormError(null);
    if (selectedStudentId !== 'ALL') {
      setApplyStudentId(selectedStudentId);
    } else if (students.length > 0) {
      setApplyStudentId(students[0]._id);
    }
    setModalOpen(true);
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!applyStudentId) {
      setFormError('Please select a student.');
      return;
    }

    if (!startDate || !endDate) {
      setFormError('Please select both start and end dates.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (startDate < today) {
      setFormError('Leave start date cannot be before today. Leave can only be requested from today onwards.');
      return;
    }

    if (startDate > endDate) {
      setFormError('Start date cannot be after end date.');
      return;
    }

    if (!reason.trim() || reason.trim().length < 3) {
      setFormError('Please enter a reason with at least 3 characters.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await applyLeave({
        studentId: applyStudentId,
        startDate,
        endDate,
        leaveType,
        reason: reason.trim(),
      });

      if (res.success) {
        setModalOpen(false);
        setActionSuccess('Leave application submitted successfully on behalf of your ward.');
        setTimeout(() => setActionSuccess(null), 5000);
        await reloadLeaves();
      } else {
        setFormError(res.message || 'Failed to submit leave application.');
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || 'Error submitting leave application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-500 mb-1">
            <Link href="/parent" className="hover:text-portal-primary transition-colors">
              Parent Portal
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold">Leave Applications</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif text-portal-foreground">
            Ward Leave Applications
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Submit leave applications on behalf of your enrolled children and track faculty review decisions.
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            onClick={() => handleOpenModal()}
            disabled={students.length === 0}
            className="inline-flex items-center px-4 py-2 rounded-lg bg-portal-primary text-white hover:bg-portal-secondary font-semibold text-xs shadow-xs transition-all disabled:opacity-50"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Apply Leave for Ward
          </button>

          <button
            onClick={() => reloadLeaves(true)}
            disabled={loading || refreshing}
            className="p-2 rounded-lg border border-portal-border bg-white text-slate-600 hover:text-portal-primary hover:bg-slate-50 shadow-2xs transition-all disabled:opacity-50"
            title="Refresh records"
            aria-label="Refresh records"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-portal-primary' : ''}`} />
          </button>
        </div>
      </div>

      {/* Success Notification */}
      {actionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between text-xs animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Ward Selector Bar */}
      {students.length > 0 && (
        <div className="bg-white p-4 rounded-xl border border-portal-border shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-portal-primary/10 text-portal-primary flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Select Ward / Student
              </p>
              <div className="flex items-center space-x-2 mt-0.5">
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="font-semibold text-sm text-portal-foreground bg-transparent border-0 focus:ring-0 p-0 cursor-pointer"
                >
                  <option value="ALL">All Linked Children ({students.length})</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.nameEnglish} ({s.registrationNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {selectedStudent && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-5">
              <div>
                <span className="text-slate-400">Roll / Reg No: </span>
                <span className="font-mono font-bold text-slate-800">
                  {selectedStudent.registrationNumber}
                </span>
              </div>
              {selectedStudent.classId && (
                <div>
                  <span className="text-slate-400">Class: </span>
                  <span className="font-semibold text-slate-800">
                    {selectedStudent.classId.name || 'Sanaviyya'}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-portal-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Applications
            </span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-portal-foreground">
            {loading ? '--' : totalCount}
          </p>
          <p className="text-xs text-slate-400">Submissions on record</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-portal-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Approved
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-700">
            {loading ? '--' : approvedCount}
          </p>
          <p className="text-xs text-slate-400">Excused leave synced</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-portal-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Pending Review
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-amber-700">
            {loading ? '--' : pendingCount}
          </p>
          <p className="text-xs text-slate-400">Awaiting faculty action</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-portal-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Rejected
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-rose-700">
            {loading ? '--' : rejectedCount}
          </p>
          <p className="text-xs text-slate-400">Declined requests</p>
        </div>
      </div>

      {/* View Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="inline-flex rounded-xl border border-portal-border bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setViewMode('CALENDAR')}
            className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'CALENDAR'
                ? 'bg-portal-primary text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Calendar View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('LIST')}
            className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'LIST'
                ? 'bg-portal-primary text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>List & History ({leaves.length})</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 flex items-center space-x-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>
            {selectedStudent
              ? `Showing calendar for ${selectedStudent.nameEnglish}`
              : 'Showing all linked students'}
          </span>
        </div>
      </div>

      {/* Main Content: Calendar View vs List View */}
      {viewMode === 'CALENDAR' ? (
        <LeaveCalendar
          leaves={leaves}
          onRequestLeave={handleOpenModal}
          canApply={true}
          selectedStudentName={selectedStudent ? selectedStudent.nameEnglish : undefined}
        />
      ) : (
        /* Main List Section */
        <div className="bg-white rounded-xl border border-portal-border shadow-2xs overflow-hidden">
        {/* Filter Controls */}
        <div className="p-5 border-b border-portal-border flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-portal-foreground flex items-center space-x-2">
              <FileText className="w-4 h-4 text-portal-primary" />
              <span>Leave Application History</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review submissions and faculty review remarks for your linked child.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search reason or ward..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-portal-border rounded-lg focus:outline-hidden focus:border-portal-primary text-slate-800 placeholder-slate-400"
              />
            </div>

            <div className="inline-flex rounded-lg border border-portal-border bg-slate-50 p-0.5 text-xs">
              {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    statusFilter === st
                      ? 'bg-white text-portal-foreground shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL'
                    ? 'All'
                    : st === 'PENDING'
                    ? 'Pending'
                    : st === 'APPROVED'
                    ? 'Approved'
                    : 'Rejected'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content States */}
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">
            <div className="w-8 h-8 rounded-full border-2 border-portal-primary border-t-transparent animate-spin mx-auto mb-3" />
            Loading leave applications...
          </div>
        ) : error ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Failed to load leave records</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{error}</p>
            <button
              onClick={() => reloadLeaves(true)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-portal-primary text-white hover:bg-portal-secondary transition-all"
            >
              Try Again
            </button>
          </div>
        ) : filteredLeaves.length === 0 ? (
          <div className="p-12 sm:p-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto border border-slate-200">
              <CalendarDays className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No leave applications found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Use the &quot;Apply Leave for Ward&quot; button to submit an official leave request for your child.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredLeaves.map((leave) => {
              const studentObj = typeof leave.studentId === 'object' ? leave.studentId : null;
              const studentName = studentObj?.nameEnglish || 'Enrolled Student';
              const regNo = studentObj?.registrationNumber || '';
              const approverName =
                typeof leave.approvedBy === 'object' && leave.approvedBy
                  ? leave.approvedBy.nameEnglish || 'Assigned Usthad'
                  : null;

              return (
                <div key={leave._id} className="p-5 hover:bg-slate-50/60 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {renderStatusBadge(leave.status)}
                        <span className="text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded-md">
                          {studentName} {regNo && <span className="font-mono text-slate-500">({regNo})</span>}
                        </span>
                        {leave.leaveType && (
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                            {leave.leaveType.replace('_', ' ')}
                          </span>
                        )}
                        <span className="text-xs font-mono font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          {formatDate(leave.dateRange?.startDate)} — {formatDate(leave.dateRange?.endDate)}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400">
                          ({calculateDays(leave.dateRange?.startDate, leave.dateRange?.endDate)})
                        </span>
                      </div>

                      <div className="pt-1">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {leave.reason}
                        </p>
                      </div>

                      {leave.reviewRemarks && (
                        <div className="mt-2 text-xs bg-slate-50 border border-slate-200/80 rounded-lg p-2.5 text-slate-700">
                          <span className="font-semibold text-slate-900 block mb-0.5">Faculty Remarks:</span>
                          <p className="italic text-slate-600">{leave.reviewRemarks}</p>
                        </div>
                      )}
                    </div>

                    <div className="text-right sm:shrink-0 text-xs text-slate-500 space-y-1">
                      {approverName && (
                        <p className="flex items-center justify-end gap-1 text-slate-700 font-medium">
                          <UserCheck className="w-3.5 h-3.5 text-portal-primary" />
                          Reviewed by: <span className="font-bold">{approverName}</span>
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400">
                        Applied: {formatDate(leave.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Apply Leave Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-portal-page">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-portal-primary/10 text-portal-primary flex items-center justify-center">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-portal-foreground">Apply Leave for Ward</h3>
                  <p className="text-[11px] text-slate-500">Submit official leave request on behalf of child</p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplySubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="p-3 rounded-xl bg-portal-page border border-portal-secondary/20 text-portal-foreground text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-portal-secondary shrink-0" />
                <span>Leave can only be requested from today onwards.</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Ward <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={applyStudentId}
                  onChange={(e) => setApplyStudentId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-portal-primary text-slate-800 bg-white"
                >
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.nameEnglish} ({s.registrationNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    min={todayStr}
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (endDate && e.target.value > endDate) {
                        setEndDate(e.target.value);
                      }
                    }}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-portal-primary text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    min={startDate || todayStr}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-portal-primary text-slate-800"
                  />
                </div>
              </div>

              {startDate && endDate && (
                <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between">
                  <span>Calculated Duration:</span>
                  <span className="font-bold text-portal-foreground">{calculateDays(startDate, endDate)}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Leave Category
                </label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-portal-primary text-slate-800 bg-white"
                >
                  <option value="CASUAL">Casual Leave</option>
                  <option value="MEDICAL">Medical Leave</option>
                  <option value="DUTY">Duty / Institutional Assignment</option>
                  <option value="FAMILY_EMERGENCY">Family Emergency</option>
                  <option value="OTHER">Other Reason</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Absence <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Detail the genuine reason for the leave application..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-portal-primary text-slate-800 resize-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center px-4 py-2 rounded-lg bg-portal-primary text-white hover:bg-portal-secondary text-xs font-semibold shadow-xs disabled:opacity-50 transition-all"
                >
                  {submitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent animate-spin rounded-full mr-1.5" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5 mr-1.5" />
                      Submit Application
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getParentStudents, ParentStudent } from '@/services/parent.service';
import { getExamRegistrations, getExamFeeStatus } from '@/services/exam.service';
import { ExamRegistration } from '@/types';
import {
  FileCheck,
  Printer,
  Building2,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  ShieldCheck,
  X,
  ArrowLeft,
} from 'lucide-react';

function ParentExaminationsContent() {
  const searchParams = useSearchParams();
  const preselectedStudentId = searchParams?.get('studentId') || '';

  const [students, setStudents] = useState<ParentStudent[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [registrations, setRegistrations] = useState<ExamRegistration[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const [selectedHallTicket, setSelectedHallTicket] = useState<ExamRegistration | null>(null);

  const [checkingFeeId, setCheckingFeeId] = useState<string | null>(null);
  const [feeFeedback, setFeeFeedback] = useState<{ id: string; message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Load parent's linked students
  useEffect(() => {
    async function loadStudents() {
      try {
        setLoadingStudents(true);
        const res = await getParentStudents();
        const list = res.data?.students || (res as any).students;
        if (res.success && Array.isArray(list)) {
          setStudents(list);
          if (list.length > 0) {
            const initialId = preselectedStudentId && list.some((s) => s._id === preselectedStudentId)
              ? preselectedStudentId
              : list[0]._id;
            setSelectedStudentId(initialId);
          }
        }
      } catch (err) {
        console.error('Failed to load linked students:', err);
      } finally {
        setLoadingStudents(false);
      }
    }
    loadStudents();
  }, [preselectedStudentId]);

  // Load exam registrations whenever selected student changes
  useEffect(() => {
    if (!selectedStudentId) return;

    async function loadStudentRegistrations() {
      try {
        setLoadingRegistrations(true);
        setFeeFeedback(null);
        const res = await getExamRegistrations({ studentId: selectedStudentId } as any);
        if (res.success && Array.isArray(res.data)) {
          setRegistrations(res.data);
        } else {
          setRegistrations([]);
        }
      } catch (err) {
        console.error('Failed to load student exam registrations:', err);
        setRegistrations([]);
      } finally {
        setLoadingRegistrations(false);
      }
    }

    loadStudentRegistrations();
  }, [selectedStudentId]);

  const handleCheckFeeStatus = async (regId: string) => {
    try {
      setCheckingFeeId(regId);
      setFeeFeedback(null);
      const res = await getExamFeeStatus(regId);
      if (res.success && res.data) {
        const { isPaid, registration, feePayment, message } = res.data;
        const applyUpdate = (r: ExamRegistration): ExamRegistration => ({
          ...r,
          registrationStatus: registration?.registrationStatus || r.registrationStatus,
          feePayment: feePayment ?? r.feePayment,
        });
        setRegistrations((prev) => prev.map((r) => (r._id === regId ? applyUpdate(r) : r)));
        if (selectedHallTicket && selectedHallTicket._id === regId) {
          setSelectedHallTicket((prev) => (prev ? applyUpdate(prev) : null));
        }
        setFeeFeedback({ id: regId, message, type: isPaid ? 'success' : 'info' });
      }
    } catch (err: any) {
      setFeeFeedback({
        id: regId,
        message: err.response?.data?.message || err.message || 'Fee status check failed.',
        type: 'error',
      });
    } finally {
      setCheckingFeeId(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loadingStudents) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-slate-200/70 animate-pulse rounded-lg" />
        <div className="h-28 bg-slate-200/70 animate-pulse rounded-xl" />
      </div>
    );
  }

  const currentStudent = students.find((s) => s._id === selectedStudentId);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-500 mb-1">
            <Link href="/parent" className="hover:text-portal-primary transition-colors">
              Parent Dashboard
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold">Examinations & Fees</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif text-portal-foreground">
            Examinations & Fees
          </h1>
        </div>

        <Link
          href="/parent"
          className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-portal-primary px-3.5 py-2 rounded-lg border border-slate-200 bg-white shadow-2xs hover:bg-slate-50 transition-all self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Dashboard
        </Link>
      </div>

      {/* Child Selector Tabs */}
      <div className="bg-white p-4 rounded-xl border border-portal-border shadow-2xs space-y-3">
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
          <Users className="w-4 h-4 text-portal-primary" />
          <span>Select Linked Ward:</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {students.map((student) => {
            const isSelected = student._id === selectedStudentId;
            return (
              <button
                key={student._id}
                onClick={() => setSelectedStudentId(student._id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
                  isSelected
                    ? 'bg-portal-primary text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <span>{student.nameEnglish}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {student.classId?.name || 'Enrolled'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Registrations List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold font-serif text-portal-foreground">
            Registered Examinations for {currentStudent?.nameEnglish || 'Selected Ward'}
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {registrations.length} Total
          </span>
        </div>

        {loadingRegistrations ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-28 bg-slate-200/70 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : registrations.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-xl border border-portal-border space-y-3">
            <FileCheck className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No active exam registrations</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              This ward does not currently have any scheduled examination registrations on record.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {registrations.map((reg) => {
              const exam = reg.examId as any;
              const feePayment = reg.feePayment;
              const fee = Number(exam?.fee ?? exam?.examFee ?? 0) || 0;
              const isIssued = reg.registrationStatus === 'HALL_TICKET_ISSUED';
              const isCancelled = reg.registrationStatus === 'CANCELLED';
              const isPaid = fee === 0 || feePayment?.isPaid === true;
              const isChecking = checkingFeeId === reg._id;

              return (
                <div
                  key={reg._id}
                  className="bg-white rounded-xl border border-portal-border p-6 shadow-2xs hover:border-portal-primary transition-all space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {exam?.code || exam?.examCode || 'EXAM'}
                        </span>
                        <h3 className="text-base font-bold text-portal-foreground">{exam?.title || 'Examination'}</h3>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            isIssued
                              ? 'bg-emerald-100 text-emerald-800'
                              : isCancelled
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {reg.registrationStatus || 'REGISTERED'}
                        </span>

                        {/* Fee Payment Badge */}
                        {isPaid ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            {fee === 0 ? 'No Fee' : `Fee Paid at Office${feePayment?.amount ? ` (₹${feePayment.amount})` : ''}`}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Pay ₹{fee} at Office
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <div className="flex items-center space-x-1 font-mono">
                          <span className="text-slate-400">Roll Number:</span>
                          <span className="font-bold text-slate-800">{reg.rollNumber || 'Under Generation'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Candidate:</span>{' '}
                          <span className="text-slate-800 font-medium">
                            {currentStudent?.nameEnglish}
                          </span>
                        </div>
                        {feePayment?.receiptNumber && (
                          <div className="flex items-center space-x-1 font-mono">
                            <span className="text-slate-400">Receipt No:</span>
                            <span className="text-slate-700 font-medium">{feePayment.receiptNumber}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 self-start md:self-auto shrink-0 flex-wrap gap-y-2">
                      {!isPaid && !isCancelled && (
                        <span className="inline-flex items-center px-4 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                          <Building2 className="w-3.5 h-3.5 mr-1.5" />
                          Pay ₹{fee} at the office to unlock the Admit Card
                        </span>
                      )}

                      <button
                        onClick={() => handleCheckFeeStatus(reg._id)}
                        disabled={isChecking}
                        className="inline-flex items-center px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-all disabled:opacity-60"
                        title="Check whether the office has confirmed the fee"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 mr-1.5 ${
                            isChecking ? 'animate-spin text-portal-primary' : 'text-slate-400'
                          }`}
                        />
                        {isChecking ? 'Checking...' : 'Check Status'}
                      </button>

                      {isIssued ? (
                        <button
                          onClick={() => setSelectedHallTicket(reg)}
                          className="inline-flex items-center px-4 py-2.5 rounded-lg bg-portal-primary hover:bg-portal-secondary text-white text-xs font-semibold shadow-2xs transition-all"
                        >
                          <Printer className="w-3.5 h-3.5 mr-1.5" /> View / Print Admit Card
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* Feedback Notification */}
                  {feeFeedback?.id === reg._id && (
                    <div
                      className={`p-3 rounded-lg text-xs flex items-center space-x-2 animate-in fade-in duration-150 ${
                        feeFeedback.type === 'success'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : feeFeedback.type === 'error'
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : 'bg-sky-50 text-sky-800 border border-sky-200'
                      }`}
                    >
                      {feeFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{feeFeedback.message}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Hall Ticket Printable Modal */}
      {selectedHallTicket && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-5 h-5 text-emerald-400" />
                <span className="font-bold text-sm">Official Examination Admit Card</span>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={handlePrint}
                  className="px-3.5 py-1.5 rounded-lg bg-portal-primary hover:bg-portal-secondary text-white text-xs font-bold flex items-center space-x-1.5 transition-all shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Card</span>
                </button>
                <button
                  onClick={() => setSelectedHallTicket(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Content */}
            <div className="p-8 sm:p-12 space-y-8 bg-white print:p-0">
              <div className="text-center border-b-2 border-slate-900 pb-6 space-y-1">
                <h2 className="text-xl sm:text-2xl font-serif font-black tracking-tight text-slate-950 uppercase">
                  Markaz Sanaviyya
                </h2>
                <p className="text-xs font-bold tracking-widest text-portal-primary uppercase">
                  Markaz Integrated Studies Council (MISC)
                </p>
                <p className="text-[11px] text-slate-500 font-medium">
                  Official Board Examination Hall Ticket / Admit Card
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs bg-slate-50 p-6 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 font-medium block">Candidate Name:</span>
                  <span className="font-bold text-slate-950 text-sm">{currentStudent?.nameEnglish}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Roll Number:</span>
                  <span className="font-mono font-black text-slate-950 text-sm tracking-wider">
                    {selectedHallTicket.rollNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Class / Standard:</span>
                  <span className="font-bold text-slate-950">{currentStudent?.classId?.name || 'Sanaviyya'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Examination:</span>
                  <span className="font-bold text-slate-950">{(selectedHallTicket.examId as any)?.title}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Fee Status:</span>
                  <span className="font-bold text-emerald-700">Verified & Paid</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Verification:</span>
                  <span className="font-bold text-slate-950">Council Verified</span>
                </div>
              </div>

              <div className="pt-8 border-t border-slate-200 flex justify-between items-end text-[10px] text-slate-500">
                <div>
                  <p className="font-bold text-slate-800">Council Controller of Examinations</p>
                  <p>Markaz Sanaviyya Board</p>
                </div>
                <div className="text-right">
                  <p>Generated electronically via Parent Portal</p>
                  <p className="font-mono">{new Date().toLocaleDateString('en-GB')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ParentExaminationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-10 w-64 bg-slate-200/70 animate-pulse rounded-lg" />
          <div className="h-28 bg-slate-200/70 animate-pulse rounded-xl" />
        </div>
      }
    >
      <ParentExaminationsContent />
    </Suspense>
  );
}

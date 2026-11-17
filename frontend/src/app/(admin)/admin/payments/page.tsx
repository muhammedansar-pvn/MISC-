'use client';

import React, { useState, useEffect } from 'react';
import { CreditCard, ShieldCheck, RefreshCw, AlertCircle, Eye, X, DollarSign, CheckCircle2, Clock, XCircle } from 'lucide-react';
import StatusBadge from '@/components/admin/StatusBadge';
import { getPayments, getPaymentOverview } from '@/services/payment.service';
import { Payment, PaymentOverviewData } from '@/types';

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [overview, setOverview] = useState<PaymentOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedTx, setSelectedTx] = useState<Payment | null>(null);

  const fetchPaymentRecords = async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.paymentType = typeFilter;

      const [listRes, overviewRes] = await Promise.allSettled([
        getPayments(params),
        getPaymentOverview(),
      ]);

      if (listRes.status === 'fulfilled' && listRes.value.success && listRes.value.data) {
        setPayments(listRes.value.data);
      }

      if (overviewRes.status === 'fulfilled' && overviewRes.value.success && overviewRes.value.data) {
        setOverview(overviewRes.value.data);
      }
    } catch (err: any) {
      console.error('Failed to retrieve payment records:', err);
      setError('Unable to load payment audit records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentRecords();
  }, [statusFilter, typeFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-portal-border shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-serif font-bold text-portal-foreground">Payment & Financial Ledger</h1>
            <span className="px-2.5 py-0.5 text-xs font-bold bg-emerald-100 text-emerald-800 rounded-full">
              {payments.length} Transactions
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">Audit fee payments, event registration fees, and transaction verification logs</p>
        </div>
      </div>

      {/* Financial Overview Cards */}
      {overview && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-portal-border shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Revenue</span>
              <DollarSign className="w-4 h-4 text-portal-primary" />
            </div>
            <p className="text-2xl font-bold font-serif text-portal-foreground">
              ₹{overview.totalRevenue?.toLocaleString()}
            </p>
            <p className="text-[11px] text-emerald-700 font-medium">Verified gateway & offline collections</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-portal-border shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">Success</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-portal-foreground">
              {overview.successfulPayments}
            </p>
            <p className="text-[11px] text-slate-400">Captured & reconciled transactions</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-portal-border shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">Pending</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold font-serif text-portal-foreground">
              {overview.pendingPayments}
            </p>
            <p className="text-[11px] text-slate-400">Initiated or awaiting confirmation</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-portal-border shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">Failed</span>
              <XCircle className="w-4 h-4 text-rose-500" />
            </div>
            <p className="text-2xl font-bold font-serif text-portal-foreground">
              {overview.failedPayments}
            </p>
            <p className="text-[11px] text-slate-400">Declined attempts</p>
          </div>
        </div>
      )}

      {/* Payment Security Audit Notice Banner */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-start space-x-3.5 shadow-xs">
        <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs text-emerald-900">
          <p className="font-bold text-sm">Server-Side Payment Security Enforced</p>
          <p className="leading-relaxed text-emerald-800">
            Client-submitted status claims are strictly un-trusted. Real gateway <span className="font-bold">SUCCESS</span> transitions are executed only via server-verified gateway webhooks or direct backend signature verification. Unverified client claims remain flagged.
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-portal-border shadow-xs flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex flex-wrap gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-portal-border text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-portal-primary cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="PENDING">PENDING</option>
            <option value="FAILED">FAILED</option>
            <option value="REFUNDED">REFUNDED</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-portal-border text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-portal-primary cursor-pointer"
          >
            <option value="">All Payment Types</option>
            <option value="EXAM_FEE">EXAM FEE</option>
            <option value="EVENT_REGISTRATION">EVENT REGISTRATION</option>
            <option value="INSTITUTION_FEE">INSTITUTION FEE</option>
          </select>
        </div>

        {(statusFilter || typeFilter) && (
          <button
            onClick={() => { setStatusFilter(''); setTypeFilter(''); }}
            className="text-xs font-bold text-portal-primary hover:underline cursor-pointer"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-portal-border shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-8 h-8 border-4 border-portal-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-600">Loading payment ledger...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold text-rose-700">{error}</p>
            <button onClick={fetchPaymentRecords} className="px-4 py-2 bg-portal-primary text-white font-bold text-xs rounded-lg uppercase cursor-pointer">
              <RefreshCw className="w-4 h-4 mr-2 inline" /> Retry
            </button>
          </div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <CreditCard className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-portal-foreground">No transactions found</h3>
            <p className="text-sm text-slate-500">No payment transactions match the filter criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-portal-page text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-portal-border">
                <tr>
                  <th className="px-6 py-4">Transaction ID</th>
                  <th className="px-6 py-4">Candidate / Payer</th>
                  <th className="px-6 py-4">Examination / Purpose</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Gateway</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-portal-border">
                {payments.map((tx) => {
                  const student = tx.studentId as any;
                  const exam = (tx.examRegistrationId as any)?.examId as any;

                  return (
                    <tr key={tx._id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-portal-foreground">{tx.transactionId}</td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">
                          {student?.nameEnglish || (tx.userId as any)?.name || 'Candidate'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {student?.registrationNumber ? `Reg: ${student.registrationNumber}` : (tx.userId as any)?.email || 'N/A'}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-medium text-slate-800 block">
                          {exam?.title || (tx.paymentType === 'EXAM_FEE' ? 'Sanaviyya Exam Fee' : tx.paymentType)}
                        </span>
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider">{tx.paymentType}</span>
                      </td>
                      <td className="px-6 py-4 font-bold text-portal-foreground">
                        ₹{tx.amount} <span className="text-xs text-slate-400 font-normal">{tx.currency || 'INR'}</span>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-600">{tx.gateway}</td>
                      <td className="px-6 py-4"><StatusBadge status={tx.status} /></td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setSelectedTx(tx)}
                          className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 inline mr-1" /> View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Details Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-portal-foreground">Transaction Details</h3>
              <button onClick={() => setSelectedTx(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold text-slate-500">Transaction ID:</span>
                <span className="font-mono font-bold text-slate-900">{selectedTx.transactionId}</span>
              </div>
              {selectedTx.gatewayOrderId && (
                <div className="flex justify-between border-b pb-2">
                  <span className="font-semibold text-slate-500">Gateway Order ID:</span>
                  <span className="font-mono text-slate-900">{selectedTx.gatewayOrderId}</span>
                </div>
              )}
              {selectedTx.gatewayPaymentId && (
                <div className="flex justify-between border-b pb-2">
                  <span className="font-semibold text-slate-500">Gateway Payment ID:</span>
                  <span className="font-mono text-slate-900">{selectedTx.gatewayPaymentId}</span>
                </div>
              )}
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold text-slate-500">Payer Name:</span>
                <span className="font-bold text-slate-900">
                  {(selectedTx.studentId as any)?.nameEnglish || (selectedTx.userId as any)?.name || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold text-slate-500">Payment Type:</span>
                <span className="font-bold text-slate-900">{selectedTx.paymentType}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold text-slate-500">Amount Paid:</span>
                <span className="font-bold text-emerald-700 text-sm">₹{selectedTx.amount} {selectedTx.currency}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold text-slate-500">Payment Gateway:</span>
                <span className="font-mono font-bold text-slate-900">{selectedTx.gateway}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold text-slate-500">Verification Status:</span>
                <StatusBadge status={selectedTx.status} />
              </div>
              {selectedTx.failureReason && (
                <div className="flex justify-between border-b pb-2 text-rose-700">
                  <span className="font-semibold">Failure Reason:</span>
                  <span className="text-right">{selectedTx.failureReason}</span>
                </div>
              )}
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold text-slate-500">Created Date:</span>
                <span>{selectedTx.createdAt ? new Date(selectedTx.createdAt).toLocaleString() : 'N/A'}</span>
              </div>
              {selectedTx.paidAt && (
                <div className="flex justify-between border-b pb-2">
                  <span className="font-semibold text-slate-500">Paid At:</span>
                  <span>{new Date(selectedTx.paidAt).toLocaleString()}</span>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button onClick={() => setSelectedTx(null)} className="px-4 py-2 bg-slate-100 font-bold text-xs rounded-lg text-slate-700 cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

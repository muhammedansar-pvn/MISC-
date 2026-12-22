'use client'

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import OtpVerificationModalClient from '@/components/auth/OtpVerificationModalClient';

function LoginForm() {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 2FA state
  const [step2FA, setStep2FA] = useState(false);
  const [verificationId, setVerificationId] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');

  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const from = searchParams?.get('redirect') || searchParams?.get('from');

  const isValidRedirect = (url: string | null | undefined): boolean => {
    return Boolean(url && url.startsWith('/') && !url.startsWith('//') && !url.includes('\\'));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.password) {
      setError('Please enter both username/email and password');
      return;
    }

    setError('');
    setLoading(true);

    const result = await login(formData.username, formData.password);
    setLoading(false);

    if (result.requires2FA) {
      setVerificationId(result.verificationId || '');
      setMaskedEmail(result.email || '');
      setStep2FA(true);
    } else if (result.success) {
      const destination = isValidRedirect(from) ? (from as string) : (result.redirectTo || '/admin');
      router.replace(destination);
    } else if (result.requiresEmailVerification) {
      const targetEmail = result.email || formData.username;
      router.push(`/verify-email?email=${encodeURIComponent(targetEmail)}`);
    } else {
      setError(result.message || 'Login failed. Please check your credentials.');
    }
  };

  return (
    <div className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-2xl border border-portal-border shadow-xs">
      {step2FA ? (
        <OtpVerificationModalClient
          verificationId={verificationId}
          email={maskedEmail}
          onCancel={() => {
            setStep2FA(false);
            setVerificationId('');
            setMaskedEmail('');
          }}
        />
      ) : (
        <>
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-portal-secondary/10 text-portal-secondary mb-2">
              <Lock className="w-8 h-8" />
            </div>
            <h2 className="font-serif text-3xl font-bold text-portal-foreground tracking-tight">
              MISC Portal Sign In
            </h2>
            <p className="text-sm text-portal-muted">
              Markaz Integrated Studies Council Authentication Portal
            </p>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded-lg">
              <p className="font-semibold">Authentication Error</p>
              <p>{error}</p>
            </div>
          )}

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-bold uppercase tracking-wider text-portal-foreground mb-2"
                >
                  Username / Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-portal-muted">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    autoComplete="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Enter your username or email"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-portal-border bg-white text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-portal-secondary focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="password"
                    className="block text-xs font-bold uppercase tracking-wider text-portal-foreground"
                  >
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-portal-secondary hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-portal-muted">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-12 py-3 rounded-xl border border-portal-border bg-white text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-portal-secondary focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-portal-muted hover:text-portal-foreground cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-portal-secondary text-white py-3.5 px-4 rounded-xl font-bold hover:bg-portal-secondary focus:outline-none focus:ring-2 focus:ring-portal-secondary focus:ring-offset-2 transition-all disabled:opacity-50 text-xs tracking-wider uppercase shadow-xs cursor-pointer"
              >
                {loading ? 'VERIFYING CREDENTIALS...' : 'SIGN IN TO PORTAL'}
              </button>
            </div>
          </form>

          <div className="text-center pt-4 border-t border-portal-border">
            <Link
              href="/login/parent"
              className="text-xs font-semibold text-portal-secondary hover:underline transition-colors cursor-pointer"
            >
              Are you a Parent? Sign in with OTP &rarr;
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md w-full bg-white p-12 rounded-2xl border border-portal-border text-center space-y-3">
          <div className="w-8 h-8 border-4 border-portal-secondary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Loading sign-in portal...</p>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

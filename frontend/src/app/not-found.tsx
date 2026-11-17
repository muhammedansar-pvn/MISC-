import React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center py-24 px-6 text-center bg-white">
      <div className="max-w-md mx-auto space-y-6">
        <span className="inline-block text-xs uppercase tracking-[0.2em] font-semibold text-[#C9A96B]">
          Error 404
        </span>
        <h1 className="font-serif text-5xl sm:text-6xl text-[#0B2A4A] font-normal tracking-tight">
          Page Not Found
        </h1>
        <p className="text-base text-[#5A6B7F] leading-relaxed">
          The scholarly resource or page you are looking for does not exist or may have been relocated.
        </p>
        <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#132238] text-white text-sm font-medium hover:bg-[#071C32] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go to Portal Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

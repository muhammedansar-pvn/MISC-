import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, ShieldCheck, MapPin } from 'lucide-react';

const NAV_ITEMS = [
  { name: 'Home', href: '/' },
  { name: 'About', href: '#about' },
  { name: 'Academics', href: '#academics' },
  { name: 'Updates', href: '#updates' },
  { name: 'Articles', href: '#articles' },
  { name: 'Contact', href: '#contact' },
];

export default function Footer() {
  return (
    <footer className="bg-[#132238] text-slate-300 border-t border-[#1C3354]">
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
          {/* Brand Column */}
          <div className="md:col-span-6 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-white p-0.5 border border-slate-700 flex-shrink-0">
                <Image
                  src="/logo.png"
                  alt="Sanaviyya Academic Logo"
                  fill
                  className="object-contain"
                />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-white tracking-wide">
                  SANAVIYYA ACADEMIC
                </h3>
                <p className="text-xs font-semibold text-[#3D9E9B] uppercase tracking-wider">
                  JAMIA MARKAZ KARANTHUR
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed max-w-md pt-1">
              A prestigious center of academic excellence harmonizing traditional Islamic scholarship 
              with modern disciplines, under the auspices of Jamia Markaz, Karanthur.
            </p>

            <div className="flex items-start space-x-2 text-xs text-slate-400 pt-2">
              <MapPin className="w-4 h-4 text-[#3D9E9B] flex-shrink-0 mt-0.5" />
              <span>Jamia Markaz, Karanthur, Kozhikode, Kerala 673571, India</span>
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Navigation
            </h4>
            <ul className="space-y-2 text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Portal Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Portal Access
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/login"
                  className="text-slate-300 hover:text-white inline-flex items-center transition-colors"
                >
                  Student Portal
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1 text-slate-500" />
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="text-slate-300 hover:text-white inline-flex items-center transition-colors"
                >
                  Faculty Workspace
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1 text-slate-500" />
                </Link>
              </li>
              <li>
                <Link
                  href="/login/parent"
                  className="text-slate-300 hover:text-white inline-flex items-center transition-colors"
                >
                  Parent Portal
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1 text-slate-500" />
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="text-slate-300 hover:text-white inline-flex items-center transition-colors"
                >
                  Institutional Desk
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1 text-slate-500" />
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="border-t border-[#1C3354] py-6 bg-[#0C1624]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p suppressHydrationWarning>© {new Date().getFullYear()} Sanaviyya Academic · Jamia Markaz Karanthur. All rights reserved.</p>
          <div className="flex items-center space-x-2 text-[#3D9E9B]">
            <ShieldCheck className="w-4 h-4" />
            <span>Official Institutional Portal</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
